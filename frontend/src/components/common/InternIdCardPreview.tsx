import dswdLogo from '@/assets/dswd-ojt-dtr-horizontal-logo.svg'
import { QrCodeDisplay } from '@/components/common/QrCodeDisplay'
import { cn } from '@/lib/utils'
import type { IdCardData } from '@/types/qr'

interface InternIdCardPreviewProps {
  card: IdCardData
  printable?: boolean
  className?: string
}

/* Printable DSWD OJT Intern ID card preview with branding, identity details, and QR code */
export function InternIdCardPreview({
  card,
  printable = false,
  className,
}: InternIdCardPreviewProps) {
  const activeToken = card.qr_code?.is_active ? card.qr_code.token : null

  return (
    <article
      id={printable ? 'printable-id-card' : undefined}
      aria-label={`DSWD OJT ID Card for ${card.full_name}`}
      className={cn(
        'w-full max-w-[340px] overflow-hidden rounded-2xl border border-border bg-white shadow-surface',
        className,
      )}
    >
      {/* DSWD agency header band */}
      <div className="bg-[var(--dswd-navy)] px-5 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 shrink-0 items-center justify-center rounded-lg bg-white px-2 py-1.5">
            <img
              src={dswdLogo}
              alt="DSWD Logo"
              className="h-full w-auto object-contain"
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold tracking-tight text-white">
              DSWD OJT Intern ID
            </p>
            <p className="truncate text-[11px] text-blue-100/85">
              Department of Social Welfare and Development
            </p>
          </div>
        </div>
      </div>

      {/* Accent stripe */}
      <div className="flex h-1 w-full">
        <div className="flex-1 bg-[var(--dswd-primary)]" />
        <div className="w-16 bg-[var(--dswd-crimson)]" />
      </div>

      {/* Intern identity and QR payload */}
      <div className="flex flex-col items-center px-6 py-5 text-center">
        <QrCodeDisplay
          value={activeToken}
          size={168}
          label={`Attendance QR code for ${card.full_name}`}
          emptyMessage="QR code revoked or not issued"
        />

        <div className="mt-4 w-full space-y-1.5">
          {card.intern_code && (
            <p className="inline-block rounded-md border border-border bg-slate-50 px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums text-foreground">
              {card.intern_code}
            </p>
          )}
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            {card.full_name}
          </h2>
          <p className="text-xs font-medium text-muted-foreground">
            {card.school}
          </p>
          <p className="text-[11px] text-muted-foreground/85">{card.course}</p>
        </div>
      </div>

      {/* Card footer */}
      <div className="border-t border-border bg-slate-50/80 px-5 py-2.5 text-center">
        <p className="text-[11px] font-medium text-muted-foreground">
          Present at the DSWD DTR Scanner Kiosk
        </p>
      </div>
    </article>
  )
}
