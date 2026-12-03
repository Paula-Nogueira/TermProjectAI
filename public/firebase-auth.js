import { initializeApp, getApps } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getPostLoginDestination, isLoginPath } from "./auth-routing.mjs";

async function initializeFirebaseAuth() {
  const response = await fetch("firebase-config.json");
  if (!response.ok) throw new Error(`Could not load firebase-config.json (HTTP ${response.status}).`);
  const firebaseConfig = await response.json();
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId || !firebaseConfig.appId) {
    throw new Error("firebase-config.json is missing apiKey, projectId, or appId.");
  }

  const app = getApps().find((candidate) => candidate.name === "[DEFAULT]") || initializeApp(firebaseConfig);
  const auth = getAuth(app);
  if (["localhost", "127.0.0.1"].includes(location.hostname)) {
    connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  }
  return auth;
}

const authReady = initializeFirebaseAuth();
const form = document.querySelector("#auth-form");
const emailInput = document.querySelector("#auth-email");
const passwordInput = document.querySelector("#auth-password");
const authStatus = document.querySelector("#auth-status");
const resetButton = document.querySelector("#reset-password");
const signoutButton = document.querySelector("#signout");
const siteAccountStatus = document.querySelector(".site-account-status");
const siteSignInLink = document.querySelector(".site-signin-link");
const siteSignOutButton = document.querySelector(".site-signout-button");

window.FirebaseAuth = {
  ready: authReady,
  async getCurrentUser() {
    const auth = await authReady;
    await auth.authStateReady();
    return auth.currentUser;
  },
};

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const action = event.submitter?.value;
  try {
    const auth = await authReady;
    if (action === "signup") await createUserWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
    else await signInWithEmailAndPassword(auth, emailInput.value.trim(), passwordInput.value);
    if (isLoginPath(location.pathname)) navigateAfterSignIn();
  } catch (error) {
    if (authStatus) authStatus.textContent = friendlyAuthError(error);
  }
});

resetButton?.addEventListener("click", async () => {
  if (!emailInput.value.trim()) {
    if (authStatus) authStatus.textContent = "Enter your email address first, then choose Reset password.";
    emailInput.focus();
    return;
  }
  try {
    const auth = await authReady;
    await sendPasswordResetEmail(auth, emailInput.value.trim());
    if (authStatus) authStatus.textContent = "If an account uses that email, Firebase will send a password reset link.";
  } catch (error) {
    if (authStatus) authStatus.textContent = friendlyAuthError(error);
  }
});

signoutButton?.addEventListener("click", async () => {
  try { await signOut(await authReady); }
  catch (error) { if (authStatus) authStatus.textContent = friendlyAuthError(error); }
});
siteSignOutButton?.addEventListener("click", async () => {
  try { await signOut(await authReady); }
  catch (error) { if (siteAccountStatus) siteAccountStatus.textContent = friendlyAuthError(error); }
});

authReady.then((auth) => onAuthStateChanged(auth, (user) => {
  window.firebaseCurrentUser = user;
  const signedIn = Boolean(user);
  if (authStatus) authStatus.textContent = signedIn ? `Signed in as ${user.email}.` : "Sign in to continue.";
  if (signoutButton) signoutButton.hidden = !signedIn;
  form?.querySelectorAll('[name="action"]').forEach((button) => { button.hidden = signedIn; });
  if (siteAccountStatus) siteAccountStatus.textContent = signedIn ? `Signed in as ${user.email}` : "Not signed in";
  if (siteSignInLink) siteSignInLink.hidden = signedIn;
  if (siteSignOutButton) siteSignOutButton.hidden = !signedIn;
  document.dispatchEvent(new CustomEvent("firebase-auth-state", { detail: { user } }));
  if (isLoginPath(location.pathname) && signedIn) navigateAfterSignIn();
})).catch((error) => {
  if (authStatus) authStatus.textContent = `Firebase Authentication could not initialize. ${error.message || "Check Firebase configuration."}`;
  if (siteAccountStatus) siteAccountStatus.textContent = "Account status unavailable";
});

function navigateAfterSignIn() {
  location.replace(getPostLoginDestination(location.search));
}

function friendlyAuthError(error) {
  const messages = {
    "auth/email-already-in-use": "An account already uses that email. Try signing in.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/weak-password": "Choose a password with at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Wait a while and try again.",
    "auth/network-request-failed": "Could not reach Firebase. Check your connection and try again.",
  };
  return messages[error.code] || error.message || "Authentication failed. Try again.";
}
