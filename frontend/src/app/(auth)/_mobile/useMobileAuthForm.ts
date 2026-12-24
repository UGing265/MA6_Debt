"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { ZodType } from "zod";
import { parseErrorResponse } from "@/features/auth/utils/errorParser";

type Errors<T> = Partial<Record<keyof T, string>>;

interface Options<T extends Record<string, string>, D> {
  initial: T;
  schema: ZodType<D>;
  /** Throws on failure; same API call the desktop form makes. */
  onSubmit: (data: D) => Promise<void>;
}

/**
 * Controlled-string form for the mobile auth screens: same zod schema, same
 * `parseErrorResponse` mapping (general -> toast, fields -> inline) as the desktop forms.
 */
export function useMobileAuthForm<T extends Record<string, string>, D>({
  initial,
  schema,
  onSubmit,
}: Options<T, D>) {
  const [values, setValues] = useState<T>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Errors<T>>({});
  const [isLoading, setIsLoading] = useState(false);

  const { valid, schemaErrors } = useMemo(() => {
    const result = schema.safeParse(values);
    const schemaErrors: Errors<T> = {};
    if (!result.success) {
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof T;
        if (!(key in schemaErrors)) schemaErrors[key] = issue.message;
      }
    }
    return { valid: result.success, schemaErrors };
  }, [schema, values]);

  const bind = (name: keyof T & string) => ({
    value: values[name],
    onChange: (value: string) => {
      setValues((prev) => ({ ...prev, [name]: value }));
      setServerErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
    },
    onBlur: () => setTouched((prev) => ({ ...prev, [name]: true })),
    error: (touched[name] || submitted ? schemaErrors[name] : undefined) ?? serverErrors[name],
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const parsed = schema.safeParse(values);
    if (!parsed.success) return;

    setIsLoading(true);
    try {
      await onSubmit(parsed.data);
    } catch (error: unknown) {
      const parsedError = parseErrorResponse(error);
      if (parsedError.general) toast.error(parsedError.general);
      const next: Errors<T> = {};
      for (const [field, messages] of Object.entries(parsedError.fields)) {
        const name = field.toLowerCase();
        if (name in initial && messages.length > 0) next[name as keyof T] = messages[0];
      }
      setServerErrors(next);
    } finally {
      setIsLoading(false);
    }
  };

  return { bind, submit, isLoading, valid, values };
}
