<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Throwable;

final class LocalDateTime
{
    private const FORMAT = '/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?)?(Z|[+-]\d{2}:?\d{2})?$/i';

    /** Naive values are read in $timezone; values with Z or an offset are taken as given. Returns UTC. */
    public static function parse(string $value, string $timezone): ?CarbonImmutable
    {
        $value = trim($value);

        if (! preg_match(self::FORMAT, $value)) {
            return null;
        }

        try {
            $hasOffset = (bool) preg_match('/(Z|[+-]\d{2}:?\d{2})$/i', $value)
                && strlen($value) > 10;

            return CarbonImmutable::parse($value, $hasOffset ? null : $timezone)->utc();
        } catch (Throwable) {
            return null;
        }
    }
}