<?php

namespace App\Domain\Transactions;

use App\Enums\AssetType;
use App\Enums\LegDirection;
use App\Enums\TransactionType;
use App\Support\Decimal;

final class LegRules
{
    /**
     * @param  list<array{direction: LegDirection, asset: \App\Models\Asset, quantity: string, wallet_id: ?string}>  $legs
     * @return list<string> problems; empty when the legs make sense for the type
     */
    public static function problems(TransactionType $type, array $legs): array
    {
        $in = array_values(array_filter($legs, fn (array $l) => $l['direction'] === LegDirection::In));
        $out = array_values(array_filter($legs, fn (array $l) => $l['direction'] === LegDirection::Out));

        return match ($type) {
            TransactionType::Purchase => self::oneForOne('purchase', $in, $out),
            TransactionType::Sale => self::oneForOne('sale', $in, $out),
            TransactionType::P2pPurchase => self::p2p('P2P purchase', $in, $out, payFiat: true),
            TransactionType::P2pSale => self::p2p('P2P sale', $in, $out, payFiat: false),
            TransactionType::Deposit => count($in) === 1 && count($out) === 0
                ? [] : ['A deposit needs exactly one incoming leg and no outgoing legs.'],
            TransactionType::Withdrawal => count($out) === 1 && count($in) === 0
                ? [] : ['A withdrawal needs exactly one outgoing leg and no incoming legs.'],
            TransactionType::InternalTransfer => self::transfer($in, $out),
            TransactionType::Swap => self::swap($in, $out),
            TransactionType::Other => [],
        };
    }

    private static function oneForOne(string $label, array $in, array $out): array
    {
        if (count($in) !== 1 || count($out) !== 1) {
            return ["A {$label} needs exactly one outgoing and one incoming leg."];
        }

        return $in[0]['asset']->id === $out[0]['asset']->id
            ? ['The outgoing and incoming assets must be different.']
            : [];
    }

    private static function p2p(string $label, array $in, array $out, bool $payFiat): array
    {
        $problems = self::oneForOne($label, $in, $out);
        if ($problems !== []) {
            return $problems;
        }

        $fiat = $payFiat ? $out[0]['asset'] : $in[0]['asset'];
        $crypto = $payFiat ? $in[0]['asset'] : $out[0]['asset'];

        if ($fiat->type !== AssetType::Fiat || $crypto->type !== AssetType::Crypto) {
            return [$payFiat
                ? 'A P2P purchase pays fiat (outgoing leg) and receives crypto (incoming leg).'
                : 'A P2P sale sends crypto (outgoing leg) and receives fiat (incoming leg).'];
        }

        return [];
    }

    private static function transfer(array $in, array $out): array
    {
        if (count($in) !== 1 || count($out) !== 1) {
            return ['A transfer needs exactly one outgoing and one incoming leg.'];
        }

        $problems = [];

        if ($in[0]['asset']->id !== $out[0]['asset']->id) {
            $problems[] = 'A transfer must keep the same asset on both sides.';
        } elseif (Decimal::cmp($in[0]['quantity'], $out[0]['quantity']) !== 0) {
            $problems[] = 'A transfer must move the same quantity on both sides. Record network fees separately.';
        }

        if (empty($out[0]['wallet_id']) || empty($in[0]['wallet_id'])) {
            $problems[] = 'A transfer needs a source wallet (outgoing) and a destination wallet (incoming).';
        } elseif ($out[0]['wallet_id'] === $in[0]['wallet_id']) {
            $problems[] = 'Source and destination wallets must be different.';
        }

        return $problems;
    }

    private static function swap(array $in, array $out): array
    {
        if ($in === [] || $out === []) {
            return ['A swap needs at least one outgoing and one incoming leg.'];
        }

        $inIds = array_map(fn ($l) => $l['asset']->id, $in);
        $outIds = array_map(fn ($l) => $l['asset']->id, $out);

        return array_intersect($inIds, $outIds) !== []
            ? ['A swap cannot send and receive the same asset.']
            : [];
    }
}