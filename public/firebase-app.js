// Starts Firebase once for the whole page: loads firebase-config.json,
// initializes the app, and turns on App Check. firebase-auth.js and
// gemini-provider.js both wait for `firebaseReady`.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js";

import { isLocalHost } from "./environment.js";

export const isLocalDevelopment = isLocalHost(location.hostname);

async function startFirebase() {
  const response = await fetch("firebase-config.json");
  if (!response.ok) throw new Error(`Could not load firebase-config.json (HTTP ${response.status}).`);
  const config = await response.json();
  if (!config.apiKey || !config.projectId || !config.appId) {
    throw new Error("firebase-config.json is missing apiKey, projectId, or appId.");
  }

  const siteKey = typeof config.recaptchaSiteKey === "string" ? config.recaptchaSiteKey.trim() : "";
  if (!isLocalDevelopment && !siteKey) {
    throw new Error("Add the registered reCAPTCHA Enterprise site key as recaptchaSiteKey in firebase-config.json.");
  }

  // On localhost, Firebase prints an App Check debug token in the browser
  // console. Register it once in Firebase Console > App Check > Apps >
  // Manage debug tokens, and keep it private.
  if (isLocalDevelopment) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;

  const app = initializeApp(config);
  initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(siteKey || "local-debug-site-key"),
    isTokenAutoRefreshEnabled: true,
  });
  return app;
}

export const firebaseReady = startFirebase();
