# T3g: center the phone toast

Only file: `frontend/src/components/ui/sonner.tsx`. No commit, do not touch port 3000.

Measured in a browser at 390px: the toast center is at x=211, it must be 195. Sonner puts the phone toaster at `left: var(--mobile-offset-left)` with `width: 100%`, so the 16px side offset shifts everything to the right. Set the phone `left` and `right` offsets to 0. The 16px side margins already come from `max-w-[calc(100%-32px)]` and the auto margins. Desktop stays as it is.

Run `npx --no-install tsc --noEmit` and eslint on the file. Nothing else. End with the Status line.
