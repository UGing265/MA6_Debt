# T3i: last four UI fixes before commit

Same rules as `brief-t3-omp.md`. Run GitNexus impact before editing. No commit, no git add, no browser needed, do not touch port 3000. Do not run anything against a database.

1. `SpendingGroupField.tsx`, desktop: the row has `overflow-x-auto`, which cuts the 1px ring of the chips at the top and left edges. On `md` and up the chips wrap, so use `md:overflow-visible`. On phones leave room for the ring too (small vertical padding, no layout jump).
2. `WalletOverviewCard.tsx`, desktop: the adjust button is only a small scale icon. Make it a visible button with icon and the text `walletAdjust.action`, styled like the other secondary buttons of that page. The icon buttons in the child wallet list stay as they are.
3. Hiding a group: the switch label becomes vi "Ẩn khỏi danh sách chọn", en "Hide from the picker", with one small line under it: vi "Khoản đã ghi vẫn giữ nguyên", en "Past entries stay as they are". Both forms. After saving a group that was just hidden, show a toast: vi "Đã ẩn {name}", en "{name} hidden", with an action button vi "Hoàn tác", en "Undo" that sets it back to visible and refreshes the groups. Hiding only: other saves get no new toast. Style the action button in the shared `components/ui/sonner.tsx` to fit the white pill (amber-ink bold text, no dark background, 44px target).
4. Wrong password on login shows the server text "Invalid username or password" in English. In both the desktop and the phone login, show an i18n text for that 401: vi "Sai tên đăng nhập hoặc mật khẩu", en "Wrong username or password". The locked account message (`t.admin.loginLocked`) keeps working. Do not change the backend.

Also update `docs/systemmd/frontend/01-architecture-and-folders.md` so the folder tree and text match the current tree (`src/app/admin`, `features/admin`, `features/presence`, `features/spending-groups`), and any docs or CHANGELOG line that these fixes or the admin redesign made untrue. Each code file stays under about 200 lines.

Run `npx --no-install tsc --noEmit` and eslint on the changed files. End with the Status line.
