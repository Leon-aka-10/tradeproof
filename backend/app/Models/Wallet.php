<?php

namespace App\Models;

use App\Enums\WalletType;
use App\Models\Concerns\OwnedByUser;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Wallet extends Model
{
    use HasUlids, OwnedByUser;

    protected $fillable = ['label', 'type', 'address', 'network_id', 'archived_at'];

    protected function casts(): array
    {
        return ['type' => WalletType::class, 'archived_at' => 'datetime'];
    }

    public function network(): BelongsTo
    {
        return $this->belongsTo(Network::class);
    }
}