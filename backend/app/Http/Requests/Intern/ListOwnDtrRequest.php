<?php

declare(strict_types=1);

namespace App\Http\Requests\Intern;

use Carbon\CarbonImmutable;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class ListOwnDtrRequest extends FormRequest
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
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => array_values(array_filter([
                'nullable',
                'date_format:Y-m-d',
                $this->filled('from') ? 'after_or_equal:from' : null,
            ])),
        ];
    }

    /**
     * Guard against excessively wide date-range queries (max 366 inclusive days).
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $from = $this->input('from');
                $to = $this->input('to');

                if (! is_string($from) || ! is_string($to)) {
                    return;
                }

                $fromDate = CarbonImmutable::parse($from, 'Asia/Manila')->startOfDay();
                $toDate = CarbonImmutable::parse($to, 'Asia/Manila')->startOfDay();

                if ($fromDate->diffInDays($toDate) + 1 > 366) {
                    $validator->errors()->add('to', 'The date range may not exceed 366 days.');
                }
            },
        ];
    }
}
