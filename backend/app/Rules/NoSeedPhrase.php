<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/** Heuristic: 12+ lowercase words of 3-8 letters looks like a recovery phrase. */
class NoSeedPhrase implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_string($value)) {
            return;
        }

        $words = preg_split('/\s+/', trim($value), -1, PREG_SPLIT_NO_EMPTY);

        if (count($words) >= 12 && count(array_filter($words, fn ($w) => preg_match('/^[a-z]{3,8}$/', $w))) === count($words)) {
            $fail('This looks like a recovery phrase. Never enter seed phrases, private keys or passwords in TradeProof.');
        }
    }
}