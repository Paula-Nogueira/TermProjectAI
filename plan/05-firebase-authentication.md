# Session 5 — Firebase Authentication

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## User story

As a researcher, I can create an account, sign in, reset my password, and sign out; only signed-in users can submit transcripts to the extraction endpoint.

## Scope

Authentication is required for the first version. This session builds on the end-to-end pegboard from Session 4. Investigation storage and user profiles remain out of scope.

## Responsibilities

- Use Firebase Authentication with the Email/Password provider and document Firebase Console setup.
- Add account creation, login, logout, password reset, and auth-state UI with clear status and error messages.
- Require a Firebase ID token at the extraction endpoint and verify it server-side using Firebase Admin.
- Keep Admin credentials server-side. Do not store, log, or custom-verify passwords.
- Document local domains and environment/configuration setup with placeholders only.

## Deliverable

Signed-out users can register or sign in; signed-in users can submit a transcript and see the resulting pegboard.

## Acceptance criteria

- Firebase handles password storage and verification.
- The endpoint rejects requests without a valid ID token.
- Credentials and secrets are absent from source control and browser code.
- Auth failures and password reset have understandable feedback.
- The authenticated transcript-to-pegboard path works locally; investigation data is not persisted.

## Invocation prompt

> Read `plan/05-firebase-authentication.md`, `plan/04-connect-transcript-to-pegboard.md`, and `plan/README.md`. Implement this required first-version user story: researchers can sign up, sign in, reset a password, and sign out, and only authenticated users can submit transcripts and view the resulting pegboard. Use Firebase Authentication for passwords and verify ID tokens server-side. Keep Admin credentials private, add no investigation persistence, and document setup with placeholders. Summarize the changed files and setup steps.
