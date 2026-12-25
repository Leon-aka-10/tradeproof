<?php

namespace App\Policies;

use App\Models\FiatPayment;
use App\Models\User;

class FiatPaymentPolicy extends OwnedByUserPolicy
{
    public function view(User $user, FiatPayment $payment): bool
    {
        return $this->owns($user, $payment);
    }

    public function update(User $user, FiatPayment $payment): bool
    {
        return $this->owns($user, $payment);
    }
}