const EMULATOR_PARAMS = ["authEmulator", "functionsEmulator"];

export function getPostLoginDestination(search = "") {
  const params = new URLSearchParams(search);
  const destination = params.get("returnTo") === "board.html" ? "board.html" : "app.html";
  const emulatorParams = new URLSearchParams();
  for (const name of EMULATOR_PARAMS) {
    if (params.has(name)) emulatorParams.set(name, "1");
  }
  const emulatorQuery = emulatorParams.toString();
  return emulatorQuery ? `${destination}?${emulatorQuery}` : destination;
}

export function isLoginPath(pathname) {
  return pathname.toLowerCase().endsWith("/login.html");
}
