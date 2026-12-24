"use client";

import type { FormEvent, ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { MobileHeaderBar } from "@/components/mobile/MobileHeaderBar";

interface MobileAuthFrameProps {
  /** Sub-page header with back button; omit for the login screen (brand block instead). */
  title?: string;
  /** Where the header back button goes (only with `title`). */
  backHref?: string;
  /** Wraps the whole screen in a `<form>` so Enter and the foot button submit. */
  onSubmit?: (e: FormEvent) => void;
  /** Sticky foot: primary button and optional alt link. */
  foot: ReactNode;
  children: ReactNode;
}

/** Full-height auth screen: optional header, scroll body, sticky foot with safe areas. */
export function MobileAuthFrame({ title, backHref, onSubmit, foot, children }: MobileAuthFrameProps) {
  const router = useRouter();
  const { t } = useLanguage();
  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-dvh flex-col bg-paper-cream">
      {title ? (
        <MobileHeaderBar
          title={title}
          sub
          onBack={backHref ? () => router.push(backHref) : undefined}
          backLabel={t.mobile.common.back}
        />
      ) : (
        <div className="h-[env(safe-area-inset-top,0px)] flex-none" />
      )}
      <main className="flex-1 px-5 pt-3 pb-2">{children}</main>
      <div className="sticky bottom-0 flex-none bg-paper-cream px-4 pt-2 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
        {foot}
      </div>
    </form>
  );
}

const buttonClass =
  "flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-[18px] bg-note-yellow text-lg font-bold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-amber-ink [@media(max-height:780px)]:h-12";

interface AuthPrimaryButtonProps {
  label: string;
  loadingLabel?: string;
  loading?: boolean;
  disabled?: boolean;
}

/** Yellow submit button; shows a spinner and `loadingLabel` while `loading`. */
export function AuthPrimaryButton({ label, loadingLabel, loading, disabled }: AuthPrimaryButtonProps) {
  return (
    <button type="submit" disabled={disabled || loading} className={buttonClass}>
      {loading ? (
        <>
          <Loader2 className="size-5 animate-spin" aria-hidden />
          {loadingLabel ?? label}
        </>
      ) : (
        label
      )}
    </button>
  );
}

/** Yellow link styled as the primary button (for screens without a form). */
export function AuthPrimaryLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={buttonClass}>
      {label}
    </Link>
  );
}

/** "Already have an account? Log in" line under the primary button. */
export function AuthAltLink({ text, cta, href }: { text: string; cta: string; href: string }) {
  return (
    <p className="pt-2 text-center text-pencil-gray">
      {text}
      <Link href={href} className="inline-block py-2 font-bold text-amber-ink">
        {cta}
      </Link>
    </p>
  );
}
