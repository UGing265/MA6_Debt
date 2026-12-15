# API and Errors

## Routes and controllers

- Controllers use `[Route("api/[controller]")]`, so the route is the controller name without the suffix: `/api/auth`, `/api/users`, `/api/wallets`, `/api/debtpartners`, `/api/transactions`, `/api/transfers`, `/api/push`. Matching is case-insensitive. Do not document or call `/api/debt-partners`: it does not exist. Source: `backend/src/API/Controllers/*.cs`, frontend calls in `frontend/src/features/debt`.
- Every controller except `AuthController` has class-level `[Authorize]`. A new controller is authorized by default, and `[AllowAnonymous]` is a deliberate, reviewed exception.
- A controller action does four things only: bind input, resolve the user id, send a MediatR command or query, return the HTTP result. No EF, no balance math, no ownership decisions. Source: `API/Controllers/WalletsController.cs`.
- Request contracts live in `API/Contracts/<Area>/` when the body differs from the command (example: `QuickDeductRequest`). Otherwise the command is the body.
- Document every action with `[ProducesResponseType]` for each status it can return (200, 204, 400, 401, 404). OpenAPI and Scalar are served only in Development: `app.MapOpenApi()` and `MapScalarApiReference()`. Source: `API/Program.cs`.

## User scope

- The user id comes only from the JWT `sub` claim (`GetCurrentUserId`), never from the body or the query. A bad claim throws `UnauthorizedAccessException`. Source: `API/Controllers/WalletsController.cs`.
- The id is passed into the command or query (`UserId`) and every EF query filters on it (`.Where(x => x.UserId == request.UserId)`). A missing row and another user's row both answer 404.
- Related ids from the client (wallet, partner, transaction) are re-checked against that user inside the handler or validator. Source: `QuickDeductValidator.cs`, `UpdateTransactionCommandHandler.cs`.
- Tests prove one user cannot read or change another's data. Source: `DebtLedgerTests.cs`.

## Validation

- Validate all external input in a FluentValidation validator next to the command: enums with `IsInEnum()`, amounts, dates, ids, lengths. The MediatR `ValidationBehavior` runs it before the handler. Source: `Application/Common/Behaviors/ValidationBehavior.cs`.
- A rule that needs the database (ownership, existence) may query `IApplicationDbContext` inside the validator.
- Use the exception types the handler knows: `ValidationException` (400), `NotFoundException` (404), `UnauthorizedAccessException` (401), `InvalidOperationException` for a business rule (400). Source: `Application/Common/Exceptions/`.

## Error shape

- One handler turns exceptions into JSON: `API/Middleware/GlobalExceptionHandler.cs`, registered with `AddExceptionHandler` and `UseExceptionHandler`.
- Shape: `{ "type", "title", "status", "errors": { "<Key>": ["message"] } }`. Keys are the field name for validation, or `Unauthorized`, `NotFound`, `BusinessRule`, `InternalServerError`.
- Messages are client-safe English text. Never leak stack traces, SQL, connection strings or token details. Unknown exceptions are logged, and the client gets a generic 500.
- The frontend parses this shape in one place: `frontend/src/features/auth/utils/errorParser.ts`.

## Auth, cookies and origins

- JWT Bearer. The token is read from the `Authorization` header, or from the access token cookie when no header is present. Cookie names come from config keys `Jwt:Cookies:AccessTokenName` and `Jwt:Cookies:RefreshTokenName`. Source: `API/Program.cs` (`OnMessageReceived`), `API/Auth/AuthCookieOptions.cs`.
- CORS policy `AllowReactApp` allows credentials and only origins listed in config key `Cors:Origins` (fallback `http://localhost:3000`).
- State-changing requests (POST, PUT, PATCH, DELETE) must carry a trusted `Origin` or `Referer`, otherwise 403. Source: `IsTrustedRequestOrigin` in `API/Program.cs`.
- An empty origin is accepted only in Development. The `*.trycloudflare.com` tunnel hosts are accepted only in Development. Production trusts the configured list and nothing else.

## Known gaps

- `UseHttpsRedirection` runs before CORS. Behind a proxy that terminates TLS this depends on forwarded headers, and the app configures none.
