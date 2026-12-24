<?php

namespace Database\Seeders;

use App\Models\Asset;
use Illuminate\Database\Seeder;

class AssetSeeder extends Seeder
{
    public function run(): void
    {
        $assets = [
            ['NGN', 'Nigerian naira', 'fiat', 2],
            ['USD', 'US dollar', 'fiat', 2],
            ['GBP', 'British pound', 'fiat', 2],
            ['EUR', 'Euro', 'fiat', 2],
            ['GHS', 'Ghanaian cedi', 'fiat', 2],
            ['KES', 'Kenyan shilling', 'fiat', 2],
            ['ZAR', 'South African rand', 'fiat', 2],
            ['BTC', 'Bitcoin', 'crypto', 8],
            ['ETH', 'Ethereum', 'crypto', 18],
            ['USDT', 'Tether', 'crypto', 6],
            ['USDC', 'USD Coin', 'crypto', 6],
            ['BNB', 'BNB', 'crypto', 18],
            ['SOL', 'Solana', 'crypto', 9],
            ['TRX', 'TRON', 'crypto', 6],
        ];

        foreach ($assets as [$symbol, $name, $type, $decimals]) {
            Asset::updateOrCreate(
                ['symbol' => $symbol],
                ['name' => $name, 'type' => $type, 'decimals' => $decimals, 'is_active' => true]
            );
        }
    }
}