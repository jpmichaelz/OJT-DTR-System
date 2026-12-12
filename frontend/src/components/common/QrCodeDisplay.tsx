import { QrCode } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { cn } from '@/lib/utils'

interface QrCodeDisplayProps {
  value: string | null | undefined
  size?: number
  label?: string
  emptyMessage?: string
  className?: string
}

/* Renders an opaque QR payload as a crisp vector SVG with quiet zone and revoked/missing fallback */
export function QrCodeDisplay({
  value,
  size = 176,
  label = 'Intern attendance QR code',
  emptyMessage = 'No active QR code',
  className,
}: QrCodeDisplayProps) {
  if (!value) {
    return (
      <div
        role="img"
        aria-label={emptyMessage}
        style={{ width: size, height: size }}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/40 p-4 text-center text-xs text-muted-foreground',
          className,
        )}
      >
        <QrCode className="size-7 text-muted-foreground/60" />
        <span>{emptyMessage}</span>
      </div>
    )
  }

  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        'inline-flex items-center justify-center rounded-lg border border-border bg-white p-2.5 shadow-xs',
        className,
      )}
    >
      <QRCodeSVG
        value={value}
        size={size}
        level="M"
        marginSize={1}
        bgColor="#FFFFFF"
        fgColor="#0F172A"
      />
    </div>
  )
}
