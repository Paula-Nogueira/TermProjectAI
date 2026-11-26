const APP_DESTINATION = "Index.html";

export function isProtectedPath(pathname) {
  const path = pathname.toLowerCase();
  return path === "/" || path.endsWith("/index.html");
}

export function getLoginRedirect(pathname, user) {
  if (user || !isProtectedPath(pathname)) return null;
  return `login.html?returnTo=${encodeURIComponent(APP_DESTINATION)}`;
}

export function getPostLoginDestination(search = "") {
  const requested = new URLSearchParams(search).get("returnTo");
  return requested === "board.html" ? "board.html" : APP_DESTINATION;
}

export function isLoginPath(pathname) {
  return pathname.toLowerCase().endsWith("/login.html");
}
