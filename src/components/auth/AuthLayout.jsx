import { ACCOUNT_PLACE } from "@/lib/account";
import { safeReturnTo } from "@/lib/authReturnTo";
import SystemSurface from "@/components/sparetime/SystemSurface";

// The Sparetime system surface shared by the auth pages. Visual only: every flow, redirect and check lives in the pages.
export function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  const back = safeReturnTo();
  return (
    <SystemSurface
      below={
        <>
          {footer && <p className="mt-6 text-center text-[15px] text-[var(--st-ink-soft)]">{footer}</p>}
          <p className="mt-4 text-center text-[15px]">
            <a href={back === ACCOUNT_PLACE ? back : "/desktop"} className="text-[var(--st-ink-soft)] underline hover:text-[var(--st-ink)]">
              Cancel and return to Sparetime
            </a>
          </p>
        </>
      }
    >
      <div className="mb-6 flex items-start gap-3">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--st-radius)] border border-[var(--st-line)] bg-[var(--st-paper-deep)]">
          <Icon className="h-5 w-5 text-[var(--st-ink)]" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h1 className="st-title text-2xl leading-tight">{title}</h1>
          {subtitle && <p className="mt-1 text-[15px] text-[var(--st-ink-soft)]">{subtitle}</p>}
        </div>
      </div>
      {children}
    </SystemSurface>
  );
}