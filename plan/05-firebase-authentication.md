# Session 5 — Firebase Authentication

Project overview: [root README](../README.md). Session roadmap: [plan README](README.md).

## Goal

Let a user create an account and sign in to the locally hosted app without the app storing or handling passwords itself. Firebase Authentication owns credential storage and verification.

## Responsibilities

- Use Firebase Authentication with the Email/Password provider. Document the Firebase Console steps to create a project, register a web app, and enable this provider.
- Add account creation, login, logout, and password-reset flows, with clear loading and error messages.
- Observe Firebase's authentication state and show the app only to signed-in users; provide an obvious signed-out state.
- Initialize Firebase with the web app configuration. Treat that client configuration as an identifier, not as a secret; never add service-account credentials or other private keys to browser files or source control.
- Keep passwords out of application storage, logs, analytics, and backend request bodies other than the Firebase SDK's sign-in/sign-up calls. Never create a password table or custom password verification flow.
- Protect the extraction endpoint by requiring a Firebase ID token from signed-in clients and verifying it server-side with the Firebase Admin SDK. Return an authorization error for missing or invalid tokens. Keep Admin credentials server-side and document local credential setup without committing credentials.
- Add local development host instructions, including authorized-domain configuration when required, and safe handling of Firebase configuration through the project's environment/config approach.
- Do not add investigation persistence, user profiles, social providers, or unrelated account features.

## Deliverables

- Sign-up, login, logout, password-reset, and auth-state UI integrated with the app.
- Firebase client initialization and server-side ID-token verification on the extraction endpoint.
- README setup instructions for Firebase Console configuration, local development, server credentials, and any required environment variables. Include placeholders only.

## Acceptance criteria

- A new user can create an account and a returning user can sign in and out using Firebase Authentication.
- Firebase, not this app, stores and verifies passwords; no password is persisted or logged by the app.
- Signed-out users cannot use the authenticated app flow, and the extraction endpoint rejects requests without a valid Firebase ID token.
- Firebase Admin credentials remain on the server and are absent from source control and browser code.
- Password reset and authentication failures have understandable feedback.
- Setup instructions make the locally hosted flow reproducible without publishing credentials.

## Invocation prompt

> Read `plan/05-firebase-authentication.md`, `README.md`, and the earlier session plans as needed, then complete Session 5 in this repository. Add account creation, login, logout, password reset, and auth-state handling with Firebase Authentication using Email/Password. Firebase must handle passwords; do not store, log, or verify them in this app. Protect the extraction endpoint by verifying Firebase ID tokens server-side, keep Admin credentials private, and document Firebase Console and local setup with placeholders only. Do not add investigation persistence. Summarize the changed files and setup steps.
