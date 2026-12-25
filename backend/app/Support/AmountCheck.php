<?php

namespace App\Support;

use App\Models\Asset;

final class AmountCheck
{
    public static function problem(string $value, Asset $asset, bool $allowZero = false): ?string
    {
        if (! $allowZero && ! Decimal::isPositive($value)) {
            return 'Must be greater than zero.';
        }

        return Decimal::scaleOf($value) > $asset->decimals
            ? "{$asset->symbol} allows at most {$asset->decimals} decimal places."
            : null;
    }
}