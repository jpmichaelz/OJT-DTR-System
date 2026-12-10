<?php

declare(strict_types=1);

namespace App\Enums;

enum AttendanceArrangement: string
{
    case FullDay = 'full_day';
    case MorningOnly = 'morning_only';
    case AfternoonOnly = 'afternoon_only';
}
