<?php

namespace Tests\Feature\Transactions;

use App\Models\AuditEvent;
use App\Models\EvidenceFile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\ActsAsSpa;
use Tests\Concerns\CatalogueHelpers;
use Tests\TestCase;

class EvidenceApiTest extends TestCase
{
    use RefreshDatabase, ActsAsSpa, CatalogueHelpers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedCatalogue();
        Storage::fake('evidence');
    }

    private function p2p(User $user): string
    {
        return $this->actingAs($user)->spa()->postJson('/api/v1/transactions', [
            'type' => 'p2p_sale', 'occurred_at' => '2026-12-20T10:00',
            'legs' => [
                ['direction' => 'out', 'asset_id' => $this->asset('USDT')->id, 'quantity' => '250'],
                ['direction' => 'in', 'asset_id' => $this->asset('NGN')->id, 'quantity' => '375000'],
            ],
        ])->json('data.id');
    }

    private function payment(User $user, string $tx): string
    {
        return $this->actingAs($user)->spa()->postJson("/api/v1/transactions/$tx/payments", [
            'expected_amount' => '375000', 'currency_asset_id' => $this->asset('NGN')->id,
        ])->json('data.id');
    }

    private function upload(User $user, string $tx, ?UploadedFile $file = null, array $extra = [])
    {
        return $this->actingAs($user)->spa()->post("/api/v1/transactions/$tx/evidence", array_merge([
            'file' => $file ?? UploadedFile::fake()->create('proof.png', 20, 'image/png'),
        ], $extra));
    }

    private function paymentState(User $user, string $tx): string
    {
        return $this->actingAs($user)->spa()->getJson("/api/v1/transactions/$tx/payments")->json('data.0.state');
    }

    public function test_upload_stores_a_private_file_and_returns_metadata_only(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);

        $response = $this->upload($user, $tx)->assertCreated()
            ->assertJsonPath('data.original_name', 'proof.png')
            ->assertJsonPath('data.mime_type', 'image/png')
            ->assertJsonPath('data.provenance', 'user_uploaded')
            ->assertJsonMissingPath('data.path')
            ->assertJsonMissingPath('data.disk');

        $this->assertSame(64, strlen($response->json('data.sha256')));
        $this->assertCount(1, Storage::disk('evidence')->allFiles());
        $this->assertDatabaseHas('audit_events', ['action' => 'uploaded', 'subject_type' => 'evidence_file']);
    }

    public function test_only_allowed_types_and_sizes_are_accepted(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);

        foreach ([
            UploadedFile::fake()->create('virus.exe', 10, 'application/x-msdownload'),
            UploadedFile::fake()->create('page.html', 10, 'text/html'),
            UploadedFile::fake()->create('big.pdf', 11000, 'application/pdf'),
        ] as $file) {
            $this->upload($user, $tx, $file)->assertUnprocessable()->assertJsonValidationErrors('file');
        }

        $this->assertCount(0, Storage::disk('evidence')->allFiles());
        $this->upload($user, $tx, UploadedFile::fake()->create('receipt.pdf', 200, 'application/pdf'))->assertCreated();
    }

    public function test_per_transaction_limit_is_enforced(): void
    {
        config(['tradeproof.evidence.max_files_per_transaction' => 2]);
        $user = $this->makeUser();
        $tx = $this->p2p($user);

        $this->upload($user, $tx)->assertCreated();
        $this->upload($user, $tx)->assertCreated();
        $this->upload($user, $tx)->assertUnprocessable()->assertJsonValidationErrors('file');
    }

    public function test_owner_can_list_view_and_download(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);
        $id = $this->upload($user, $tx)->json('data.id');

        $this->actingAs($user)->spa()->getJson("/api/v1/transactions/$tx/evidence")
            ->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('meta.total', 1);

        $this->actingAs($user)->spa()->getJson("/api/v1/evidence/$id")
            ->assertOk()->assertJsonPath('data.id', $id);

        $this->actingAs($user)->spa()->get("/api/v1/evidence/$id/file")
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff')
            ->assertHeader('Content-Type', 'image/png');

        $download = $this->actingAs($user)->spa()->get("/api/v1/evidence/$id/file?download=1");
        $this->assertStringContainsString('attachment', $download->headers->get('Content-Disposition'));
        $this->assertStringContainsString('no-store', $download->headers->get('Cache-Control'));
    }

    public function test_other_users_cannot_reach_someone_elses_evidence(): void
    {
        $owner = $this->makeUser();
        $other = $this->makeUser();
        $tx = $this->p2p($owner);
        $id = $this->upload($owner, $tx)->json('data.id');

        $this->actingAs($other)->spa()->getJson("/api/v1/transactions/$tx/evidence")->assertNotFound();
        $this->actingAs($other)->spa()->getJson("/api/v1/evidence/$id")->assertNotFound();
        $this->actingAs($other)->spa()->get("/api/v1/evidence/$id/file")->assertNotFound();
        $this->actingAs($other)->spa()->deleteJson("/api/v1/evidence/$id")->assertNotFound();
        $this->upload($other, $tx)->assertNotFound();
    }

    public function test_downloads_require_authentication(): void
    {
        $this->spa()->get('/api/v1/evidence/anything/file')->assertUnauthorized();
        $this->spa()->post('/api/v1/transactions/anything/evidence')->assertUnauthorized();
    }

    public function test_delete_removes_the_file_but_keeps_an_audit_record(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);
        $id = $this->upload($user, $tx)->json('data.id');
        $record = EvidenceFile::findOrFail($id);
        $path = $record->path;
        $sha = $record->sha256;

        $this->actingAs($user)->spa()->deleteJson("/api/v1/evidence/$id")->assertNoContent();

        $this->assertDatabaseMissing('evidence_files', ['id' => $id]);
        Storage::disk('evidence')->assertMissing($path);

        $event = AuditEvent::where('action', 'deleted')->where('subject_id', $id)->firstOrFail();
        $this->assertSame($sha, $event->changes['before']['sha256']);
        $this->assertSame('proof.png', $event->changes['before']['original_name']);
    }

    public function test_evidence_moves_the_payment_between_states(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);
        $payment = $this->payment($user, $tx);

        $this->assertSame('awaiting_payment', $this->paymentState($user, $tx));

        $id = $this->upload($user, $tx, null, ['payment_id' => $payment])->assertCreated()
            ->assertJsonPath('data.payment_id', $payment)->json('data.id');
        $this->assertSame('payment_evidence_uploaded', $this->paymentState($user, $tx));

        $this->actingAs($user)->spa()->getJson("/api/v1/transactions/$tx")
            ->assertJsonPath('data.evidence_count', 1);

        $this->actingAs($user)->spa()->deleteJson("/api/v1/evidence/$id")->assertNoContent();
        $this->assertSame('awaiting_payment', $this->paymentState($user, $tx));
    }

    public function test_evidence_on_a_confirmed_payment_is_locked(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);
        $payment = $this->payment($user, $tx);
        $id = $this->upload($user, $tx, null, ['payment_id' => $payment])->json('data.id');

        $this->actingAs($user)->spa()->postJson("/api/v1/payments/$payment/reconcile", ['actual_amount' => '375000']);
        $this->actingAs($user)->spa()->postJson("/api/v1/payments/$payment/confirm")->assertOk();

        $this->actingAs($user)->spa()->deleteJson("/api/v1/evidence/$id")->assertStatus(409);
        $this->upload($user, $tx, null, ['payment_id' => $payment])->assertStatus(409);

        // Evidence not tied to the payment can still be added.
        $this->upload($user, $tx)->assertCreated();
    }

    public function test_payment_must_belong_to_the_same_transaction_and_user(): void
    {
        $user = $this->makeUser();
        $other = $this->makeUser();

        $tx1 = $this->p2p($user);
        $tx2 = $this->p2p($user);
        $paymentOfTx2 = $this->payment($user, $tx2);

        $this->upload($user, $tx1, null, ['payment_id' => $paymentOfTx2])->assertStatus(422);

        $othersPayment = $this->payment($other, $this->p2p($other));
        $this->upload($user, $tx1, null, ['payment_id' => $othersPayment])
            ->assertUnprocessable()->assertJsonValidationErrors('payment_id');
    }

    public function test_archived_transactions_reject_uploads(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);
        $this->actingAs($user)->spa()->deleteJson("/api/v1/transactions/$tx")->assertOk();

        $this->upload($user, $tx)->assertStatus(409);
    }

    public function test_dashboard_reports_evidence_and_outstanding_reconciliations(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);
        $this->p2p($user);
        $this->payment($user, $tx);
        $this->upload($user, $tx)->assertCreated();

        $this->actingAs($user)->spa()->getJson('/api/v1/dashboard/summary')
            ->assertOk()
            ->assertJsonPath('data.transactions_count', 2)
            ->assertJsonPath('data.transactions_with_evidence', 1)
            ->assertJsonPath('data.evidence_attached_percent', 50)
            ->assertJsonPath('data.outstanding_reconciliations', 1);
    }
}