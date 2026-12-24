<?php

namespace App\Support;

/** Exact decimal helpers on numeric strings. Never use float for money. */
final class Decimal
{
    public const SCALE = 18;

    public static function isValid(string $value): bool
    {
        return (bool) preg_match('/^\d{1,20}(\.\d{1,18})?$/', $value);
    }

    public static function scaleOf(string $value): int
    {
        $pos = strpos($value, '.');

        return $pos === false ? 0 : strlen($value) - $pos - 1;
    }

    public static function add(string $a, string $b): string
    {
        return bcadd($a, $b, self::SCALE);
    }

    public static function sub(string $a, string $b): string
    {
        return bcsub($a, $b, self::SCALE);
    }

    public static function mul(string $a, string $b): string
    {
        return bcmul($a, $b, self::SCALE);
    }

    public static function cmp(string $a, string $b): int
    {
        return bccomp($a, $b, self::SCALE);
    }

    public static function isPositive(string $value): bool
    {
        return self::cmp($value, '0') > 0;
    }

    /** "100.500000000000000000" -> "100.5", "0.000" -> "0" */
    public static function trim(string $value): string
    {
        if (! str_contains($value, '.')) {
            return $value;
        }

        return rtrim(rtrim($value, '0'), '.');
    }
}