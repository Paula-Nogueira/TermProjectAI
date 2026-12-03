# Firebase Auth Emulator Smoke Test

**Previous emulator run:** 2026-11-26  
**Previous result:** Passed

> **Note (2026-12-03):** Cloud Functions are no longer part of the free-plan setup. Use `--only hosting,auth` for current runs; the Functions details below record the earlier run.

## Setup

The root `firebase.json` configures Hosting on port `5000`, Authentication on port `9099`, Functions on port `5001`, and the Emulator UI on port `4000`.

The Hosting, Auth, and Functions emulators were started for the suite with:

```powershell
npx.cmd firebase-tools@latest emulators:exec --only hosting,auth,functions "node --test"
```

Firebase CLI 15.37.0 reported Hosting, Authentication, Functions, and the Emulator UI at their configured localhost ports. The previous run passed all 14 tests. On 2026-12-02, the updated command loaded all three Functions endpoints and passed all 28 tests. To leave the emulators running for manual checks, use `npx.cmd firebase-tools@latest emulators:start --only hosting,auth,functions`.

## HTTP checks

| Endpoint | Result |
| --- | --- |
| `http://127.0.0.1:9099/` (Auth emulator) | HTTP 200 |
| `http://127.0.0.1:4000/auth` (Emulator UI) | HTTP 200 |
| `http://127.0.0.1:5000/` (Hosting landing page) | Served from `public/` |

## Scope

The combined run confirmed that Hosting, Auth, and Functions start and that all 28 automated tests pass. A direct unsigned request to the emulated Gemini extraction callable returned HTTP 401 `UNAUTHENTICATED`. Account creation and signed-in provider calls still need a manual browser check at `http://127.0.0.1:5000/app.html?authEmulator=1&functionsEmulator=1`. Provider calls also need local values in `functions/.secret.local`.
