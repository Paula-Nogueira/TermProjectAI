const APP_DESTINATION = "app.html";

export function isProtectedPath(pathname) {
  const path = pathname.toLowerCase();
  return path.endsWith("/app.html");
}

export function getLoginRedirect(pathname, user, search = "") {
  if (user || !isProtectedPath(pathname)) return null;
  const params = new URLSearchParams({ returnTo: APP_DESTINATION });
  const currentParams = new URLSearchParams(search);
  for (const name of ["authEmulator", "functionsEmulator"]) {
    if (currentParams.has(name)) params.set(name, "1");
  }
  return `login.html?${params}`;
}

export function getPostLoginDestination(search = "") {
  const params = new URLSearchParams(search);
  const destination = params.get("returnTo") === "board.html" ? "board.html" : APP_DESTINATION;
  const emulatorParams = new URLSearchParams();
  for (const name of ["authEmulator", "functionsEmulator"]) {
    if (params.has(name)) emulatorParams.set(name, "1");
  }
  const emulatorQuery = emulatorParams.toString();
  return emulatorQuery ? `${destination}?${emulatorQuery}` : destination;
}

export function isLoginPath(pathname) {
  return pathname.toLowerCase().endsWith("/login.html");
}
