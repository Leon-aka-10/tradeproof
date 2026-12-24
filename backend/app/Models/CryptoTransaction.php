<?php

namespace App\Models;

use App\Enums\TransactionStatus;
use App\Enums\TransactionType;
use App\Models\Concerns\OwnedByUser;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CryptoTransaction extends Model
{
    use HasUlids, OwnedByUser;

    protected $fillable = [
        'type', 'occurred_at', 'status', 'platform', 'counterparty',
        'reference', 'notes', 'idempotency_key',
    ];

    protected function casts(): array
    {
        return [
            'type' => TransactionType::class,
            'status' => TransactionStatus::class,
            'occurred_at' => 'datetime',
        ];
    }

    public function legs(): HasMany
    {
        return $this->hasMany(TransactionLeg::class)->orderBy('position');
    }

    public function fees(): HasMany
    {
        return $this->hasMany(TransactionFee::class)->orderBy('created_at')->orderBy('id');
    }
}