<?php

declare(strict_types=1);

namespace App\Enums;

enum HolidayType: string
{
    case Regular = 'regular';
    case SpecialNonWorking = 'special_non_working';
    case SpecialWorking = 'special_working';
    case Local = 'local';
    case OfficeSuspension = 'office_suspension';

    /**
     * Human-readable holiday type label.
     */
    public function label(): string
    {
        return match ($this) {
            self::Regular => 'Regular Holiday',
            self::SpecialNonWorking => 'Special Non-Working Holiday',
            self::SpecialWorking => 'Special Working Holiday',
            self::Local => 'Local Holiday',
            self::OfficeSuspension => 'Office Suspension',
        };
    }

    /**
     * Whether attendance is expected by default on this holiday type.
     */
    public function defaultAttendanceRequired(): bool
    {
        return $this === self::SpecialWorking;
    }

    /**
     * Whether rendered hours count toward OJT completion by default on this holiday type.
     */
    public function defaultCountsTowardHours(): bool
    {
        return $this === self::SpecialWorking;
    }
}
