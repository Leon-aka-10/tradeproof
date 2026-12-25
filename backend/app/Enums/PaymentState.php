<?php

namespace App\Enums;

enum PaymentState: string
{
    case Draft = 'draft';
    case AwaitingPayment = 'awaiting_payment';
    case PaymentEvidenceUploaded = 'payment_evidence_uploaded';
    case AwaitingUserVerification = 'awaiting_user_verification';
    case ConfirmedByUser = 'confirmed_by_user';
    case Disputed = 'disputed';
    case Closed = 'closed';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'Draft',
            self::AwaitingPayment => 'Awaiting payment',
            self::PaymentEvidenceUploaded => 'Payment evidence uploaded',
            self::AwaitingUserVerification => 'Awaiting your verification',
            self::ConfirmedByUser => 'Confirmed by you',
            self::Disputed => 'Disputed',
            self::Closed => 'Closed',
        };
    }

    /** @return list<self> */
    public function next(): array
    {
        return match ($this) {
            self::Draft => [self::AwaitingPayment, self::Closed],
            self::AwaitingPayment => [
                self::PaymentEvidenceUploaded, self::AwaitingUserVerification,
                self::ConfirmedByUser, self::Disputed, self::Closed,
            ],
            self::PaymentEvidenceUploaded => [
                self::AwaitingPayment, self::AwaitingUserVerification,
                self::ConfirmedByUser, self::Disputed, self::Closed,
            ],
            self::AwaitingUserVerification => [self::ConfirmedByUser, self::Disputed, self::Closed],
            self::ConfirmedByUser => [self::Disputed, self::Closed],
            self::Disputed => [self::AwaitingUserVerification, self::ConfirmedByUser, self::Closed],
            self::Closed => [],
        };
    }

    public function canMoveTo(self $to): bool
    {
        return in_array($to, $this->next(), true);
    }

    /** Confirmed and closed payments are locked. */
    public function isEditable(): bool
    {
        return ! in_array($this, [self::ConfirmedByUser, self::Closed], true);
    }

    /** User-facing actions available in this state. */
    public function actions(): array
    {
        return match ($this) {
            self::Draft => ['submit', 'close'],
            self::AwaitingPayment, self::PaymentEvidenceUploaded, self::AwaitingUserVerification
                => ['reconcile', 'confirm', 'dispute', 'close'],
            self::ConfirmedByUser => ['dispute', 'close'],
            self::Disputed => ['reconcile', 'confirm', 'close'],
            self::Closed => [],
        };
    }
}