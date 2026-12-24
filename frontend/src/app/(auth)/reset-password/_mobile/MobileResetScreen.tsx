"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { resetPassword } from "@/features/auth/api/auth";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { AuthPrimaryButton, AuthPrimaryLink, MobileAuthFrame } from "../../_mobile/MobileAuthFrame";

const REDIRECT_DELAY_MS = 2500;

function StatusBody({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 pt-16 text-center">
      {icon}
      {children}
    </div>
  );
}

/** Reads `?token=`, so the page must render this inside <Suspense>. */
export function MobileResetScreen() {
  const { t } = useLanguage();
  const copy = t.auth.resetPassword;
  const router = useRouter();
  const token = useSearchParams().get("token") || "";
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (!isSuccess) return;
    const timer = setTimeout(() => router.push("/login"), REDIRECT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isSuccess, router]);

  const tooShort = newPassword.length > 0 && newPassword.length < 6;
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const valid = newPassword.length >= 6 && newPassword === confirmPassword;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setIsLoading(true);
    try {
      await resetPassword(token, newPassword);
      setIsSuccess(true);
    } catch (err: unknown) {
      const message = typeof err === "object" && err && "message" in err ? err.message : "";
      toast.error(typeof message === "string" && message ? message : copy.resetFailed);
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <MobileAuthFrame
        title={t.mobile.auth.newPasswordTitle}
        backHref="/login"
        foot={<AuthPrimaryLink href="/login" label={t.auth.forgotPassword.backToLogin} />}
      >
        <StatusBody icon={<AlertCircle className="size-12 text-amber-ink" aria-hidden />}>
          <p className="font-semibold">{copy.invalidToken}</p>
        </StatusBody>
      </MobileAuthFrame>
    );
  }

  if (isSuccess) {
    return (
      <MobileAuthFrame
        title={t.mobile.auth.newPasswordTitle}
        foot={<AuthPrimaryLink href="/login" label={copy.loginNow} />}
      >
        <StatusBody icon={<CheckCircle2 className="size-12 text-money-green" aria-hidden />}>
          <h2 className="text-xl font-bold">{copy.success}</h2>
          <p className="text-pencil-gray">{copy.redirecting}</p>
        </StatusBody>
      </MobileAuthFrame>
    );
  }

  return (
    <MobileAuthFrame
      title={t.mobile.auth.newPasswordTitle}
      backHref="/login"
      onSubmit={submit}
      foot={
        <AuthPrimaryButton
          label={copy.submit}
          loadingLabel={copy.submitting}
          loading={isLoading}
          disabled={!valid}
        />
      }
    >
      <MobileTextField
        label={copy.newPasswordLabel}
        placeholder={copy.newPasswordPlaceholder}
        type="password"
        toggleLabels={{ show: t.auth.login.showPassword, hide: t.auth.login.hidePassword }}
        value={newPassword}
        onChange={setNewPassword}
        error={tooShort ? copy.minPasswordLength : undefined}
        autoComplete="new-password"
        disabled={isLoading}
      />
      <MobileTextField
        label={copy.confirmPasswordLabel}
        placeholder={copy.confirmPasswordPlaceholder}
        type="password"
        toggleLabels={{ show: t.auth.login.showPassword, hide: t.auth.login.hidePassword }}
        value={confirmPassword}
        onChange={setConfirmPassword}
        error={mismatch ? copy.passwordMismatch : undefined}
        autoComplete="new-password"
        disabled={isLoading}
      />
    </MobileAuthFrame>
  );
}
