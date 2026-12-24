"use client";

import { useState, type FormEvent } from "react";
import { MailCheck } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { forgotPassword } from "@/features/auth/api/auth";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { AuthPrimaryButton, MobileAuthFrame } from "../../_mobile/MobileAuthFrame";

export function MobileForgotScreen() {
  const { t } = useLanguage();
  const copy = t.auth.forgotPassword;
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!emailOrUsername.trim()) return;
    setIsLoading(true);
    setError("");
    try {
      await forgotPassword(emailOrUsername.trim());
      setIsSent(true);
    } catch (err: unknown) {
      const message = typeof err === "object" && err && "message" in err ? err.message : "";
      setError(typeof message === "string" && message ? message : copy.errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <MobileAuthFrame
      title={copy.title}
      backHref="/login"
      onSubmit={submit}
      foot={
        <AuthPrimaryButton
          label={isSent ? t.mobile.auth.resend : copy.submit}
          loadingLabel={copy.submitting}
          loading={isLoading}
          disabled={!emailOrUsername.trim()}
        />
      }
    >
      <p className="mb-4 leading-normal text-pencil-gray">{copy.description}</p>
      <MobileTextField
        label={copy.inputLabel}
        placeholder={copy.inputPlaceholder}
        value={emailOrUsername}
        onChange={(value) => {
          setEmailOrUsername(value);
          setError("");
        }}
        error={error}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        disabled={isLoading}
      />
      {isSent && (
        <div role="status" className="flex gap-3 rounded-2xl bg-mint-soft px-4 py-3.5 text-money-green">
          <MailCheck className="size-5 flex-none" aria-hidden />
          <span>
            <b className="block">{t.mobile.auth.sentTitle}</b>
            <small className="mt-0.5 block text-pencil-gray">{t.mobile.auth.sentSub}</small>
          </span>
        </div>
      )}
    </MobileAuthFrame>
  );
}
