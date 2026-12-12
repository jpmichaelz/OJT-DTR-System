import type { ReactNode } from "react";
import dswdLogo from "@/assets/dswd-ojt-dtr-horizontal-logo.svg";

type LoadingAnimationProps = {
  label?: string;
  fullScreen?: boolean;
  overlay?: boolean;
  icon?: ReactNode;
  size?: "md" | "lg";
  className?: string;
};

const WAVE_BARS = [
  {
    id: "red",
    color: "var(--dswd-red)",
    delay: "-480ms",
    extraClass: "",
  },
  {
    id: "yellow",
    color: "var(--dswd-yellow)",
    delay: "-320ms",
    extraClass: "",
  },
  {
    id: "blue",
    color: "var(--dswd-primary)",
    delay: "-160ms",
    extraClass: "",
  },
  {
    id: "white",
    color: "var(--dswd-surface)",
    delay: "0ms",
    extraClass: "ring-1 ring-slate-300/90 shadow-xs",
  },
] as const;

/* Reusable 4-bar DSWD wave animation without logo or full-page wrapper */
export function LoadingWave({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex h-12 items-center justify-center gap-2 ${className}`}
    >
      {WAVE_BARS.map((bar) => (
        <span
          key={bar.id}
          data-wave-bar={bar.id}
          className={`animate-wave-bar h-11 w-2.5 rounded-full will-change-transform ${bar.extraClass}`}
          style={{
            backgroundColor: bar.color,
            animationDelay: bar.delay,
          }}
        />
      ))}
    </div>
  );
}

export function LoadingAnimation({
  label = "Loading...",
  fullScreen = true,
  overlay = false,
  icon,
  size = "md",
  className = "",
}: LoadingAnimationProps) {
  if (!fullScreen && !overlay) {
    const ringSize = size === "lg" ? "size-14" : "size-11";
    const innerSize = size === "lg" ? "size-10" : "size-7";

    return (
      <div
        className={`inline-flex flex-col items-center justify-center gap-2.5 ${className}`}
      >
        <span
          aria-hidden="true"
          className={`relative flex shrink-0 items-center justify-center ${ringSize}`}
        >
          <span className="absolute inset-0 rounded-full border-2 border-primary/15" />
          <span className="animate-pending-ring absolute inset-0 rounded-full border-2 border-transparent border-t-primary border-r-primary/45" />
          {icon ? (
            <span
              className={`relative flex items-center justify-center rounded-full bg-primary/10 text-primary ${innerSize}`}
            >
              {icon}
            </span>
          ) : (
            <span className="size-2 rounded-full bg-primary" />
          )}
        </span>
        {label && !icon && (
          <span className="text-xs font-medium tracking-wide text-slate-600">
            {label}
          </span>
        )}
      </div>
    );
  }

  const containerClass = overlay
    ? `fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background ${className}`
    : `flex min-h-dvh flex-col items-center justify-center gap-4 bg-background ${className}`;

  const Wrapper = overlay ? "div" : "main";

  return (
    <Wrapper role="status" aria-live="polite" className={containerClass}>
      <img
        src={dswdLogo}
        alt="Department of Social Welfare and Development"
        className="h-14 w-auto object-contain sm:h-16"
      />
      <LoadingWave />
      {label && (
        <p className="text-sm font-medium tracking-wide text-slate-600">
          {label}
        </p>
      )}
    </Wrapper>
  );
}
