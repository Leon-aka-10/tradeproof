<?php

namespace App\Models;

use App\Enums\LegDirection;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TransactionLeg extends Model
{
    use HasUlids;

    protected $fillable = [
        'direction', 'asset_id', 'quantity', 'wallet_id', 'network_id',
        'tx_hash', 'reference', 'position',
    ];

    protected function casts(): array
    {
        return ['direction' => LegDirection::class];
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    public function wallet(): BelongsTo
    {
        return $this->belongsTo(Wallet::class);
    }

    public function network(): BelongsTo
    {
        return $this->belongsTo(Network::class);
    }
}