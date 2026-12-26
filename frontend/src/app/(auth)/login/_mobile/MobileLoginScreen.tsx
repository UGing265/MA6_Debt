"use client";

import { useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLanguage } from "@/context/LanguageContext";
import { login } from "@/features/auth/api/auth";
import { isInvalidCredentialsError, isLockedAccountError } from "@/features/admin/utils/lockedAccount";
import { createLoginSchema } from "@/features/auth/types/auth";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { AuthAltLink, AuthPrimaryButton, MobileAuthFrame } from "../../_mobile/MobileAuthFrame";
import { useMobileAuthForm } from "../../_mobile/useMobileAuthForm";

export function MobileLoginScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const schema = useMemo(() => createLoginSchema(t), [t]);
  const { bind, submit, isLoading } = useMobileAuthForm({
    initial: { username: "", password: "" },
    schema,
    onSubmit: async (data) => {
      try {
        const result = await login(data);
        toast.success(t.toast.loginSuccess);
        router.push(result.isAdmin ? "/admin" : "/dashboard");
      } catch (error: unknown) {
        if (isLockedAccountError(error)) {
          toast.error(t.admin.loginLocked);
          return;
        }
        if (isInvalidCredentialsError(error)) {
          toast.error(t.auth.login.invalidCredentials);
          return;
        }
        throw error;
      }
    },
  });
  const copy = t.auth.login;

  return (
    <MobileAuthFrame
      onSubmit={submit}
      foot={
        <>
          <AuthPrimaryButton label={copy.submit} loadingLabel={copy.submitting} loading={isLoading} />
          <AuthAltLink text={copy.noAccount} cta={copy.cta} href="/register" />
        </>
      }
    >
      <div className="pt-12 pb-6 text-center">
        <Image src="/MA6.png" alt="" width={96} height={96} priority className="mx-auto size-24 object-contain" />
        <h1 className="mt-4 text-[28px] font-bold">{t.mobile.auth.greeting}</h1>
        <p className="mt-1.5 leading-normal text-pencil-gray">{t.mobile.auth.loginLead}</p>
      </div>
      <MobileTextField
        {...bind("username")}
        label={copy.usernameLabel}
        placeholder={copy.usernamePlaceholder}
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        disabled={isLoading}
      />
      <MobileTextField
        {...bind("password")}
        label={copy.passwordLabel}
        placeholder={copy.passwordPlaceholder}
        type="password"
        toggleLabels={{ show: copy.showPassword, hide: copy.hidePassword }}
        autoComplete="current-password"
        disabled={isLoading}
      />
      <Link
        href="/forgot-password"
        className="ml-auto flex min-h-11 w-fit items-center font-bold text-amber-ink"
      >
        {t.auth.forgotPassword.title}
      </Link>
    </MobileAuthFrame>
  );
}
