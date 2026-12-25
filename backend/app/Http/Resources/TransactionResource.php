<?php

namespace App\Http\Resources;

use App\Support\Decimal;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\CryptoTransaction */
class TransactionResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type->value,
            'status' => $this->status->value,
            'occurred_at' => $this->occurred_at->utc()->toIso8601ZuluString(),
            'platform' => $this->platform,
            'counterparty' => $this->counterparty,
            'reference' => $this->reference,
            'notes' => $this->notes,

            'legs' => $this->legs->map(fn ($l) => [
                'id' => $l->id,
                'direction' => $l->direction->value,
                'asset' => $this->asset($l->asset),
                'quantity' => Decimal::trim($l->quantity),
                'wallet' => $l->wallet
                    ? [
                        'id' => $l->wallet->id,
                        'label' => $l->wallet->label,
                    ]
                    : null,
                'network' => $l->network
                    ? [
                        'id' => $l->network->id,
                        'name' => $l->network->name,
                    ]
                    : null,
                'tx_hash' => $l->tx_hash,
                'reference' => $l->reference,
            ])->values(),

            'fees' => $this->fees->map(fn ($f) => [
                'id' => $f->id,
                'asset' => $this->asset($f->asset),
                'amount' => Decimal::trim($f->amount),
                'category' => $f->category->value,
                'reference' => $f->reference,
            ])->values(),

            'evidence_count' => (int) ($this->evidence_count ?? 0),

            'payment' => $this->payment
                ? (new PaymentResource($this->payment))->resolve($request)
                : null,

            'created_at' => $this->created_at?->utc()->toIso8601ZuluString(),
            'updated_at' => $this->updated_at?->utc()->toIso8601ZuluString(),
        ];
    }

    private function asset($asset): array
    {
        return [
            'id' => $asset->id,
            'symbol' => $asset->symbol,
            'name' => $asset->name,
            'type' => $asset->type->value,
            'decimals' => $asset->decimals,
        ];
    }
}
