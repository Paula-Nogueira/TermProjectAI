# Firebase Auth Emulator Smoke Test

**Run date:** 2026-11-26  
**Result:** Passed

## Setup

The repository configures the Firebase Authentication emulator on port `9099` and the Emulator UI on port `4000` in the root `firebase.json`.

Started the emulator with:

```powershell
npx.cmd -y firebase-tools@latest emulators:start --only auth
```

Firebase CLI reported that the Authentication emulator was ready at `127.0.0.1:9099` and the Emulator UI was available at `127.0.0.1:4000`.

## HTTP checks

| Endpoint | Result |
| --- | --- |
| `http://127.0.0.1:9099/` (Auth emulator) | HTTP 200 |
| `http://127.0.0.1:4000/auth` (Emulator UI) | HTTP 200 |

## Scope

This confirms that the emulator starts and both local endpoints respond. It does not verify account creation or sign-in in a browser; those still need a manual check at `http://localhost:4173/?authEmulator=1` while the app and emulator are running.
