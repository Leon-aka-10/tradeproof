<?php

namespace App\Enums;

enum TransactionType: string
{
    case Purchase = 'purchase';
    case Sale = 'sale';
    case Deposit = 'deposit';
    case Withdrawal = 'withdrawal';
    case InternalTransfer = 'internal_transfer';
    case Swap = 'swap';
    case P2pPurchase = 'p2p_purchase';
    case P2pSale = 'p2p_sale';
    case Other = 'other';
}