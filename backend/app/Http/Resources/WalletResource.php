<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Wallet */
class WalletResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'label' => $this->label,
            'type' => $this->type->value,
            'address' => $this->address,
            'network' => $this->network ? ['id' => $this->network->id, 'name' => $this->network->name] : null,
            'archived_at' => $this->archived_at?->utc()->toIso8601ZuluString(),
        ];
    }
}