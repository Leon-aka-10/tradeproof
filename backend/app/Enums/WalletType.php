<?php

namespace App\Enums;

enum WalletType: string
{
    case SelfCustody = 'self_custody';
    case ExchangeAccount = 'exchange_account';
    case Other = 'other';
}