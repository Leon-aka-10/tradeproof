<?php

namespace Tests\Feature\Transactions;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\ActsAsSpa;
use Tests\Concerns\CatalogueHelpers;
use Tests\TestCase;

class PaymentApiTest extends TestCase
{
    use RefreshDatabase, ActsAsSpa, CatalogueHelpers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedCatalogue();
    }

    private function p2p(User $user, string $type = 'p2p_sale'): string
    {
        $usdt = $this->asset('USDT')->id;
        $ngn = $this->asset('NGN')->id;
        $legs = $type === 'p2p_sale'
            ? [['direction' => 'out', 'asset_id' => $usdt, 'quantity' => '250'],
                ['direction' => 'in', 'asset_id' => $ngn, 'quantity' => '375000']]
            : [['direction' => 'out', 'asset_id' => $ngn, 'quantity' => '375000'],
                ['direction' => 'in', 'asset_id' => $usdt, 'quantity' => '250']];

        return $this->actingAs($user)->spa()->postJson('/api/v1/transactions', [
            'type' => $type, 'occurred_at' => '2026-12-20T10:00', 'legs' => $legs,
        ])->json('data.id');
    }

    private function body(array $overrides = []): array
    {
        return array_replace([
            'expected_amount' => '375000',
            'currency_asset_id' => $this->asset('NGN')->id,
            'payment_method' => 'Bank transfer',
            'reference' => 'REF-123',
        ], $overrides);
    }

    private function createPayment(User $user, string $txId, array $overrides = []): string
    {
        return $this->actingAs($user)->spa()
            ->postJson("/api/v1/transactions/$txId/payments", $this->body($overrides))
            ->assertCreated()->json('data.id');
    }

    private function act(User $user, string $paymentId, string $action, array $body = [])
    {
        return $this->actingAs($user)->spa()->postJson("/api/v1/payments/$paymentId/$action", $body);
    }

    public function test_payment_is_created_with_provenance_and_no_verification(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);

        $this->actingAs($user)->spa()->postJson("/api/v1/transactions/$tx/payments", $this->body())
            ->assertCreated()
            ->assertJsonPath('data.state', 'awaiting_payment')
            ->assertJsonPath('data.expected_amount', '375000')
            ->assertJsonPath('data.actual_amount', null)
            ->assertJsonPath('data.variance', null)
            ->assertJsonPath('data.independently_verified', false)
            ->assertJsonPath('data.provenance.variance', 'calculated')
            ->assertJsonPath('data.provenance.evidence', 'user_uploaded');
    }

    public function test_payments_only_exist_on_p2p_transactions_and_only_once(): void
    {
        $user = $this->makeUser();

        $swap = $this->actingAs($user)->spa()->postJson('/api/v1/transactions', [
            'type' => 'swap', 'occurred_at' => '2026-12-20T10:00',
            'legs' => [
                ['direction' => 'out', 'asset_id' => $this->asset('USDT')->id, 'quantity' => '10'],
                ['direction' => 'in', 'asset_id' => $this->asset('ETH')->id, 'quantity' => '0.01'],
            ],
        ])->json('data.id');

        $this->actingAs($user)->spa()->postJson("/api/v1/transactions/$swap/payments", $this->body())
            ->assertStatus(422);

        $tx = $this->p2p($user);
        $this->createPayment($user, $tx);
        $this->actingAs($user)->spa()->postJson("/api/v1/transactions/$tx/payments", $this->body())
            ->assertStatus(409);
    }

    public function test_amount_and_currency_validation(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);

        $this->actingAs($user)->spa()->postJson("/api/v1/transactions/$tx/payments", $this->body(['expected_amount' => '0']))
            ->assertUnprocessable()->assertJsonValidationErrors('expected_amount');

        $this->actingAs($user)->spa()->postJson("/api/v1/transactions/$tx/payments", $this->body(['expected_amount' => '10.123']))
            ->assertUnprocessable()->assertJsonValidationErrors('expected_amount');

        $this->actingAs($user)->spa()->postJson("/api/v1/transactions/$tx/payments", $this->body(['expected_amount' => 375000]))
            ->assertUnprocessable()->assertJsonValidationErrors('expected_amount');

        $this->actingAs($user)->spa()->postJson("/api/v1/transactions/$tx/payments", $this->body(['currency_asset_id' => $this->asset('USDT')->id]))
            ->assertUnprocessable()->assertJsonValidationErrors('currency_asset_id');
    }

    public function test_draft_must_be_submitted_once(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);

        $id = $this->actingAs($user)->spa()
            ->postJson("/api/v1/transactions/$tx/payments", $this->body(['as_draft' => true]))
            ->assertCreated()->assertJsonPath('data.state', 'draft')->json('data.id');

        $this->act($user, $id, 'submit')->assertOk()->assertJsonPath('data.state', 'awaiting_payment');
        $this->act($user, $id, 'submit')->assertStatus(409);
    }

    public function test_reconcile_calculates_the_variance_exactly(): void
    {
        $user = $this->makeUser();
        $id = $this->createPayment($user, $this->p2p($user));

        $this->act($user, $id, 'reconcile', ['actual_amount' => '370000'])
            ->assertOk()
            ->assertJsonPath('data.state', 'awaiting_user_verification')
            ->assertJsonPath('data.actual_amount', '370000')
            ->assertJsonPath('data.variance', '-5000');
    }

    public function test_confirm_needs_an_amount_and_a_note_when_there_is_a_difference(): void
    {
        $user = $this->makeUser();
        $id = $this->createPayment($user, $this->p2p($user));

        $this->act($user, $id, 'confirm')->assertUnprocessable()->assertJsonValidationErrors('actual_amount');

        $this->act($user, $id, 'reconcile', ['actual_amount' => '370000']);
        $this->act($user, $id, 'confirm')->assertUnprocessable()->assertJsonValidationErrors('note');

        $this->act($user, $id, 'confirm', ['note' => 'Buyer short-paid and agreed to settle later'])
            ->assertOk()
            ->assertJsonPath('data.state', 'confirmed_by_user')
            ->assertJsonPath('data.editable', false)
            ->assertJsonPath('data.confirmation_note', 'Buyer short-paid and agreed to settle later');
    }

    public function test_exact_match_confirms_without_a_note(): void
    {
        $user = $this->makeUser();
        $id = $this->createPayment($user, $this->p2p($user));

        $this->act($user, $id, 'reconcile', ['actual_amount' => '375000'])->assertJsonPath('data.variance', '0');
        $this->act($user, $id, 'confirm')->assertOk()->assertJsonPath('data.state', 'confirmed_by_user');
    }

    public function test_confirmed_payments_are_locked_but_can_be_disputed_and_resolved(): void
    {
        $user = $this->makeUser();
        $id = $this->createPayment($user, $this->p2p($user));
        $this->act($user, $id, 'reconcile', ['actual_amount' => '375000']);
        $this->act($user, $id, 'confirm')->assertOk();

        $this->actingAs($user)->spa()->patchJson("/api/v1/payments/$id", ['reference' => 'CHANGED'])
            ->assertStatus(409);

        $this->act($user, $id, 'dispute', [])->assertUnprocessable()->assertJsonValidationErrors('reason');
        $this->act($user, $id, 'dispute', ['reason' => 'Bank reversed the transfer'])
            ->assertOk()->assertJsonPath('data.state', 'disputed')
            ->assertJsonPath('data.dispute_reason', 'Bank reversed the transfer')
            ->assertJsonPath('data.confirmed_at', null);

        $this->actingAs($user)->spa()->patchJson("/api/v1/payments/$id", ['reference' => 'NEW-REF'])
            ->assertOk()->assertJsonPath('data.reference', 'NEW-REF');

        $this->act($user, $id, 'confirm')->assertOk()->assertJsonPath('data.dispute_reason', null);
    }

    public function test_closed_is_final(): void
    {
        $user = $this->makeUser();
        $id = $this->createPayment($user, $this->p2p($user));

        $this->act($user, $id, 'close')->assertOk()->assertJsonPath('data.state', 'closed');
        $this->act($user, $id, 'confirm')->assertStatus(409);
        $this->act($user, $id, 'close')->assertStatus(409);
        $this->act($user, $id, 'dispute', ['reason' => 'too late'])->assertStatus(409);
    }

    public function test_state_changes_are_audited_and_appear_on_the_timeline(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user, 'p2p_purchase');
        $id = $this->createPayment($user, $tx);
        $this->act($user, $id, 'reconcile', ['actual_amount' => '375000']);
        $this->act($user, $id, 'confirm');

        $this->assertDatabaseHas('audit_events', [
            'subject_type' => 'fiat_payment', 'subject_id' => $id,
            'action' => 'state_changed', 'context_id' => $tx,
        ]);

        $this->actingAs($user)->spa()->getJson("/api/v1/transactions/$tx/timeline")
            ->assertOk()->assertJsonFragment(['action' => 'state_changed', 'subject_type' => 'fiat_payment']);
    }

    public function test_payment_is_embedded_in_the_transaction(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);
        $this->createPayment($user, $tx);

        $this->actingAs($user)->spa()->getJson("/api/v1/transactions/$tx")
            ->assertOk()
            ->assertJsonPath('data.payment.state', 'awaiting_payment')
            ->assertJsonPath('data.evidence_count', 0);
    }

    public function test_other_users_cannot_see_or_act_on_a_payment(): void
    {
        $owner = $this->makeUser();
        $other = $this->makeUser();
        $tx = $this->p2p($owner);
        $id = $this->createPayment($owner, $tx);

        $this->actingAs($other)->spa()->getJson("/api/v1/transactions/$tx/payments")->assertNotFound();
        $this->actingAs($other)->spa()->patchJson("/api/v1/payments/$id", ['reference' => 'x'])->assertNotFound();

        $body = ['actual_amount' => '1', 'reason' => 'because', 'note' => 'x'];
        foreach (['submit', 'reconcile', 'confirm', 'dispute', 'close'] as $action) {
            $this->act($other, $id, $action, $body)->assertNotFound();
        }
    }

    public function test_archived_transactions_block_payment_changes(): void
    {
        $user = $this->makeUser();
        $tx = $this->p2p($user);
        $id = $this->createPayment($user, $tx);

        $this->actingAs($user)
            ->spa()
            ->deleteJson("/api/v1/transactions/$tx")
            ->assertOk();

        // Confirm that the archive operation persisted in the database.
        $this->assertDatabaseHas('crypto_transactions', [
            'id' => $tx,
            'status' => 'archived',
        ]);

        $this->act($user, $id, 'reconcile', [
            'actual_amount' => '375000',
        ])->assertStatus(409);

        $this->act($user, $id, 'close')
            ->assertStatus(409);
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->spa()->postJson('/api/v1/payments/abc/confirm')->assertUnauthorized();
        $this->spa()->getJson('/api/v1/transactions/abc/payments')->assertUnauthorized();
    }


    public function test_reconciliation_list_filters_and_is_private(): void
    {
        $user = $this->makeUser();
        $other = $this->makeUser();

        $open = $this->createPayment(
            $user,
            $this->p2p($user)
        );

        $confirmed = $this->createPayment(
            $user,
            $this->p2p($user)
        );

        $this->act($user, $confirmed, 'reconcile', [
            'actual_amount' => '375000',
        ])->assertOk();

        $this->act($user, $confirmed, 'confirm')
            ->assertOk();

        $closed = $this->createPayment(
            $user,
            $this->p2p($user)
        );

        $this->act($user, $closed, 'close')
            ->assertOk();

        $this->actingAs($user)->spa()
            ->getJson('/api/v1/payments')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $open)
            ->assertJsonPath('data.0.transaction.type', 'p2p_sale')
            ->assertJsonPath('data.0.transaction.legs.0.symbol', 'USDT');

        $this->actingAs($user)->spa()
            ->getJson('/api/v1/payments?filter=confirmed')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->actingAs($user)->spa()
            ->getJson('/api/v1/payments?filter=closed')
            ->assertOk()
            ->assertJsonCount(1, 'data');

        $this->actingAs($user)->spa()
            ->getJson('/api/v1/payments?filter=all')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->actingAs($other)->spa()
            ->getJson('/api/v1/payments?filter=all')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

}