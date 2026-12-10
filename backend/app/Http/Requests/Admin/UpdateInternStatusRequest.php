<?php

declare(strict_types=1);

namespace App\Http\Requests\Admin;

use App\Enums\AccountStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateInternStatusRequest extends FormRequest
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
        return [
            'account_status' => ['required', 'string', Rule::in([
                AccountStatus::Active->value,
                AccountStatus::Disabled->value,
            ])],
            'reason' => [
                'required_if:account_status,'.AccountStatus::Disabled->value,
                'nullable',
                'string',
                'min:5',
                'max:500',
            ],
        ];
    }
}
