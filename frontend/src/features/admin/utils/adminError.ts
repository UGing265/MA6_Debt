export function adminErrorMessage(error: unknown, fallback: string): string {
  const asMessage = (value: unknown): string | null => {
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value) && typeof value[0] === "string" && value[0].trim()) return value[0];
    return null;
  };

  if (typeof error === "string") return asMessage(error) ?? fallback;
  if (!error || typeof error !== "object") return fallback;

  const candidate = error as {
    general?: unknown;
    message?: unknown;
    title?: unknown;
    errors?: Record<string, unknown>;
  };

  const direct =
    asMessage(candidate.general) ?? asMessage(candidate.message) ?? asMessage(candidate.title);
  if (direct) return direct;

  const firstError = candidate.errors ? Object.values(candidate.errors)[0] : undefined;
  return asMessage(firstError) ?? fallback;
}
