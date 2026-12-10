import { Loader2, X } from 'lucide-react'
import { useEffect, useId, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'default' | 'destructive'
  isPending?: boolean
  error?: string | null
  reason?: {
    label: string
    placeholder?: string
    value: string
    onChange: (value: string) => void
    required?: boolean
    minLength?: number
    error?: string | null
  }
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  isPending = false,
  error = null,
  reason,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId()
  const reasonId = useId()

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPending) {
        onCancel()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, isPending, onCancel])

  if (!open) return null

  const trimmedReason = reason?.value.trim() ?? ''
  const reasonTooShort =
    Boolean(reason?.required) && trimmedReason.length < (reason?.minLength ?? 1)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[1px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) {
          onCancel()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-xl border border-border bg-card shadow-lg"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-3.5">
          <h2 id={titleId} className="text-sm font-semibold text-foreground">
            {title}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            aria-label="Close dialog"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3.5 px-5 py-4">
          {description && (
            <div className="text-[13px] leading-relaxed text-muted-foreground">
              {description}
            </div>
          )}

          {reason && (
            <div className="space-y-1.5">
              <label
                htmlFor={reasonId}
                className="block text-xs font-medium text-foreground"
              >
                {reason.label}
                {reason.required && <span className="ml-0.5 text-destructive">*</span>}
              </label>
              <textarea
                id={reasonId}
                rows={3}
                value={reason.value}
                onChange={(event) => reason.onChange(event.target.value)}
                placeholder={reason.placeholder}
                disabled={isPending}
                className={cn(
                  'w-full resize-none rounded-lg border border-input bg-card px-3 py-2 text-[13px] text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60',
                  reason.error && 'border-destructive focus:border-destructive focus:ring-destructive/15',
                )}
              />
              {reason.error ? (
                <p className="text-xs text-destructive">{reason.error}</p>
              ) : reason.minLength ? (
                <p className="text-[11px] text-muted-foreground">
                  Minimum {reason.minLength} characters required for audit log.
                </p>
              ) : null}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {error}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-border bg-slate-50/60 px-5 py-3 rounded-b-xl">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={isPending}
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isPending || reasonTooShort}
            onClick={onConfirm}
            className={cn(
              variant === 'destructive' &&
                'bg-destructive text-white hover:bg-destructive/90 focus-visible:ring-destructive/30',
            )}
          >
            {isPending && <Loader2 className="size-3.5 animate-spin" />}
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
