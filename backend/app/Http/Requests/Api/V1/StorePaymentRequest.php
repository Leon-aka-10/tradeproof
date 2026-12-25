<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Asset;
use App\Rules\NoSeedPhrase;
use App\Support\AmountCheck;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'expected_amount' => ['required', 'string', 'regex:/^\d{1,20}(\.\d{1,18})?$/'],
            'currency_asset_id' => [
                'required', 'string',
                Rule::exists('assets', 'id')->where('is_active', true)->where('type', 'fiat'),
            ],
            'payment_method' => ['nullable', 'string', 'max:100', new NoSeedPhrase],
            'reference' => ['nullable', 'string', 'max:255', new NoSeedPhrase],
            'as_draft' => ['sometimes', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }

            $asset = Asset::findOrFail($this->input('currency_asset_id'));
            $problem = AmountCheck::problem($this->input('expected_amount'), $asset);
            if ($problem) {
                $v->errors()->add('expected_amount', $problem);
            }
        });
    }
}