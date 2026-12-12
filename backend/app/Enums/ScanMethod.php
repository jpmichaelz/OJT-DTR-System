<?php

declare(strict_types=1);

namespace App\Enums;

enum ScanMethod: string
{
    case Qr = 'qr';
    case Manual = 'manual';
    case Correction = 'correction';
}
