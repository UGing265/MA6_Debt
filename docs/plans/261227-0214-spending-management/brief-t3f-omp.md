# T3f: one toast style that feels like a phone app

Same rules as `brief-t3-omp.md`. Run GitNexus impact before editing. No commit, no browser needed, do not touch port 3000. No new package.
Owned files: `frontend/src/components/ui/sonner.tsx`, the `<Toaster>` lines in `(auth)/layout.tsx`, `(dashboard)/layout.tsx`, `AdminShell.tsx`, toast rules in `globals.css` if really needed, and the toast lines in `docs/systemmd/frontend/*.md` and `CHANGELOG.md`.

Problem: the owner finds the toasts ugly. The dashboard and admin mount the raw `sonner` Toaster with its default grey rectangle, so nothing matches the app.

1. All three layouts use the shared `Toaster` from `@/components/ui/sonner`, with no props. Still exactly one per layout.
2. Phone (`useIsMobile`): `position="top-center"`, below the notch (`mobileOffset` top = 12px + `env(safe-area-inset-top)`). It drops in from the top like a native notification and can be swiped up. It no longer needs the bottom nav offset.
   Shape: a white pill as wide as its content, centered, max width = screen minus 32px, full radius, min height 48px, soft shadow, no visible border. Long error text wraps to 2 or 3 lines with a 24px radius that still looks right, never cut off. Sonner makes phone toasts full width by default: override that, and keep them centered while they animate, stack and are swiped.
3. Desktop: `position="top-right"`, below the top bar, same look, at most 380px wide.
4. Content: a 28px round icon badge on the left, then the text at 15px semibold in ink black, inherited font. Success: `mint-soft` badge with `money-green` icon. Error: light red badge with the app's red. Info, warning and plain `toast.message`: `note-yellow-soft` badge with `amber-ink`. Use existing tokens. No dark or black surface: force `theme="light"`, drop `next-themes` from this file.
5. Keep sonner's own motion, and make sure `prefers-reduced-motion` still works. Success and info 2.5 s, errors 5 s (sonner has no per type default: use the simplest clean way without editing every call site; if there is none, use 3.5 s for all). `visibleToasts={2}`.
6. Follow sonner's advice: use `toastOptions.classNames` with `!important` for a few parts, or `unstyled` if that is cleaner. Do not change any `toast.*` call site or text.
7. Update the docs lines that say the toast sits above the bottom nav, and any line about where the Toaster comes from.

Run `npx --no-install tsc --noEmit` and eslint on the changed files. End with the Status line.
