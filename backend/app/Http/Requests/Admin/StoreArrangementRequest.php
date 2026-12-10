<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\AttendanceArrangement;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreArrangementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'intern_profile_id' => ['required_without:school', 'nullable', 'integer', 'exists:intern_profiles,id'],
            'school' => ['required_without:intern_profile_id', 'nullable', 'string', 'max:255'],
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            'arrangement' => ['required', Rule::enum(AttendanceArrangement::class)],
            'reason' => ['nullable', 'string', 'max:500'],
        ];
    }

    /**
     * Guard against unbounded date ranges when applying arrangements in bulk.
     *
     * @return array<int, callable(Validator): void>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $start = CarbonImmutable::parse((string) $this->input('start_date'), 'Asia/Manila');
                $end = CarbonImmutable::parse(
                    (string) ($this->input('end_date') ?? $this->input('start_date')),
                    'Asia/Manila',
                );

                if ($start->diffInDays($end) > 60) {
                    $validator->errors()->add('end_date', 'Date range cannot exceed 60 days per request.');
                }
            },
        ];
    }
}
