<?php

declare(strict_types=1);

namespace App\Enums;

enum OjtStatus: string
{
    case Ongoing = 'ongoing';
    case Completed = 'completed';
}
