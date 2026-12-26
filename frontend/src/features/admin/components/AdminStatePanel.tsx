"use client";

export function AdminLoadingState({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="rounded-2xl bg-white p-5">
      <span className="sr-only">{label}</span>
      <div className="space-y-3">
        {[0, 1, 2, 3].map((row) => (
          <div
            key={row}
            className="flex min-h-[52px] animate-pulse items-center gap-3 motion-reduce:animate-none"
          >
            <span className="size-11 flex-none rounded-full bg-paper-chip" />
            <span className="h-4 flex-1 rounded-full bg-paper-chip" />
            <span className="hidden h-4 w-24 rounded-full bg-paper-chip sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminEmptyState({ label }: { label: string }) {
  return (
    <div className="rounded-2xl bg-white p-8 text-center text-base font-semibold text-pencil-gray">
      {label}
    </div>
  );
}

export function AdminErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className="rounded-2xl bg-white p-8 text-center">
      <p className="text-base font-semibold text-support-red">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 min-h-11 cursor-pointer rounded-[14px] bg-note-yellow px-4 text-[15px] font-bold text-ink-black transition-colors hover:bg-amber-300"
      >
        {retryLabel}
      </button>
    </div>
  );
}
