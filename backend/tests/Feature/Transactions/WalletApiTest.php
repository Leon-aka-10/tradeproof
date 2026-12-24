<?php

namespace Tests\Feature\Transactions;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\ActsAsSpa;
use Tests\Concerns\CatalogueHelpers;
use Tests\TestCase;

class WalletApiTest extends TestCase
{
    use RefreshDatabase, ActsAsSpa, CatalogueHelpers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedCatalogue();
    }

    public function test_wallet_lifecycle(): void
    {
        $user = $this->makeUser();

        $id = $this->actingAs($user)->spa()->postJson('/api/v1/wallets', [
            'label' => 'Ledger', 'type' => 'self_custody', 'address' => '0xabc',
        ])->assertCreated()->json('data.id');

        $this->actingAs($user)->spa()->patchJson("/api/v1/wallets/$id", ['label' => 'Ledger Nano'])
            ->assertOk()->assertJsonPath('data.label', 'Ledger Nano');

        $this->actingAs($user)->spa()->getJson('/api/v1/wallets')->assertJsonCount(1, 'data');

        $this->actingAs($user)->spa()->deleteJson("/api/v1/wallets/$id")
            ->assertOk()->assertJsonPath('data.archived_at', fn ($v) => $v !== null);

        $this->actingAs($user)->spa()->getJson('/api/v1/wallets')->assertJsonCount(0, 'data');
        $this->actingAs($user)->spa()->getJson('/api/v1/wallets?include_archived=1')->assertJsonCount(1, 'data');
    }

    public function test_wallets_are_private_to_their_owner(): void
    {
        $a = $this->makeUser();
        $b = $this->makeUser();
        $id = $a->wallets()->create(['label' => 'Mine', 'type' => 'other'])->id;

        $this->actingAs($b)->spa()->getJson("/api/v1/wallets/$id")->assertNotFound();
        $this->actingAs($b)->spa()->patchJson("/api/v1/wallets/$id", ['label' => 'x'])->assertNotFound();
        $this->actingAs($b)->spa()->deleteJson("/api/v1/wallets/$id")->assertNotFound();
        $this->actingAs($b)->spa()->getJson('/api/v1/wallets')->assertJsonCount(0, 'data');
    }

    public function test_recovery_phrases_are_rejected(): void
    {
        $phrase = 'abandon ability able about above absent absorb abstract absurd abuse access accident';

        $this->actingAs($this->makeUser())->spa()->postJson('/api/v1/wallets', [
            'label' => $phrase, 'type' => 'self_custody',
        ])->assertUnprocessable()->assertJsonValidationErrors('label');
    }

    public function test_reference_data_is_available(): void
    {
        $this->actingAs($this->makeUser())->spa()->getJson('/api/v1/assets')
            ->assertOk()->assertJsonCount(14, 'data');
        $this->actingAs($this->makeUser())->spa()->getJson('/api/v1/networks')
            ->assertOk()->assertJsonCount(6, 'data');
    }
}