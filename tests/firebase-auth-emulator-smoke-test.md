# Firebase Auth Emulator Smoke Test

**Run date:** 2026-11-26  
**Result:** Passed

## Setup

The root `firebase.json` configures Hosting on port `5000`, Authentication on port `9099`, and the Emulator UI on port `4000`.

The Hosting and Auth emulators were started for the suite with:

```powershell
npx.cmd firebase-tools@latest emulators:exec --only hosting,auth "node --test"
```

Firebase CLI 15.37.0 reported Hosting ready at `127.0.0.1:5000`, Authentication ready at `127.0.0.1:9099`, and the Emulator UI available at `127.0.0.1:4000`. All 14 automated tests passed. To leave the emulators running for manual checks, use `npx.cmd firebase-tools@latest emulators:start --only hosting,auth`.

## HTTP checks

| Endpoint | Result |
| --- | --- |
| `http://127.0.0.1:9099/` (Auth emulator) | HTTP 200 |
| `http://127.0.0.1:4000/auth` (Emulator UI) | HTTP 200 |
| `http://127.0.0.1:5000/` (Hosting landing page) | Served from `public/` |

## Scope

The earlier HTTP checks confirmed Auth and Emulator UI responses; the current combined run confirmed that Hosting and Auth start and that all 14 automated tests pass. Account creation and sign-in still need a manual browser check at `http://127.0.0.1:5000/app.html?authEmulator=1` while Hosting and Auth emulators are running. The local dev server alternative is `http://localhost:4173/app.html?authEmulator=1`.
