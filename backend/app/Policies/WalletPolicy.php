<?php

namespace App\Policies;

use App\Models\User;
use App\Models\Wallet;

class WalletPolicy extends OwnedByUserPolicy
{
    public function view(User $user, Wallet $wallet): bool
    {
        return $this->owns($user, $wallet);
    }

    public function update(User $user, Wallet $wallet): bool
    {
        return $this->owns($user, $wallet);
    }

    public function delete(User $user, Wallet $wallet): bool
    {
        return $this->owns($user, $wallet);
    }
}