<?php

namespace App\Models;

use App\Enums\AssetType;
use Illuminate\Database\Eloquent\Concerns\HasUlids;
use Illuminate\Database\Eloquent\Model;

class Asset extends Model
{
    use HasUlids;

    protected $fillable = ['symbol', 'name', 'type', 'decimals', 'is_active'];

    protected function casts(): array
    {
        return ['type' => AssetType::class, 'decimals' => 'integer', 'is_active' => 'boolean'];
    }
}