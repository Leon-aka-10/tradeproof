<?php

namespace Tests\Unit;

use App\Enums\PaymentState;
use PHPUnit\Framework\TestCase;

class PaymentStateTest extends TestCase
{
    public function test_closed_is_terminal(): void
    {
        $this->assertSame([], PaymentState::Closed->next());
        $this->assertSame([], PaymentState::Closed->actions());
    }

    public function test_every_other_state_can_close(): void
    {
        foreach (PaymentState::cases() as $state) {
            if ($state !== PaymentState::Closed) {
                $this->assertTrue($state->canMoveTo(PaymentState::Closed), $state->value);
            }
        }
    }

    public function test_key_transitions(): void
    {
        $this->assertTrue(PaymentState::AwaitingPayment->canMoveTo(PaymentState::PaymentEvidenceUploaded));
        $this->assertTrue(PaymentState::PaymentEvidenceUploaded->canMoveTo(PaymentState::AwaitingPayment));
        $this->assertTrue(PaymentState::ConfirmedByUser->canMoveTo(PaymentState::Disputed));
        $this->assertTrue(PaymentState::Disputed->canMoveTo(PaymentState::AwaitingUserVerification));

        $this->assertFalse(PaymentState::Draft->canMoveTo(PaymentState::ConfirmedByUser));
        $this->assertFalse(PaymentState::ConfirmedByUser->canMoveTo(PaymentState::AwaitingPayment));
        $this->assertFalse(PaymentState::Closed->canMoveTo(PaymentState::AwaitingPayment));
        $this->assertFalse(PaymentState::AwaitingPayment->canMoveTo(PaymentState::AwaitingPayment));
    }

    public function test_locked_states(): void
    {
        $this->assertFalse(PaymentState::ConfirmedByUser->isEditable());
        $this->assertFalse(PaymentState::Closed->isEditable());
        $this->assertTrue(PaymentState::Disputed->isEditable());
        $this->assertTrue(PaymentState::AwaitingPayment->isEditable());
    }
}