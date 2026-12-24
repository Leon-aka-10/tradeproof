<?php

namespace Database\Seeders;

use App\Models\Network;
use Illuminate\Database\Seeder;

class NetworkSeeder extends Seeder
{
    public function run(): void
    {
        $networks = [
            ['bitcoin', 'Bitcoin', null],
            ['ethereum', 'Ethereum', '1'],
            ['bnb-smart-chain', 'BNB Smart Chain', '56'],
            ['tron', 'Tron', null],
            ['solana', 'Solana', null],
            ['polygon', 'Polygon', '137'],
        ];

        foreach ($networks as [$slug, $name, $chainId]) {
            Network::updateOrCreate(
                ['slug' => $slug],
                ['name' => $name, 'chain_id' => $chainId, 'is_active' => true]
            );
        }
    }
}