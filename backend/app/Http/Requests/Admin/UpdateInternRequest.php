<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class UpdateInternRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isAdmin() ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var User|null $intern */
        $intern = $this->route('intern');
        $effectiveStartDate = $this->input('start_date')
            ?? $intern?->internProfile?->start_date?->toDateString();

        $expectedEndDateRules = ['sometimes', 'nullable', 'date'];
        if (is_string($effectiveStartDate) && $effectiveStartDate !== '') {
            $expectedEndDateRules[] = 'after_or_equal:'.$effectiveStartDate;
        }

        return [
            'last_name' => ['sometimes', 'required', 'string', 'max:100'],
            'first_name' => ['sometimes', 'required', 'string', 'max:100'],
            'middle_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'school' => ['sometimes', 'required', 'string', 'max:255'],
            'course' => ['sometimes', 'required', 'string', 'max:255'],
            'contact_number' => ['sometimes', 'nullable', 'string', 'max:30'],
            'required_hours' => ['sometimes', 'required', 'integer', 'min:1', 'max:5000'],
            'start_date' => ['sometimes', 'required', 'date'],
            'expected_end_date' => $expectedEndDateRules,
            'reason' => ['nullable', 'string', 'max:500'],
        ];
    }
}
