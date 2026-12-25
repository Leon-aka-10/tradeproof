<?php

return [
    'evidence' => [
        // Swapped for a private S3 bucket in the AWS phase.
        'disk' => env('EVIDENCE_DISK', 'evidence'),
        'max_kb' => 10240,
        'mimes' => ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
        'max_files_per_transaction' => 20,
    ],
];