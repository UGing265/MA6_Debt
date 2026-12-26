const LOCKED_MESSAGE = "This account has been locked.";
const INVALID_CREDENTIALS_MESSAGE = "Invalid username or password";

/** Trimmed server texts of the 401 "Unauthorized" entry. */
function unauthorizedMessages(error: unknown): string[] {
  if (!error || typeof error !== "object") return [];
  const errors = (error as { errors?: unknown }).errors;
  if (!errors || typeof errors !== "object") return [];

  const unauthorized = Object.entries(errors as Record<string, unknown>).find(
    ([key]) => key.toLowerCase() === "unauthorized",
  )?.[1];
  return (Array.isArray(unauthorized) ? unauthorized : [unauthorized])
    .filter((message): message is string => typeof message === "string")
    .map((message) => message.trim());
}

export const isLockedAccountError = (error: unknown) => unauthorizedMessages(error).includes(LOCKED_MESSAGE);

export const isInvalidCredentialsError = (error: unknown) =>
  unauthorizedMessages(error).includes(INVALID_CREDENTIALS_MESSAGE);
