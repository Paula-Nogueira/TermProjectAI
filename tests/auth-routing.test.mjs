import test from "node:test";
import assert from "node:assert/strict";
import {
  getLoginRedirect,
  getPostLoginDestination,
  isLoginPath,
  isProtectedPath,
} from "../auth-routing.mjs";

test("signed-out visitors to the app are redirected to login", () => {
  assert.equal(isProtectedPath("/"), true);
  assert.equal(isProtectedPath("/Index.html"), true);
  assert.equal(getLoginRedirect("/Index.html", null), "login.html?returnTo=Index.html");
});

test("signed-in visitors and public pages do not get a login redirect", () => {
  assert.equal(getLoginRedirect("/Index.html", { uid: "user-1" }), null);
  assert.equal(getLoginRedirect("/board.html", null), null);
  assert.equal(isProtectedPath("/board.html"), false);
});

test("a signed-in visitor to the login page is recognized", () => {
  assert.equal(isLoginPath("/login.html"), true);
  assert.equal(isLoginPath("/LOGIN.HTML"), true);
  assert.equal(isLoginPath("/Index.html"), false);
});

test("post-login destinations allow the sample board and default safely to the app", () => {
  assert.equal(getPostLoginDestination("?returnTo=board.html"), "board.html");
  assert.equal(getPostLoginDestination("?returnTo=Index.html"), "Index.html");
  assert.equal(getPostLoginDestination("?returnTo=https%3A%2F%2Fevil.example"), "Index.html");
  assert.equal(getPostLoginDestination(""), "Index.html");
});
