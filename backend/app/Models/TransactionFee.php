<?php

namespace App\Models;

use App\Enums\FeeCategory;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TransactionFee extends Model
{
    use HasUlids;

    protected $fillable = ['asset_id', 'amount', 'category', 'reference'];

    protected function casts(): array
    {
        return ['category' => FeeCategory::class];
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }
}