<?php

namespace App\Enums;

enum TransactionStatus: string
{
    case Recorded = 'recorded';
    case Archived = 'archived';
}