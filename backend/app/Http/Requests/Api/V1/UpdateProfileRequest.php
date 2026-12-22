<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    // Email is deliberately not editable here (see Phase 2 decisions).
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'timezone' => ['sometimes', 'required', 'timezone:all'],
            // Phase 3 will constrain this to the fiat assets catalogue.
            'display_currency' => ['sometimes', 'required', 'string', 'regex:/^[A-Z]{3}$/'],
        ];
    }
}