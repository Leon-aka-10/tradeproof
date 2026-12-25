<?php

namespace App\Services;

use App\Enums\TransactionStatus;
use App\Models\CryptoTransaction;
use App\Models\User;
use App\Support\Decimal;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

final class TransactionRecorder
{
    public function __construct(private AuditLogger $audit) {}

    public function create(
        User $user,
        array $data,
        ?string $idempotencyKey
    ): array {
        try {
            return DB::transaction(function () use ($user, $data, $idempotencyKey) {
                if ($idempotencyKey !== null) {
                    $existing = $user->cryptoTransactions()
                        ->where('idempotency_key', $idempotencyKey)
                        ->first();

                    if ($existing) {
                        return [$this->fresh($existing), false];
                    }
                }

                $tx = $user->cryptoTransactions()->create([
                    ...$this->header($data),
                    'status' => TransactionStatus::Recorded,
                    'idempotency_key' => $idempotencyKey,
                ]);

                $this->replaceLines($tx, $data);

                $tx = $this->fresh($tx);

                $this->audit->record(
                    $user,
                    'created',
                    'crypto_transaction',
                    $tx->id,
                    [
                        'after' => $this->snapshot($tx),
                    ]
                );

                return [$tx, true];
            });
        } catch (UniqueConstraintViolationException $e) {
            if ($idempotencyKey === null) {
                throw $e;
            }

            $existing = $user->cryptoTransactions()
                ->where('idempotency_key', $idempotencyKey)
                ->firstOrFail();

            return [$this->fresh($existing), false];
        }
    }

    public function update(
        User $user,
        CryptoTransaction $tx,
        array $data
    ): CryptoTransaction {
        return DB::transaction(function () use ($user, $tx, $data) {
            $locked = CryptoTransaction::query()
                ->where('user_id', $user->id)
                ->whereKey($tx->id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_if(
                $locked->status === TransactionStatus::Archived,
                409,
                'Archived records cannot be changed.'
            );

            $before = $this->snapshot($this->fresh($locked));

            $locked->update($this->header($data));

            $this->replaceLines($locked, $data);

            $locked = $this->fresh($locked);

            $this->audit->record(
                $user,
                'updated',
                'crypto_transaction',
                $locked->id,
                [
                    'before' => $before,
                    'after' => $this->snapshot($locked),
                ]
            );

            return $locked;
        });
    }

    public function archive(
        User $user,
        CryptoTransaction $tx
    ): CryptoTransaction {
        return DB::transaction(function () use ($user, $tx) {
            $locked = CryptoTransaction::query()
                ->where('user_id', $user->id)
                ->whereKey($tx->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($locked->status === TransactionStatus::Archived) {
                return $this->fresh($locked);
            }

            $before = [
                'status' => $locked->status->value,
            ];

            $locked->update([
                'status' => TransactionStatus::Archived,
            ]);

            $this->audit->record(
                $user,
                'archived',
                'crypto_transaction',
                $locked->id,
                [
                    'before' => $before,
                    'after' => [
                        'status' => TransactionStatus::Archived->value,
                    ],
                ]
            );

            return $this->fresh($locked);
        });
    }

    public function snapshot(CryptoTransaction $tx): array
    {
        return [
            'type' => $tx->type->value,
            'status' => $tx->status->value,
            'occurred_at' => $tx->occurred_at
                ->utc()
                ->toIso8601ZuluString(),
            'platform' => $tx->platform,
            'counterparty' => $tx->counterparty,
            'reference' => $tx->reference,
            'notes' => $tx->notes,

            'legs' => $tx->legs->map(fn ($leg) => [
                'direction' => $leg->direction->value,
                'asset' => $leg->asset->symbol,
                'quantity' => Decimal::trim($leg->quantity),
                'wallet_id' => $leg->wallet_id,
                'network_id' => $leg->network_id,
                'tx_hash' => $leg->tx_hash,
                'reference' => $leg->reference,
            ])->values()->all(),

            'fees' => $tx->fees->map(fn ($fee) => [
                'asset' => $fee->asset->symbol,
                'amount' => Decimal::trim($fee->amount),
                'category' => $fee->category->value,
                'reference' => $fee->reference,
            ])->values()->all(),
        ];
    }

    private function header(array $data): array
    {
        return Arr::only($data, [
            'type',
            'occurred_at',
            'platform',
            'counterparty',
            'reference',
            'notes',
        ]);
    }

    private function replaceLines(
        CryptoTransaction $tx,
        array $data
    ): void {
        $tx->fees()->delete();
        $tx->legs()->delete();

        foreach (array_values($data['legs']) as $i => $leg) {
            $tx->legs()->create([
                'direction' => $leg['direction'],
                'asset_id' => $leg['asset_id'],
                'quantity' => $leg['quantity'],
                'wallet_id' => $leg['wallet_id'] ?? null,
                'network_id' => $leg['network_id'] ?? null,
                'tx_hash' => $leg['tx_hash'] ?? null,
                'reference' => $leg['reference'] ?? null,
                'position' => $i,
            ]);
        }

        foreach (array_values($data['fees'] ?? []) as $fee) {
            $tx->fees()->create([
                'asset_id' => $fee['asset_id'],
                'amount' => $fee['amount'],
                'category' => $fee['category'],
                'reference' => $fee['reference'] ?? null,
            ]);
        }
    }

    private function fresh(CryptoTransaction $tx): CryptoTransaction
    {
        return $tx->fresh([
            'legs.asset',
            'legs.wallet',
            'legs.network',
            'fees.asset',
        ]);
    }
}
