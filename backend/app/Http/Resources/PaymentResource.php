<?php

namespace App\Http\Resources;

use App\Support\Decimal;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\FiatPayment */
class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $variance = $this->variance();
        $iso = fn ($d) => $d?->utc()->toIso8601ZuluString();

        return [
            'id' => $this->id,
            'transaction_id' => $this->crypto_transaction_id,
            'state' => $this->state->value,
            'state_label' => $this->state->label(),
            'actions' => $this->state->actions(),
            'editable' => $this->state->isEditable(),

            'currency' => [
                'id' => $this->currency->id,
                'symbol' => $this->currency->symbol,
                'decimals' => $this->currency->decimals,
            ],

            'expected_amount' => Decimal::trim($this->expected_amount),
            'actual_amount' => $this->actual_amount === null
                ? null
                : Decimal::trim($this->actual_amount),
            'variance' => $variance === null
                ? null
                : Decimal::trim($variance),

            'payment_method' => $this->payment_method,
            'reference' => $this->reference,
            'dispute_reason' => $this->dispute_reason,
            'confirmation_note' => $this->confirmation_note,
            'confirmed_at' => $iso($this->confirmed_at),
            'disputed_at' => $iso($this->disputed_at),
            'closed_at' => $iso($this->closed_at),
            'state_changed_at' => $iso($this->state_changed_at),
            'created_at' => $iso($this->created_at),
            'updated_at' => $iso($this->updated_at),

            'transaction' => $this->whenLoaded('transaction', fn () => [
                'id' => $this->transaction->id,
                'type' => $this->transaction->type->value,
                'status' => $this->transaction->status->value,
                'occurred_at' => $this->transaction->occurred_at
                    ->utc()
                    ->toIso8601ZuluString(),
                'platform' => $this->transaction->platform,
                'legs' => $this->transaction->legs->map(fn ($l) => [
                    'direction' => $l->direction->value,
                    'symbol' => $l->asset->symbol,
                    'quantity' => Decimal::trim($l->quantity),
                ])->values(),
            ]),

            // Where each fact came from. Nothing here is independently verified.
            'provenance' => [
                'expected_amount' => 'user_entered',
                'actual_amount' => 'user_entered',
                'variance' => 'calculated',
                'evidence' => 'user_uploaded',
                'state' => 'user_stated',
            ],

            'independently_verified' => false,
        ];
    }
}
