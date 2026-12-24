<?php

namespace Tests\Unit;

use App\Domain\Transactions\LegRules;
use App\Enums\LegDirection;
use App\Enums\TransactionType;
use App\Models\Asset;
use Tests\TestCase;

class LegRulesTest extends TestCase
{
    private function asset(string $symbol, string $type = 'crypto'): Asset
    {
        return (new Asset)->forceFill(['id' => $symbol, 'symbol' => $symbol, 'type' => $type, 'decimals' => 8]);
    }

    private function leg(string $dir, Asset $asset, string $qty = '1', ?string $wallet = null): array
    {
        return [
            'direction' => LegDirection::from($dir),
            'asset' => $asset,
            'quantity' => $qty,
            'wallet_id' => $wallet,
        ];
    }

    public function test_valid_swap(): void
    {
        $legs = [$this->leg('out', $this->asset('USDT')), $this->leg('in', $this->asset('ETH'))];
        $this->assertSame([], LegRules::problems(TransactionType::Swap, $legs));
    }

    public function test_swap_cannot_use_the_same_asset_on_both_sides(): void
    {
        $legs = [$this->leg('out', $this->asset('USDT')), $this->leg('in', $this->asset('USDT'))];
        $this->assertNotEmpty(LegRules::problems(TransactionType::Swap, $legs));
    }

    public function test_p2p_sale_needs_crypto_out_and_fiat_in(): void
    {
        $good = [$this->leg('out', $this->asset('USDT')), $this->leg('in', $this->asset('NGN', 'fiat'))];
        $bad = [$this->leg('out', $this->asset('NGN', 'fiat')), $this->leg('in', $this->asset('USDT'))];

        $this->assertSame([], LegRules::problems(TransactionType::P2pSale, $good));
        $this->assertNotEmpty(LegRules::problems(TransactionType::P2pSale, $bad));
    }

    public function test_p2p_purchase_needs_fiat_out_and_crypto_in(): void
    {
        $good = [$this->leg('out', $this->asset('NGN', 'fiat')), $this->leg('in', $this->asset('USDT'))];
        $this->assertSame([], LegRules::problems(TransactionType::P2pPurchase, $good));
    }

    public function test_deposit_and_withdrawal_directions(): void
    {
        $btc = $this->asset('BTC');
        $this->assertSame([], LegRules::problems(TransactionType::Deposit, [$this->leg('in', $btc)]));
        $this->assertNotEmpty(LegRules::problems(TransactionType::Deposit, [$this->leg('out', $btc)]));
        $this->assertSame([], LegRules::problems(TransactionType::Withdrawal, [$this->leg('out', $btc)]));
        $this->assertNotEmpty(LegRules::problems(TransactionType::Withdrawal, [$this->leg('in', $btc)]));
    }

    public function test_transfer_needs_same_asset_same_quantity_and_two_wallets(): void
    {
        $usdt = $this->asset('USDT');

        $good = [$this->leg('out', $usdt, '50', 'w1'), $this->leg('in', $usdt, '50.000', 'w2')];
        $this->assertSame([], LegRules::problems(TransactionType::InternalTransfer, $good));

        $diffQty = [$this->leg('out', $usdt, '50', 'w1'), $this->leg('in', $usdt, '49', 'w2')];
        $this->assertNotEmpty(LegRules::problems(TransactionType::InternalTransfer, $diffQty));

        $sameWallet = [$this->leg('out', $usdt, '50', 'w1'), $this->leg('in', $usdt, '50', 'w1')];
        $this->assertNotEmpty(LegRules::problems(TransactionType::InternalTransfer, $sameWallet));

        $noWallet = [$this->leg('out', $usdt, '50'), $this->leg('in', $usdt, '50')];
        $this->assertNotEmpty(LegRules::problems(TransactionType::InternalTransfer, $noWallet));

        $diffAsset = [$this->leg('out', $usdt, '50', 'w1'), $this->leg('in', $this->asset('USDC'), '50', 'w2')];
        $this->assertNotEmpty(LegRules::problems(TransactionType::InternalTransfer, $diffAsset));
    }

    public function test_purchase_needs_one_leg_each_way(): void
    {
        $two = [$this->leg('out', $this->asset('NGN', 'fiat')), $this->leg('out', $this->asset('USD', 'fiat'))];
        $this->assertNotEmpty(LegRules::problems(TransactionType::Purchase, $two));
    }
}