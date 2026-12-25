<?php

namespace App\Services;

use App\Enums\PaymentState;
use App\Enums\TransactionStatus;
use App\Enums\TransactionType;
use App\Models\CryptoTransaction;
use App\Models\FiatPayment;
use App\Models\User;
use App\Support\Decimal;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

final class PaymentWorkflow
{
    private const RECONCILABLE = [
        PaymentState::AwaitingPayment,
        PaymentState::PaymentEvidenceUploaded,
        PaymentState::AwaitingUserVerification,
        PaymentState::Disputed,
    ];

    public function __construct(private AuditLogger $audit) {}

    public function create(
        User $user,
        CryptoTransaction $tx,
        array $data,
        bool $asDraft
    ): FiatPayment {
        abort_unless(
            in_array($tx->type, [
                TransactionType::P2pPurchase,
                TransactionType::P2pSale,
            ], true),
            422,
            'Payment reconciliation is available for P2P purchases and sales.'
        );

        abort_if(
            $this->transactionIsArchived($tx->id),
            409,
            'Archived records cannot be changed.'
        );

        try {
            return DB::transaction(function () use ($user, $tx, $data, $asDraft) {
                $lockedTransaction = CryptoTransaction::query()
                    ->whereKey($tx->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                abort_if(
                    $lockedTransaction->status === TransactionStatus::Archived,
                    409,
                    'Archived records cannot be changed.'
                );

                abort_if(
                    $lockedTransaction->payment()->exists(),
                    409,
                    'This transaction already has a payment record.'
                );

                $payment = $user->fiatPayments()->create([
                    'crypto_transaction_id' => $lockedTransaction->id,
                    'currency_asset_id' => $data['currency_asset_id'],
                    'expected_amount' => $data['expected_amount'],
                    'payment_method' => $data['payment_method'] ?? null,
                    'reference' => $data['reference'] ?? null,
                    'state' => $asDraft
                        ? PaymentState::Draft
                        : PaymentState::AwaitingPayment,
                    'state_changed_at' => now(),
                ]);

                $payment = $this->fresh($payment);

                $this->audit->record(
                    $user,
                    'created',
                    'fiat_payment',
                    $payment->id,
                    [
                        'after' => $this->snapshot($payment),
                    ],
                    $lockedTransaction->id
                );

                return $payment;
            });
        } catch (UniqueConstraintViolationException) {
            abort(409, 'This transaction already has a payment record.');
        }
    }

    public function update(
        User $user,
        FiatPayment $payment,
        array $data
    ): FiatPayment {
        return DB::transaction(function () use ($user, $payment, $data) {
            $p = $this->lock($payment);

            $this->assertTransactionOpen($p);

            abort_unless(
                $p->state->isEditable(),
                409,
                'This payment is locked. A confirmed payment can be disputed to reopen it; a closed payment is final.'
            );

            $changes = Arr::only($data, [
                'expected_amount',
                'payment_method',
                'reference',
            ]);

            if ($changes === []) {
                return $this->fresh($p);
            }

            $before = $this->snapshot($p);

            $p->update($changes);

            $p = $this->fresh($p);

            $this->audit->record(
                $user,
                'updated',
                'fiat_payment',
                $p->id,
                [
                    'before' => $before,
                    'after' => $this->snapshot($p),
                ],
                $p->crypto_transaction_id
            );

            return $p;
        });
    }

    public function submit(User $user, FiatPayment $payment): FiatPayment
    {
        return DB::transaction(function () use ($user, $payment) {
            $p = $this->lock($payment);

            $this->assertTransactionOpen($p);

            return $this->transition(
                $user,
                $p,
                PaymentState::AwaitingPayment
            );
        });
    }

    public function reconcile(
        User $user,
        FiatPayment $payment,
        array $data
    ): FiatPayment {
        return DB::transaction(function () use ($user, $payment, $data) {
            $p = $this->lock($payment);

            $this->assertTransactionOpen($p);

            abort_unless(
                in_array($p->state, self::RECONCILABLE, true),
                409,
                'This payment cannot be reconciled in its current state.'
            );

            $before = $this->snapshot($p);

            $p->forceFill(array_filter([
                'actual_amount' => $data['actual_amount'],
                'payment_method' => $data['payment_method'] ?? null,
                'reference' => $data['reference'] ?? null,
            ], fn ($value) => $value !== null))->save();

            if ($p->state === PaymentState::AwaitingUserVerification) {
                $p = $this->fresh($p);

                $this->audit->record(
                    $user,
                    'updated',
                    'fiat_payment',
                    $p->id,
                    [
                        'before' => $before,
                        'after' => $this->snapshot($p),
                    ],
                    $p->crypto_transaction_id
                );

                return $p;
            }

            return $this->transition(
                $user,
                $p,
                PaymentState::AwaitingUserVerification,
                [
                    'before' => $before,
                ]
            );
        });
    }

    public function confirm(
        User $user,
        FiatPayment $payment,
        ?string $note
    ): FiatPayment {
        return DB::transaction(function () use ($user, $payment, $note) {
            $p = $this->lock($payment);

            $this->assertTransactionOpen($p);

            $this->assertMove(
                $p->state,
                PaymentState::ConfirmedByUser
            );

            if ($p->actual_amount === null) {
                throw ValidationException::withMessages([
                    'actual_amount' => [
                        'Record the amount actually received or paid before confirming.',
                    ],
                ]);
            }

            $variance = Decimal::sub(
                $p->actual_amount,
                $p->expected_amount
            );

            if (Decimal::cmp($variance, '0') !== 0 && blank($note)) {
                throw ValidationException::withMessages([
                    'note' => [
                        'Explain the difference between the expected and reported amounts.',
                    ],
                ]);
            }

            return $this->transition(
                $user,
                $p,
                PaymentState::ConfirmedByUser,
                [
                    'note' => $note,
                    'variance' => Decimal::trim($variance),
                ],
                [
                    'confirmed_at' => now(),
                    'confirmation_note' => $note,
                    'disputed_at' => null,
                    'dispute_reason' => null,
                ]
            );
        });
    }

    public function dispute(
        User $user,
        FiatPayment $payment,
        string $reason
    ): FiatPayment {
        return DB::transaction(function () use ($user, $payment, $reason) {
            $p = $this->lock($payment);

            $this->assertTransactionOpen($p);

            return $this->transition(
                $user,
                $p,
                PaymentState::Disputed,
                [
                    'reason' => $reason,
                ],
                [
                    'disputed_at' => now(),
                    'dispute_reason' => $reason,
                    'confirmed_at' => null,
                    'confirmation_note' => null,
                ]
            );
        });
    }

    public function close(User $user, FiatPayment $payment): FiatPayment
    {
        return DB::transaction(function () use ($user, $payment) {
            $p = $this->lock($payment);

            $this->assertTransactionOpen($p);

            return $this->transition(
                $user,
                $p,
                PaymentState::Closed,
                [],
                [
                    'closed_at' => now(),
                ]
            );
        });
    }

    public function evidenceAdded(
        User $user,
        FiatPayment $payment
    ): void {
        $p = $this->lock($payment);

        $this->assertTransactionOpen($p);

        if ($p->state === PaymentState::AwaitingPayment) {
            $this->transition(
                $user,
                $p,
                PaymentState::PaymentEvidenceUploaded,
                [
                    'reason' => 'evidence_uploaded',
                ]
            );
        }
    }

    public function evidenceRemoved(
        User $user,
        FiatPayment $payment
    ): void {
        $p = $this->lock($payment);

        $this->assertTransactionOpen($p);

        if (
            $p->state === PaymentState::PaymentEvidenceUploaded
            && ! $p->evidence()->exists()
        ) {
            $this->transition(
                $user,
                $p,
                PaymentState::AwaitingPayment,
                [
                    'reason' => 'evidence_removed',
                ]
            );
        }
    }

    public function snapshot(FiatPayment $p): array
    {
        $p->loadMissing('currency');

        return [
            'state' => $p->state->value,
            'currency' => $p->currency->symbol,
            'expected_amount' => Decimal::trim($p->expected_amount),
            'actual_amount' => $p->actual_amount === null
                ? null
                : Decimal::trim($p->actual_amount),
            'payment_method' => $p->payment_method,
            'reference' => $p->reference,
        ];
    }

    private function transition(
        User $user,
        FiatPayment $locked,
        PaymentState $to,
        array $context = [],
        array $attributes = []
    ): FiatPayment {
        $from = $locked->state;

        $this->assertMove($from, $to);

        $locked->forceFill([
            ...$attributes,
            'state' => $to,
            'state_changed_at' => now(),
        ])->save();

        $locked = $this->fresh($locked);

        $this->audit->record(
            $user,
            'state_changed',
            'fiat_payment',
            $locked->id,
            [
                'from' => $from->value,
                'to' => $to->value,
                ...$context,
                'after' => $this->snapshot($locked),
            ],
            $locked->crypto_transaction_id
        );

        return $locked;
    }

    private function assertMove(
        PaymentState $from,
        PaymentState $to
    ): void {
        abort_unless(
            $from->canMoveTo($to),
            409,
            'A payment that is '.Str::lower($from->label())
                .' cannot move to '.Str::lower($to->label()).'.'
        );
    }

    /**
     * Check the persisted parent transaction status.
     */
    private function assertTransactionOpen(FiatPayment $p): void
    {
        $status = CryptoTransaction::query()
            ->whereKey($p->crypto_transaction_id)
            ->value('status');

        abort_if(
            $status === TransactionStatus::Archived->value,
            409,
            'Archived records cannot be changed.'
        );
    }

    private function transactionIsArchived(string $transactionId): bool
    {
        return CryptoTransaction::query()
            ->whereKey($transactionId)
            ->value('status') === TransactionStatus::Archived->value;
    }

    private function lock(FiatPayment $p): FiatPayment
    {
        // Lock the parent transaction first so payment changes and
        // transaction archiving use a consistent lock order.
        $payment = FiatPayment::query()
            ->whereKey($p->id)
            ->firstOrFail();

        CryptoTransaction::query()
            ->whereKey($payment->crypto_transaction_id)
            ->lockForUpdate()
            ->firstOrFail();

        return FiatPayment::query()
            ->with('currency')
            ->whereKey($p->id)
            ->lockForUpdate()
            ->firstOrFail();
    }

    private function fresh(FiatPayment $p): FiatPayment
    {
        return $p->fresh(['currency']);
    }
}
