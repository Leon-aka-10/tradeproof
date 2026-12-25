<?php

namespace App\Policies;

use App\Models\EvidenceFile;
use App\Models\User;

class EvidenceFilePolicy extends OwnedByUserPolicy
{
    public function view(User $user, EvidenceFile $evidence): bool
    {
        return $this->owns($user, $evidence);
    }

    public function delete(User $user, EvidenceFile $evidence): bool
    {
        return $this->owns($user, $evidence);
    }
}