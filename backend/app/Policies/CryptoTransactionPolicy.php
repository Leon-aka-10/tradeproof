<?php

namespace App\Policies;

use App\Models\CryptoTransaction;
use App\Models\User;

class CryptoTransactionPolicy extends OwnedByUserPolicy
{
    public function view(User $user, CryptoTransaction $tx): bool
    {
        return $this->owns($user, $tx);
    }

    public function update(User $user, CryptoTransaction $tx): bool
    {
        return $this->owns($user, $tx);
    }

    public function delete(User $user, CryptoTransaction $tx): bool
    {
        return $this->owns($user, $tx);
    }
}