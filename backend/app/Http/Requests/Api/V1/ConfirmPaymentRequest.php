<?php

namespace App\Http\Requests\Api\V1;

use App\Rules\NoSeedPhrase;
use Illuminate\Foundation\Http\FormRequest;

class ConfirmPaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['note' => ['nullable', 'string', 'max:1000', new NoSeedPhrase]];
    }
}