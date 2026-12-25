<?php

namespace App\Models;

use App\Enums\PaymentState;
use App\Models\Concerns\OwnedByUser;
use App\Support\Decimal;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class FiatPayment extends Model
{
    use HasUlids, OwnedByUser;

    protected $fillable = [
        'crypto_transaction_id', 'currency_asset_id', 'expected_amount', 'actual_amount',
        'payment_method', 'reference', 'state', 'state_changed_at', 'confirmed_at',
        'disputed_at', 'closed_at', 'dispute_reason', 'confirmation_note',
    ];

    protected function casts(): array
    {
        return [
            'state' => PaymentState::class,
            'state_changed_at' => 'datetime',
            'confirmed_at' => 'datetime',
            'disputed_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(CryptoTransaction::class, 'crypto_transaction_id');
    }

    public function currency(): BelongsTo
    {
        return $this->belongsTo(Asset::class, 'currency_asset_id');
    }

    public function evidence(): HasMany
    {
        return $this->hasMany(EvidenceFile::class);
    }

    /** reported minus expected, or null until an amount is reported */
    public function variance(): ?string
    {
        return $this->actual_amount === null
            ? null
            : Decimal::sub($this->actual_amount, $this->expected_amount);
    }
}