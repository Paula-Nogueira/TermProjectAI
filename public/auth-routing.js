// Where to go after signing in on login.html. Only known pages are allowed,
// so a crafted ?returnTo= link cannot send users to another site.
export function getPostLoginDestination(search = "") {
  return new URLSearchParams(search).get("returnTo") === "board.html" ? "board.html" : "app.html";
}

export function isLoginPath(pathname) {
  return pathname.toLowerCase().endsWith("/login.html");
}
