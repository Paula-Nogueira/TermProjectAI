import test from "node:test";
import assert from "node:assert/strict";
import { getPostLoginDestination, isLoginPath } from "../public/auth-routing.js";

test("after sign-in, returns to the sample board or the workspace only", () => {
  assert.equal(getPostLoginDestination("?returnTo=board.html"), "board.html");
  assert.equal(getPostLoginDestination("?returnTo=app.html"), "app.html");
  assert.equal(getPostLoginDestination("?returnTo=https%3A%2F%2Fevil.example"), "app.html");
  assert.equal(getPostLoginDestination(""), "app.html");
});

test("recognises the login page", () => {
  assert.equal(isLoginPath("/login.html"), true);
  assert.equal(isLoginPath("/LOGIN.HTML"), true);
  assert.equal(isLoginPath("/app.html"), false);
});
