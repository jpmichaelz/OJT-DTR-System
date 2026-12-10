<?php

declare(strict_types=1);

namespace App\Models;

use App\Enums\AttendanceArrangement as AttendanceArrangementEnum;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'intern_profile_id',
    'work_date',
    'arrangement',
    'reason',
    'set_by',
])]
class AttendanceArrangement extends Model
{
    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'work_date' => 'date',
            'arrangement' => AttendanceArrangementEnum::class,
        ];
    }

    /**
     * @return BelongsTo<InternProfile, $this>
     */
    public function internProfile(): BelongsTo
    {
        return $this->belongsTo(InternProfile::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function setter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'set_by');
    }
}
