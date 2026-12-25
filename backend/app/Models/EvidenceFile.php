<?php

namespace App\Models;

use App\Models\Concerns\OwnedByUser;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EvidenceFile extends Model
{
    use HasUlids, OwnedByUser;

    protected $fillable = [
        'crypto_transaction_id', 'fiat_payment_id', 'original_name', 'mime_type',
        'size_bytes', 'sha256', 'disk', 'path',
    ];

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(CryptoTransaction::class, 'crypto_transaction_id');
    }

    public function payment(): BelongsTo
    {
        return $this->belongsTo(FiatPayment::class, 'fiat_payment_id');
    }
}