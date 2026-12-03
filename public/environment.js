// Where the page is running, kept free of browser APIs so it can be tested.

export function isLocalHost(hostname) {
  return hostname === "localhost" || hostname === "127.0.0.1";
}

// The Firebase Hosting emulator serves on port 5000; only then use the Auth
// emulator. `npm run dev` (port 4173) and the hosted site use real Firebase
// Authentication, which is free and allows localhost by default.
export function usesAuthEmulator({ hostname, port }) {
  return isLocalHost(hostname) && String(port) === "5000";
}
