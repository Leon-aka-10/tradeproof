<?php

namespace App\Http\Requests\Api\V1;

use App\Rules\NoSeedPhrase;
use App\Support\AmountCheck;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpdatePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'expected_amount' => ['sometimes', 'required', 'string', 'regex:/^\d{1,20}(\.\d{1,18})?$/'],
            'payment_method' => ['sometimes', 'nullable', 'string', 'max:100', new NoSeedPhrase],
            'reference' => ['sometimes', 'nullable', 'string', 'max:255', new NoSeedPhrase],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            if ($v->errors()->isNotEmpty() || ! $this->has('expected_amount')) {
                return;
            }

            // Another user's payment resolves to null here; the controller then answers 404.
            $payment = $this->user()->fiatPayments()->with('currency')->find($this->route('payment'));
            if ($payment === null) {
                return;
            }

            $problem = AmountCheck::problem($this->input('expected_amount'), $payment->currency);
            if ($problem) {
                $v->errors()->add('expected_amount', $problem);
            }
        });
    }
}