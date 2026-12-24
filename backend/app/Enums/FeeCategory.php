<?php

namespace App\Enums;

enum FeeCategory: string
{
    case Network = 'network';
    case Exchange = 'exchange';
    case Platform = 'platform';
    case Other = 'other';
}