<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\EvidenceFile */
class EvidenceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'transaction_id' => $this->crypto_transaction_id,
            'payment_id' => $this->fiat_payment_id,
            'original_name' => $this->original_name,
            'mime_type' => $this->mime_type,
            'size_bytes' => (int) $this->size_bytes,
            'sha256' => $this->sha256,
            'provenance' => 'user_uploaded',
            'uploaded_at' => $this->created_at->utc()->toIso8601ZuluString(),
        ];
    }
}