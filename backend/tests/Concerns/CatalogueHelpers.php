<?php

namespace Tests\Concerns;

use App\Models\Asset;
use App\Models\User;
use Database\Seeders\AssetSeeder;
use Database\Seeders\NetworkSeeder;

trait CatalogueHelpers
{
    protected function seedCatalogue(): void
    {
        $this->seed([AssetSeeder::class, NetworkSeeder::class]);
    }

    protected function asset(string $symbol): Asset
    {
        return Asset::where('symbol', $symbol)->firstOrFail();
    }

    protected function makeUser(): User
    {
        return User::factory()->create(['timezone' => 'Africa/Lagos', 'display_currency' => 'NGN']);
    }
}