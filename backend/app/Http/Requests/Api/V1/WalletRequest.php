<?php

namespace App\Http\Requests\Api\V1;

use App\Enums\WalletType;
use App\Rules\NoSeedPhrase;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class WalletRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $required = $this->isMethod('POST') ? 'required' : 'sometimes';

        return [
            'label' => [$required, 'string', 'max:100', new NoSeedPhrase],
            'type' => [$required, Rule::enum(WalletType::class)],
            'address' => ['nullable', 'string', 'max:255', new NoSeedPhrase],
            'network_id' => ['nullable', 'string', Rule::exists('networks', 'id')->where('is_active', true)],
        ];
    }
}