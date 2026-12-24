<?php

namespace App\Http\Requests\Api\V1;

use App\Domain\Transactions\LegRules;
use App\Enums\FeeCategory;
use App\Enums\LegDirection;
use App\Enums\TransactionType;
use App\Models\Asset;
use App\Rules\NoSeedPhrase;
use App\Support\Decimal;
use App\Support\LocalDateTime;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $userId = $this->user()->id;
        $ownedWallet = Rule::exists('wallets', 'id')->where(
            fn ($q) => $q->where('user_id', $userId)->whereNull('archived_at')
        );
        $activeAsset = Rule::exists('assets', 'id')->where('is_active', true);
        $activeNetwork = Rule::exists('networks', 'id')->where('is_active', true);
        $amount = ['required', 'string', 'regex:/^\d{1,20}(\.\d{1,18})?$/'];

        return [
            'type' => ['required', Rule::enum(TransactionType::class)],
            'occurred_at' => ['required', 'string', 'max:40'],
            'platform' => ['nullable', 'string', 'max:100'],
            'counterparty' => ['nullable', 'string', 'max:255', new NoSeedPhrase],
            'reference' => ['nullable', 'string', 'max:255', new NoSeedPhrase],
            'notes' => [
                Rule::requiredIf(fn () => $this->input('type') === TransactionType::Other->value),
                'nullable', 'string', 'max:5000', new NoSeedPhrase,
            ],

            'legs' => ['required', 'array', 'min:1', 'max:10'],
            'legs.*.direction' => ['required', Rule::enum(LegDirection::class)],
            'legs.*.asset_id' => ['required', 'string', $activeAsset],
            'legs.*.quantity' => $amount,
            'legs.*.wallet_id' => ['nullable', 'string', $ownedWallet],
            'legs.*.network_id' => ['nullable', 'string', $activeNetwork],
            'legs.*.tx_hash' => ['nullable', 'string', 'max:128'],
            'legs.*.reference' => ['nullable', 'string', 'max:255', new NoSeedPhrase],

            'fees' => ['nullable', 'array', 'max:10'],
            'fees.*.asset_id' => ['required', 'string', $activeAsset],
            'fees.*.amount' => $amount,
            'fees.*.category' => ['required', Rule::enum(FeeCategory::class)],
            'fees.*.reference' => ['nullable', 'string', 'max:255'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            if (LocalDateTime::parse($this->input('occurred_at'), $this->user()->timezone) === null) {
                $validator->errors()->add('occurred_at', 'Use a valid date and time, for example 2026-12-10T09:30.');

                return;
            }

            $legInput = $this->input('legs');
            $feeInput = $this->input('fees') ?? [];

            $assets = Asset::query()
                ->whereIn('id', collect($legInput)->pluck('asset_id')->merge(collect($feeInput)->pluck('asset_id'))->unique())
                ->get()
                ->keyBy('id');

            $legs = [];
            foreach ($legInput as $i => $leg) {
                $asset = $assets[$leg['asset_id']];
                $this->checkAmount($validator, "legs.$i.quantity", $leg['quantity'], $asset);
                $legs[] = [
                    'direction' => LegDirection::from($leg['direction']),
                    'asset' => $asset,
                    'quantity' => $leg['quantity'],
                    'wallet_id' => $leg['wallet_id'] ?? null,
                ];
            }

            foreach ($feeInput as $i => $fee) {
                $this->checkAmount($validator, "fees.$i.amount", $fee['amount'], $assets[$fee['asset_id']]);
            }

            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            foreach (LegRules::problems(TransactionType::from($this->input('type')), $legs) as $problem) {
                $validator->errors()->add('legs', $problem);
            }
        });
    }

    /** Validated data with occurred_at converted to a UTC Carbon instance. */
    public function payload(): array
    {
        $data = $this->validated();
        $data['occurred_at'] = LocalDateTime::parse($data['occurred_at'], $this->user()->timezone);
        $data['fees'] = $data['fees'] ?? [];

        return $data;
    }

    private function checkAmount(Validator $validator, string $field, string $value, Asset $asset): void
    {
        if (! Decimal::isPositive($value)) {
            $validator->errors()->add($field, 'Must be greater than zero.');

            return;
        }

        if (Decimal::scaleOf($value) > $asset->decimals) {
            $validator->errors()->add($field, "{$asset->symbol} allows at most {$asset->decimals} decimal places.");
        }
    }
}