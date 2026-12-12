<?php

declare(strict_types=1);

namespace App\Enums;

enum ScanResultState: string
{
    case Success = 'success';
    case InvalidQr = 'invalid_qr';
    case NotApproved = 'not_approved';
    case Duplicate = 'duplicate';
    case InvalidTime = 'invalid_time';
    case Completed = 'completed';

    /**
     * Authoritative kiosk status message for each scan outcome.
     */
    public function message(): string
    {
        return match ($this) {
            self::Success => 'Attendance Successfully Recorded',
            self::InvalidQr => 'QR Code Not Recognized',
            self::NotApproved => 'Account Not Approved',
            self::Duplicate => 'Attendance Already Recorded',
            self::InvalidTime => 'No Attendance Session Available',
            self::Completed => "Today's Attendance Completed",
        };
    }
}
