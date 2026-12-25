<?php

namespace App\Http\Requests\Api\V1;

use App\Rules\NoSeedPhrase;
use Illuminate\Foundation\Http\FormRequest;

class DisputePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return ['reason' => ['required', 'string', 'min:3', 'max:1000', new NoSeedPhrase]];
    }
}