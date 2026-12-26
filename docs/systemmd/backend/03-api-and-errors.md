# API and Errors

## Routes and controllers

- Controllers use `[Route("api/[controller]")]`, so the route is the controller name without the suffix: `/api/admin`, `/api/auth`, `/api/debtpartners`, `/api/presence`, `/api/push`, `/api/spendinggroups`, `/api/transactions`, `/api/transfers`, `/api/users`, `/api/wallets`. Matching is case-insensitive. Do not document or call `/api/debt-partners`: it does not exist. Source: `backend/src/API/Controllers/*.cs`, frontend calls in `frontend/src/features/debt`.
- Every controller except `AuthController` has class-level authorization: `Member` on `DebtPartners`, `SpendingGroups`, `Transactions`, `Transfers` and `Wallets`; `Admin` on `Admin`; plain `[Authorize]` on `Presence`, `Push` and `Users`. Every `/api/auth/*` action is anonymous. No action uses `[AllowAnonymous]`. Source: controller attributes, `API/Auth/AuthPolicies.cs`.
- A controller action does four things only: bind input, resolve the user id, send a MediatR command or query, return the HTTP result. No EF, no balance math, no ownership decisions. Source: `API/Controllers/WalletsController.cs`.
- Request contracts live in `API/Contracts/<Area>/` when the body differs from the command (example: `QuickDeductRequest`, `PresenceRequest`, `SpendingGroupBodies`). Otherwise the command is the body.
- Document every action with `[ProducesResponseType]` for each status it can return (200, 204, 400, 401, 403, 404). OpenAPI and Scalar are served only in Development: `app.MapOpenApi()` and `MapScalarApiReference()`. Source: `API/Program.cs`.

## Session gate and policies

- `ActiveUserMiddleware` runs after `UseAuthentication` and before `UseAuthorization`. For a request with a valid `sub` claim it reads the user row once. A missing user or a row with `locked_at` returns 401 with `errors.Unauthorized` set to `Invalid user token.` or `This account has been locked.`. Otherwise it stores `is_admin` in `HttpContext.Items[ActiveUserKeys.IsAdmin]` and updates `last_seen_at` and `last_seen_device` at most once a minute. After a successful POST, PUT, PATCH or DELETE outside `/api/auth`, `/api/presence` and `/api/admin` it adds one `activity_logs` row of type `Write`. Source: `API/Middleware/ActiveUserMiddleware.cs`, `Application/Common/Security/UserSessionGuard.cs`.
- `AuthPolicies.Member` requires an authenticated user with `is_admin` false. `AuthPolicies.Admin` requires an authenticated user with `is_admin` true. Both read the item set by the middleware, which comes from the database on every request. A normal user gets 403 on admin endpoints. An admin account gets 403 on the money endpoints (`DebtPartners`, `SpendingGroups`, `Transactions`, `Transfers`, `Wallets`). Source: `API/Auth/AuthPolicies.cs`.
- Admin application handlers also call `AdminAccess.EnsureAdminAsync`, which reads `is_admin` from the database and throws `ForbiddenException` (403) when false. Source: `Application/Features/Admin/AdminAccess.cs`.
- Locking sets `users.locked_at`, revokes every refresh token, blocks login after the password check and blocks refresh. A live access token is refused by the middleware with 401. Unlocking clears `locked_at`. An admin account cannot be locked. Lock and unlock write `activity_logs` rows. Source: `LockUserCommandHandler.cs`, `UnlockUserCommandHandler.cs`, `LoginCommandHandler.cs`, `RefreshCommandHandler.cs`.

## User scope

