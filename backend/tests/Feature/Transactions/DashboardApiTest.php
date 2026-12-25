<?php

namespace Tests\Feature\Transactions;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\ActsAsSpa;
use Tests\Concerns\CatalogueHelpers;
use Tests\TestCase;

class DashboardApiTest extends TestCase
{
    use RefreshDatabase, ActsAsSpa, CatalogueHelpers;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedCatalogue();
    }

    private function deposit(int $day): string
    {
        return $this->spa()->postJson('/api/v1/transactions', [
            'type' => 'deposit',
            'occurred_at' => sprintf('2026-12-%02dT10:00', $day),
            'legs' => [['direction' => 'in', 'asset_id' => $this->asset('BTC')->id, 'quantity' => '0.1']],
        ])->json('data.id');
    }

    public function test_requires_authentication(): void
    {
        $this->spa()->getJson('/api/v1/dashboard/summary')->assertUnauthorized();
    }

    public function test_empty_summary(): void
    {
        $this->actingAs($this->makeUser())->spa()->getJson('/api/v1/dashboard/summary')
            ->assertOk()
            ->assertJsonPath('data.transactions_count', 0)
            ->assertJsonPath('data.last_activity_at', null)
            ->assertJsonCount(0, 'data.recent');
    }

    public function test_summary_counts_only_own_recorded_transactions(): void
    {
        $a = $this->makeUser();
        $b = $this->makeUser();

        $ids = [];
        $this->actingAs($a);
        foreach (range(1, 6) as $day) {
            $ids[$day] = $this->deposit($day);
        }
        $this->actingAs($a)->spa()->deleteJson("/api/v1/transactions/{$ids[1]}")->assertOk();

        $this->actingAs($b);
        $this->deposit(9);

        $this->actingAs($a)->spa()->getJson('/api/v1/dashboard/summary')
            ->assertOk()
            ->assertJsonPath('data.transactions_count', 5)
            ->assertJsonCount(5, 'data.recent')
            ->assertJsonPath('data.recent.0.occurred_at', '2026-12-06T09:00:00Z');

        $this->actingAs($b)->spa()->getJson('/api/v1/dashboard/summary')
            ->assertJsonPath('data.transactions_count', 1);
    }
}