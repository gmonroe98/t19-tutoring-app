import Link from "next/link";
import type { ReactNode } from "react";
import { mission } from "@mission";
import { APP_NAME } from "@/theme/brand";
import { cx } from "./cx";

export type Step = 1 | 2 | 3 | 4;

const STEPS = ["Know me", "Studying", "Practice", "Results"] as const;

/** The frame around every screen: the app bar, the 4-step tracker, the page's title and content, and the step footer. */
export function PageShell({
  title,
  intro,
  actions,
  step,
  learnerName,
  back,
  children,
}: {
  title?: ReactNode;
  intro?: ReactNode;
  /** Controls on the right of the app bar, before the learner's avatar. */
  actions?: ReactNode;
  /** Which of the four screens this is: lights up the tracker and footer. */
  step?: Step;
  /** The avatar shows this name's first letter. */
  learnerName?: string;
  /** A "← Back" link above the title. */
  back?: { href: string; label?: string };
  children: ReactNode;
}) {
  const initial = (learnerName || mission.learner.name).trim().charAt(0).toUpperCase() || "?";
  return (
    <>
      <header className="app-bar bg-brand text-brand-ink">
        <div className="mx-auto flex h-14 w-full max-w-xl items-center justify-between gap-3 px-4">
          <Link href="/" className="app-name flex items-center gap-2 font-display text-xl">
            <StarIcon className="size-5 text-star" />
            {APP_NAME}
          </Link>
          <div className="flex items-center gap-3">
            {actions}
            <span aria-hidden className="grid size-9 place-items-center rounded-full bg-accent text-sm font-bold text-accent-ink">
              {initial}
            </span>
          </div>
        </div>
      </header>
      {step && <StepTracker step={step} />}
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-6">
        {back && (
          <Link href={back.href} className="mb-3 inline-block text-sm font-bold text-accent">
            ← {back.label ?? "Back"}
          </Link>
        )}
        {(title || intro) && (
          <div className="mb-5">
            {title && <h1 className="font-display text-[1.375rem] leading-tight font-bold text-ink">{title}</h1>}
            {intro && <p className="mt-1.5 text-sm text-ink-muted">{intro}</p>}
          </div>
        )}
        {children}
      </main>
      {step && <StepFooter step={step} />}
    </>
  );
}

function StepTracker({ step }: { step: Step }) {
  return (
    <nav aria-label="Progress" className="border-b border-line bg-surface">
      <ol className="mx-auto flex w-full max-w-xl items-start px-4 py-3">
        {STEPS.map((label, i) => {
          const n = i + 1;
          const done = n <= step;
          return (
            <li key={label} className={cx("flex items-start", n < STEPS.length && "flex-1")} aria-current={n === step ? "step" : undefined}>
              <span className="flex w-16 flex-col items-center">
                <span className={cx("grid size-8 place-items-center rounded-full text-xs font-bold text-white", done ? "bg-accent" : "bg-line")}>{n}</span>
                <span className={cx("mt-1 text-[11px]", n === step ? "font-bold text-accent" : done ? "text-accent" : "text-ink-muted")}>{label}</span>
              </span>
              {n < STEPS.length && <span className={cx("mt-4 h-0.5 flex-1", n < step ? "bg-accent" : "bg-line")} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const FOOTER_ICONS: Record<Step, (p: { className?: string }) => ReactNode> = {
  1: UserIcon,
  2: BookIcon,
  3: GamepadIcon,
  4: ChartIcon,
};

function StepFooter({ step }: { step: Step }) {
  return (
    <footer className="border-t border-line bg-surface">
      <ul className="mx-auto flex w-full max-w-xl items-center justify-around px-4 py-3">
        {([1, 2, 3, 4] as Step[]).map((n) => {
          const Icon = FOOTER_ICONS[n];
          return (
            <li key={n} className={n === step ? "text-accent" : "text-ink-muted opacity-60"}>
              <Icon className="size-5" />
              <span className="sr-only">
                {STEPS[n - 1]}
                {n === step ? " (this screen)" : ""}
              </span>
            </li>
          );
        })}
        <li className="text-ink-muted opacity-60">
          <GearIcon className="size-5" />
          <span className="sr-only">Settings</span>
        </li>
      </ul>
    </footer>
  );
}

export function StarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" />
    </svg>
  );
}
function UserIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <circle cx="12" cy="7.5" r="4.5" />
      <path d="M3 21c0-4.4 4-7.5 9-7.5s9 3.1 9 7.5z" />
    </svg>
  );
}
function BookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M5 3h12a2 2 0 012 2v14H7a2 2 0 000 2h12v1H7a3 3 0 01-3-3V4a1 1 0 011-1z" />
    </svg>
  );
}
function GamepadIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M7 7h10a5 5 0 015 5v1a4 4 0 01-7.2 2.4L14 14h-4l-.8 1.4A4 4 0 012 13v-1a5 5 0 015-5zm0 2.5v1.5H5.5v1.5H7V14h1.5v-1.5H10V11H8.5V9.5zm9 .5a1 1 0 100 2 1 1 0 000-2zm-2 2a1 1 0 100 2 1 1 0 000-2z" />
    </svg>
  );
}
function ChartIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M4 20V10h3v10zm6.5 0V4h3v16zM17 20v-7h3v7z" />
    </svg>
  );
}
function GearIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M19.4 13a7.6 7.6 0 000-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 00-1.7-1L15 3h-4l-.4 2.9a7.4 7.4 0 00-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 000 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 001.7 1L11 21h4l.4-2.9a7.4 7.4 0 001.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z" transform="translate(-1 0)" />
    </svg>
  );
}
