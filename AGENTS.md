# Project-wide instructions

- Whenever you create or modify tests, run the relevant tests before completing the task. If the change affects the full suite, run the full suite.
- Report which test command ran and whether it passed. If tests cannot run, explain the specific blocker.
- Keep the original files in `plan/` unchanged. Record session progress and decisions in `plan/README.md`; put additional explanations, contracts, or implementation notes in separate files outside the original session plans.
- Run Firebase CLI commands through `npx.cmd firebase-tools@latest` (for example, `npx.cmd firebase-tools@latest emulators:start --only hosting,auth`).
- Run the full automated suite from the project root with `node --test` (or `npm.cmd test`) after application behavior changes, and report the exact command and result.
- To run the suite with Firebase Hosting and Auth emulators, use `npx.cmd firebase-tools@latest emulators:exec --only hosting,auth "node --test"`. For manual emulator checks, start them with `npx.cmd firebase-tools@latest emulators:start --only hosting,auth`; Hosting is on port 5000 and Auth is on port 9099.
