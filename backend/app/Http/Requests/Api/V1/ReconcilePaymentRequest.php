<?php

namespace App\Http\Requests\Api\V1;

use App\Rules\NoSeedPhrase;
use App\Support\AmountCheck;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class ReconcilePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'actual_amount' => ['required', 'string', 'regex:/^\d{1,20}(\.\d{1,18})?$/'],
            'payment_method' => ['nullable', 'string', 'max:100', new NoSeedPhrase],
            'reference' => ['nullable', 'string', 'max:255', new NoSeedPhrase],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            if ($v->errors()->isNotEmpty()) {
                return;
            }

            $payment = $this->user()->fiatPayments()->with('currency')->find($this->route('payment'));
            if ($payment === null) {
                return;
            }

            $problem = AmountCheck::problem($this->input('actual_amount'), $payment->currency, allowZero: true);
            if ($problem) {
                $v->errors()->add('actual_amount', $problem);
            }
        });
    }
}