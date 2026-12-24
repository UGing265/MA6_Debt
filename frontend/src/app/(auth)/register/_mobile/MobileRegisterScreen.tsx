"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";
import { register } from "@/features/auth/api/auth";
import { createRegisterSchema } from "@/features/auth/types/auth";
import { MobileTextField } from "@/components/mobile/MobileTextField";
import { AuthAltLink, AuthPrimaryButton, MobileAuthFrame } from "../../_mobile/MobileAuthFrame";
import { useMobileAuthForm } from "../../_mobile/useMobileAuthForm";

export function MobileRegisterScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const schema = useMemo(() => createRegisterSchema(t), [t]);
  const { bind, submit, isLoading, valid, values } = useMobileAuthForm({
    initial: { name: "", username: "", email: "", password: "" },
    schema,
    onSubmit: async (data) => {
      await register(data);
      toast.success(t.toast.registerSuccess);
      router.push("/login");
    },
  });
  const copy = t.auth.register;
  const password = values.password;
  // Same rules as the desktop RegisterForm requirements list.
  const rules = [
    { label: copy.requirements.length, met: password.length >= 6 },
    { label: copy.requirements.lowercase, met: /[a-z]/.test(password) },
    { label: copy.requirements.uppercase, met: /[A-Z]/.test(password) },
    { label: copy.requirements.number, met: /\d/.test(password) },
  ];

  return (
    <MobileAuthFrame
      title={t.mobile.auth.createAccount}
      backHref="/login"
      onSubmit={submit}
      foot={
        <>
          <AuthPrimaryButton
            label={t.mobile.auth.createAccount}
            loadingLabel={copy.submitting}
            loading={isLoading}
            disabled={!valid}
          />
          <AuthAltLink text={copy.haveAccount} cta={copy.cta} href="/login" />
        </>
      }
    >
      <MobileTextField
        {...bind("name")}
        label={copy.nameLabel}
        placeholder={copy.namePlaceholder}
        autoComplete="name"
        disabled={isLoading}
      />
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
        {...bind("email")}
        label={copy.emailLabel}
        placeholder={copy.emailPlaceholder}
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        disabled={isLoading}
      />
      <MobileTextField
        {...bind("password")}
        label={copy.passwordLabel}
        placeholder={copy.passwordPlaceholder}
        type="password"
        toggleLabels={{ show: copy.showPassword, hide: copy.hidePassword }}
        autoComplete="new-password"
        disabled={isLoading}
      />
      <ul className="flex flex-wrap gap-2" aria-live="polite">
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={cn(
              "flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold",
              rule.met ? "bg-mint-soft text-money-green" : "bg-paper-chip text-pencil-gray"
            )}
          >
            {rule.met && <Check className="size-4" aria-hidden />}
            {rule.label}
          </li>
        ))}
      </ul>
    </MobileAuthFrame>
  );
}
