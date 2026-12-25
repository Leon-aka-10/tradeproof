<?php

namespace App\Services;

use App\Models\AuditEvent;
use App\Models\User;

final class AuditLogger
{
    public function record(
        User $user,
        string $action,
        string $subjectType,
        string $subjectId,
        ?array $changes = null,
        ?string $contextId = null,
    ): AuditEvent {
        return AuditEvent::create([
            'user_id' => $user->id,
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'changes' => $changes,
            'context_id' => $contextId ?? (
                $subjectType === 'crypto_transaction'
                    ? $subjectId
                    : null
            ),
        ]);
    }
}