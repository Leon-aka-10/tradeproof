<?php

namespace Tests\Feature\Transactions;

use App\Models\AuditEvent;
use App\Models\CryptoTransaction;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use LogicException;
use Tests\Concerns\ActsAsSpa;
use Tests\Concerns\CatalogueHelpers;
use Tests\TestCase;

class TransactionApiTest extends TestCase
{
    use RefreshDatabase, ActsAsSpa, CatalogueHelpers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedCatalogue();
    }

    private function swapPayload(array $overrides = []): array
    {
        return array_replace([
            'type' => 'swap',
            'occurred_at' => '2026-12-10T09:30',
            'platform' => 'Binance',
            'notes' => 'Swapped USDT for ETH',
            'legs' => [
                ['direction' => 'out', 'asset_id' => $this->asset('USDT')->id, 'quantity' => '100.000000'],
                ['direction' => 'in', 'asset_id' => $this->asset('ETH')->id, 'quantity' => '0.025'],
            ],
            'fees' => [
                ['asset_id' => $this->asset('ETH')->id, 'amount' => '0.0002', 'category' => 'network'],
            ],
        ], $overrides);
    }

    public function test_swap_is_recorded_with_exact_decimals_and_utc_time(): void
    {
        $user = $this->makeUser();

        $this->actingAs($user)->spa()->postJson('/api/v1/transactions', $this->swapPayload())
            ->assertCreated()
            ->assertJsonPath('data.type', 'swap')
            ->assertJsonPath('data.status', 'recorded')
            ->assertJsonPath('data.occurred_at', '2026-12-10T08:30:00Z') // Lagos is UTC+1
            ->assertJsonPath('data.legs.0.quantity', '100')
            ->assertJsonPath('data.legs.1.quantity', '0.025')
            ->assertJsonPath('data.fees.0.amount', '0.0002');

        $this->assertDatabaseHas('audit_events', [
            'user_id' => $user->id, 'action' => 'created', 'subject_type' => 'crypto_transaction',
        ]);
    }

    public function test_explicit_offset_is_respected(): void
    {
        $this->actingAs($this->makeUser())->spa()
            ->postJson('/api/v1/transactions', $this->swapPayload(['occurred_at' => '2026-12-10T09:30:00Z']))
            ->assertCreated()
            ->assertJsonPath('data.occurred_at', '2026-12-10T09:30:00Z');
    }

    public function test_floats_are_rejected_as_amounts(): void
    {
        $payload = $this->swapPayload();
        $payload['legs'][0]['quantity'] = 100.5;

        $this->actingAs($this->makeUser())->spa()->postJson('/api/v1/transactions', $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('legs.0.quantity');
    }

    public function test_excess_precision_is_rejected_not_rounded(): void
    {
        $payload = $this->swapPayload();
        $payload['legs'][0]['quantity'] = '1.1234567'; // USDT allows 6 places

        $this->actingAs($this->makeUser())->spa()->postJson('/api/v1/transactions', $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('legs.0.quantity');
    }

    public function test_zero_quantity_is_rejected(): void
    {
        $payload = $this->swapPayload();
        $payload['legs'][1]['quantity'] = '0';

        $this->actingAs($this->makeUser())->spa()->postJson('/api/v1/transactions', $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('legs.1.quantity');
    }

    public function test_incoherent_legs_for_the_type_are_rejected(): void
    {
        $payload = $this->swapPayload(['type' => 'purchase']);
        $payload['legs'][1] = ['direction' => 'out', 'asset_id' => $this->asset('ETH')->id, 'quantity' => '1'];

        $this->actingAs($this->makeUser())->spa()->postJson('/api/v1/transactions', $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('legs');
    }

    public function test_other_type_requires_notes(): void
    {
        $payload = $this->swapPayload(['type' => 'other', 'notes' => null]);

        $this->actingAs($this->makeUser())->spa()->postJson('/api/v1/transactions', $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('notes');
    }

    public function test_internal_transfer_uses_own_wallets_and_separate_fee(): void
    {
        $user = $this->makeUser();
        $a = $user->wallets()->create(['label' => 'Exchange', 'type' => 'exchange_account']);
        $b = $user->wallets()->create(['label' => 'Ledger', 'type' => 'self_custody']);
        $usdt = $this->asset('USDT')->id;

        $payload = [
            'type' => 'internal_transfer',
            'occurred_at' => '2026-12-11T10:00',
            'legs' => [
                ['direction' => 'out', 'asset_id' => $usdt, 'quantity' => '50', 'wallet_id' => $a->id],
                ['direction' => 'in', 'asset_id' => $usdt, 'quantity' => '50', 'wallet_id' => $b->id],
            ],
            'fees' => [['asset_id' => $usdt, 'amount' => '1', 'category' => 'network']],
        ];

        $this->actingAs($user)->spa()->postJson('/api/v1/transactions', $payload)->assertCreated();

        $payload['legs'][1]['quantity'] = '49';
        $this->actingAs($user)->spa()->postJson('/api/v1/transactions', $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('legs');
    }

    public function test_another_users_wallet_cannot_be_used(): void
    {
        $owner = $this->makeUser();
        $other = $this->makeUser();
        $theirs = $other->wallets()->create(['label' => 'Theirs', 'type' => 'self_custody']);

        $payload = $this->swapPayload();
        $payload['legs'][0]['wallet_id'] = $theirs->id;

        $this->actingAs($owner)->spa()->postJson('/api/v1/transactions', $payload)
            ->assertUnprocessable()->assertJsonValidationErrors('legs.0.wallet_id');
    }

    public function test_user_cannot_see_change_or_archive_another_users_transaction(): void
    {
        $a = $this->makeUser();
        $b = $this->makeUser();

        $id = $this->actingAs($a)->spa()->postJson('/api/v1/transactions', $this->swapPayload())->json('data.id');

        $this->actingAs($b)->spa()->getJson("/api/v1/transactions/$id")->assertNotFound();
        $this->actingAs($b)->spa()->patchJson("/api/v1/transactions/$id", $this->swapPayload())->assertNotFound();
        $this->actingAs($b)->spa()->deleteJson("/api/v1/transactions/$id")->assertNotFound();
        $this->actingAs($b)->spa()->getJson("/api/v1/transactions/$id/timeline")->assertNotFound();

        $this->actingAs($b)->spa()->getJson('/api/v1/transactions')
            ->assertOk()->assertJsonCount(0, 'data');
        $this->actingAs($a)->spa()->getJson('/api/v1/transactions')
            ->assertOk()->assertJsonCount(1, 'data');
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->spa()->getJson('/api/v1/transactions')->assertUnauthorized();
        $this->spa()->postJson('/api/v1/transactions', [])->assertUnauthorized();
        $this->spa()->getJson('/api/v1/assets')->assertUnauthorized();
    }

    public function test_idempotency_key_prevents_duplicates(): void
    {
        $user = $this->makeUser();
        $headers = ['Idempotency-Key' => 'tp-test-key-0001'];

        $first = $this->actingAs($user)->spa()->withHeaders($headers)
            ->postJson('/api/v1/transactions', $this->swapPayload());
        $first->assertCreated()->assertHeader('Idempotent-Replayed', 'false');

        $second = $this->actingAs($user)->spa()->withHeaders($headers)
            ->postJson('/api/v1/transactions', $this->swapPayload());
        $second->assertOk()->assertHeader('Idempotent-Replayed', 'true');

        $this->assertSame(1, CryptoTransaction::count());
        $this->assertSame($first->json('data.id'), $second->json('data.id'));
    }

    public function test_update_replaces_lines_and_records_before_and_after(): void
    {
        $user = $this->makeUser();
        $id = $this->actingAs($user)->spa()->postJson('/api/v1/transactions', $this->swapPayload())->json('data.id');

        $payload = $this->swapPayload();
        $payload['legs'][0]['quantity'] = '50';
        $payload['fees'] = [];

        $this->actingAs($user)->spa()->patchJson("/api/v1/transactions/$id", $payload)
            ->assertOk()
            ->assertJsonPath('data.legs.0.quantity', '50')
            ->assertJsonCount(0, 'data.fees');

        $event = AuditEvent::where('action', 'updated')->firstOrFail();
        $this->assertSame('100', $event->changes['before']['legs'][0]['quantity']);
        $this->assertSame('50', $event->changes['after']['legs'][0]['quantity']);
    }

    public function test_archive_hides_from_default_list_and_blocks_edits(): void
    {
        $user = $this->makeUser();
        $id = $this->actingAs($user)->spa()->postJson('/api/v1/transactions', $this->swapPayload())->json('data.id');

        $this->actingAs($user)->spa()->deleteJson("/api/v1/transactions/$id")
            ->assertOk()->assertJsonPath('data.status', 'archived');

        $this->actingAs($user)->spa()->getJson('/api/v1/transactions')->assertJsonCount(0, 'data');
        $this->actingAs($user)->spa()->getJson('/api/v1/transactions?status=archived')->assertJsonCount(1, 'data');
        $this->actingAs($user)->spa()->patchJson("/api/v1/transactions/$id", $this->swapPayload())->assertStatus(409);
        $this->assertDatabaseHas('audit_events', ['action' => 'archived']);
    }

    public function test_timeline_lists_events_in_order(): void
    {
        $user = $this->makeUser();
        $id = $this->actingAs($user)->spa()->postJson('/api/v1/transactions', $this->swapPayload())->json('data.id');
        $this->actingAs($user)->spa()->patchJson("/api/v1/transactions/$id", $this->swapPayload(['notes' => 'edited']));

        $this->actingAs($user)->spa()->getJson("/api/v1/transactions/$id/timeline")
            ->assertOk()
            ->assertJsonPath('data.0.action', 'created')
            ->assertJsonPath('data.1.action', 'updated');
    }

    public function test_list_filters_by_type_and_search(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user)->spa()->postJson('/api/v1/transactions', $this->swapPayload(['reference' => 'ORDER-777']));
        $this->actingAs($user)->spa()->postJson('/api/v1/transactions', [
            'type' => 'deposit', 'occurred_at' => '2026-12-12T08:00',
            'legs' => [['direction' => 'in', 'asset_id' => $this->asset('BTC')->id, 'quantity' => '0.5']],
        ]);

        $this->actingAs($user)->spa()->getJson('/api/v1/transactions?type=deposit')->assertJsonCount(1, 'data');
        $this->actingAs($user)->spa()->getJson('/api/v1/transactions?q=order-777')->assertJsonCount(1, 'data');
        $this->actingAs($user)->spa()->getJson('/api/v1/transactions')->assertJsonCount(2, 'data');
    }

    public function test_audit_events_cannot_be_changed(): void
    {
        $user = $this->makeUser();
        $this->actingAs($user)->spa()->postJson('/api/v1/transactions', $this->swapPayload());
        $event = AuditEvent::firstOrFail();

        try {
            $event->update(['action' => 'tampered']);
            $this->fail('The model allowed an audit update.');
        } catch (LogicException) {
            $this->assertTrue(true);
        }

        $this->expectException(QueryException::class);
        DB::table('audit_events')->update(['action' => 'tampered']);
    }
}