- The user id comes only from the JWT `sub` claim (`GetCurrentUserId`), never from the body or the query. A bad claim throws `UnauthorizedAccessException`. Source: `API/Controllers/WalletsController.cs`.
- The id is passed into the command or query (`UserId`) and every user-data EF query filters on it (`.Where(x => x.UserId == request.UserId)`). A missing row and another user's row both answer 404. Admin queries use the caller id only for `AdminAccess.EnsureAdminAsync` and may read across users; they return no money fields.
- Related ids from the client (wallet, partner, transaction) are re-checked against that user inside the handler or validator. Source: `QuickDeductValidator.cs`, `UpdateTransactionCommandHandler.cs`.
- Tests prove one user cannot read or change another's data. Source: `DebtLedgerTests.cs`.

## Validation

- Validate all external input in a FluentValidation validator next to the command: enums with `IsInEnum()`, amounts, dates, ids, lengths. The MediatR `ValidationBehavior` runs it before the handler when the command implements `IRequest<TResponse>`. Source: `Application/Common/Behaviors/ValidationBehavior.cs`.
- A rule that needs the database (ownership, existence) may query `IApplicationDbContext` inside the validator.
- Use the exception types the handler knows: `ValidationException` (400), `NotFoundException` (404), `UnauthorizedAccessException` (401), `ForbiddenException` (403), `InvalidOperationException` for a business rule (400). Source: `Application/Common/Exceptions/`.

## Error shape

- One handler turns exceptions into JSON: `API/Middleware/GlobalExceptionHandler.cs`, registered with `AddExceptionHandler` and `UseExceptionHandler`.
- Shape: `{ "type", "title", "status", "errors": { "<Key>": ["message"] } }`. Keys are the field name for validation, or `Unauthorized`, `Forbidden`, `NotFound`, `BusinessRule`, `InternalServerError`.
- Messages are client-safe English text. Never leak stack traces, SQL, connection strings or token details. Unknown exceptions are logged, and the client gets a generic 500.
- The frontend parses this shape in one place: `frontend/src/features/auth/utils/errorParser.ts`.

## Auth, cookies and origins

- JWT Bearer. The token is read from the `Authorization` header, or from the access token cookie when no header is present. Cookie names come from config keys `Jwt:Cookies:AccessTokenName` and `Jwt:Cookies:RefreshTokenName`. Source: `API/Program.cs` (`OnMessageReceived`), `API/Auth/AuthCookieOptions.cs`.
- `LoginResponse`, `RefreshResponse` and the profile response include `IsAdmin`. A locked account with the correct password gets 401 with `errors.Unauthorized` = `This account has been locked.`. A wrong password keeps the invalid-credentials error. A locked account gets no tokens from refresh. Source: `LoginCommandHandler.cs`, `RefreshCommandHandler.cs`, `LoginResponse.cs`, `RefreshResponse.cs`.
- CORS policy `AllowReactApp` allows credentials and only origins listed in config key `Cors:Origins` (fallback `http://localhost:3000`).
- State-changing requests (POST, PUT, PATCH, DELETE) must carry a trusted `Origin` or `Referer`, otherwise 403. Source: `IsTrustedRequestOrigin` in `API/Program.cs`.
- An empty origin is accepted only in Development. A development tunnel origin on a wildcard domain is accepted only in Development. Production trusts the configured list and nothing else.

## Known gaps

- `ValidationBehavior` is `IPipelineBehavior<TRequest, TResponse> where TRequest : IRequest<TResponse>`. Commands that implement plain `IRequest` skip it, so the validators of `ChangePasswordCommand`, `UpdateProfileCommand`, `UpdateReminderSettingsCommand`, `SubscribePushCommand` and `UnsubscribePushCommand` are never called. Source: `Application/Common/Behaviors/ValidationBehavior.cs`. `UpdatePresenceCommand` returns `IRequest<Unit>`, so its validator does run. Other plain `IRequest` commands (`LogoutCommand`, `UpdateDefaultWalletCommand`, `UpdateDefaultPartnerCommand`, `UpdateDailySpendingLimitCommand`, `SendTestPushCommand`, `LockUserCommand`, `UnlockUserCommand`) have no validator.
- `UseHttpsRedirection` runs before CORS. Behind a proxy that terminates TLS this depends on forwarded headers, and the app configures none.
