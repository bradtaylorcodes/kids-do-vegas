# Coding standards

Read during code review. Mechanical rules live in tooling (`pnpm lint`, `pnpm format:check`, `pnpm typecheck`); these are the judgement calls tooling can't make.

## Data invariants live in the database

An invariant that must hold across every write path (unique, required, "exactly one X") is enforced by a database constraint, added through a migration. Payload access rules and app-level checks stay alongside it for clear error messages.

**Why:** Users are created by the first-user page, `pnpm create-editor`, seeds and the Local API, and several of these skip access rules. Only a constraint holds across all of them, including concurrent requests. Example: the single Editor account is guaranteed by a `NOT NULL` unique index on `users.role` (`src/collections/Users.ts`), not by the `create` rule.

**Review for:** a new invariant enforced only in an access function, hook or script check. Ask which write path skips it.
