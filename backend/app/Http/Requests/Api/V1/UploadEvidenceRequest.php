<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UploadEvidenceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'file' => [
                'required', 'file',
                'max:'.config('tradeproof.evidence.max_kb'),
                'mimetypes:'.implode(',', config('tradeproof.evidence.mimes')),
            ],
            'payment_id' => [
                'nullable', 'string',
                Rule::exists('fiat_payments', 'id')->where('user_id', $this->user()->id),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'file.mimetypes' => 'Only JPEG, PNG, WebP and PDF files are accepted.',
            'file.max' => 'Files can be at most 10 MB.',
        ];
    }
}