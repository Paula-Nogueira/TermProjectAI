// Optional browser smoke test: opens the real pages in Chromium with Google's
// services (sign-in, App Check, Gemini) and Ollama replaced by fake
// responses, so it needs no accounts, keys, or internet access to Firebase.
//
// One-time setup:  npm install  then  npx playwright install chromium
// Run:             npm run test:browser
import { chromium } from "playwright";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const project = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.SMOKE_PORT || 4199);
const base = `http://localhost:${port}`;
const fixture = JSON.parse(fs.readFileSync(path.join(project, "public/sample-extraction.json"), "utf8"));
const excerpts = [fixture.case, ...fixture.people, ...fixture.events, ...fixture.relationships].flatMap((i) => i.evidence.map((e) => e.excerpt));
const transcript = `HOST: Welcome back.\n${[...new Set(excerpts)].join("\n")}`;
// Model output with harmless re-typing, to exercise lenient matching.
const modelOutput = JSON.parse(JSON.stringify(fixture));
modelOutput.people[0].evidence[0].excerpt = modelOutput.people[0].evidence[0].excerpt.toUpperCase();

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const idToken = `${b64({ alg: "none", typ: "JWT" })}.${b64({ iss: "x", aud: "x", sub: "u1", user_id: "u1", email: "t@example.com", iat: now, exp: now + 3600, auth_time: now, firebase: { sign_in_provider: "password" } })}.sig`;

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok }); console.log(ok ? `PASS ${name}` : `FAIL ${name}${detail ? ` — ${detail}` : ""}`); };

async function fakeServices(page, { gemini = "ok" } = {}) {
  const json = (route, body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body), headers: { "access-control-allow-origin": "*" } });
  await page.route("**/identitytoolkit.googleapis.com/**", (route) => {
    const url = route.request().url();
    if (url.includes("accounts:signInWithPassword")) return json(route, { kind: "x", localId: "u1", email: "t@example.com", idToken, refreshToken: "r", expiresIn: "3600", registered: true });
    if (url.includes("accounts:lookup")) return json(route, { users: [{ localId: "u1", email: "t@example.com", emailVerified: false, providerUserInfo: [{ providerId: "password", email: "t@example.com" }], lastLoginAt: "1", createdAt: "1" }] });
    return json(route, {});
  });
  await page.route("**/securetoken.googleapis.com/**", (route) => json(route, { id_token: idToken, refresh_token: "r", expires_in: "3600", user_id: "u1" }));
  await page.route(/firebaseappcheck\.googleapis\.com/, (route) => json(route, { token: "fake-app-check", ttl: "3600s" }));
  await page.route(/:generateContent/, (route) => {
    if (gemini === "busy") return json(route, { error: { code: 503, message: "The model is overloaded.", status: "UNAVAILABLE" } }, 503);
    return json(route, { candidates: [{ content: { role: "model", parts: [{ text: JSON.stringify(modelOutput) }] }, finishReason: "STOP" }] });
  });
  await page.route("http://localhost:11434/**", (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (route.request().url().endsWith("/api/tags")) return json(route, { models: [{ name: "llama3.2" }] });
    return json(route, { response: JSON.stringify(modelOutput) });
  });
}

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
  page.on("response", (r) => { if (r.status() >= 400) errors.push(`HTTP ${r.status()} ${r.url().slice(0, 120)}`); });
  return errors;
}

async function signIn(page) {
  await page.waitForFunction(() => /Sign in to continue/.test(document.querySelector("#auth-status").textContent), null, { timeout: 15000 });
  await page.fill("#auth-email", "t@example.com");
  await page.fill("#auth-password", "secret123");
  await page.click('button[value="signin"]');
  try {
    await page.waitForFunction(() => /Signed in as/.test(document.querySelector("#auth-status").textContent), null, { timeout: 15000 });
  } catch (error) {
    throw new Error(`sign-in did not finish; auth status: ${await page.textContent("#auth-status")}`);
  }
}

async function extractWith(page, providerId) {
  await page.selectOption("#provider", providerId);
  await page.waitForFunction(() => !document.querySelector("#model").disabled, null, { timeout: 15000 });
  await page.fill("#transcript", transcript);
  await page.click("#submit-button");
  await page.waitForFunction(() => !document.querySelector("#submit-button").disabled, null, { timeout: 15000 });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return page.evaluate(() => ({
    status: document.querySelector("#status").textContent,
    boardVisible: !document.querySelector("#extraction-board").hidden,
    cards: document.querySelectorAll("#extraction-board .board-card").length,
    lines: document.querySelectorAll("#extraction-board .connection-line").length,
  }));
}

(async () => {
  const server = spawn(process.execPath, ["dev-server.js"], { cwd: project, env: { ...process.env, TERM_PEGBOARD_PORT: String(port) } });
  await new Promise((resolve) => server.stdout.once("data", resolve));
  const browser = await chromium.launch();
  try {
    // Landing page
    let page = await browser.newPage();
    let errors = trackErrors(page);
    await page.goto(`${base}/`);
    check("landing page loads without errors", (await page.locator('a[href="app.html"]').count()) > 0 && errors.length === 0, errors.join(" | "));

    // Sample board
    page = await browser.newPage();
    errors = trackErrors(page);
    await page.goto(`${base}/board.html`);
    await page.waitForSelector(".connection-line", { state: "attached", timeout: 10000 });
    const sample = await page.evaluate(() => ({ cards: document.querySelectorAll(".board-card").length, lines: document.querySelectorAll(".connection-line").length }));
    const expectedCards = 1 + fixture.people.length + fixture.events.length;
    check("sample board renders all cards and connections", sample.cards === expectedCards && sample.lines === fixture.relationships.length && errors.length === 0, `${JSON.stringify(sample)} ${errors.join(" | ")}`);

    // Workspace: Gemini then Ollama
    page = await browser.newPage();
    errors = trackErrors(page);
    await fakeServices(page);
    await page.goto(`${base}/app.html`);
    await page.waitForFunction(() => document.querySelector("#provider").options.length > 0);
    const providers = await page.$$eval("#provider option", (options) => options.map((o) => o.value));
    check("workspace lists Gemini first, then Ollama", JSON.stringify(providers) === '["gemini","ollama"]', JSON.stringify(providers));

    await page.fill("#transcript", transcript);
    await page.waitForFunction(() => !document.querySelector("#model").disabled, null, { timeout: 15000 });
    await page.click("#submit-button");
    await page.waitForFunction(() => /Sign in before/.test(document.querySelector("#status").textContent), null, { timeout: 10000 });
    check("submitting while signed out asks the user to sign in", true);

    await signIn(page);
    let outcome = await extractWith(page, "gemini");
    check("Gemini extraction renders the board", outcome.boardVisible && outcome.cards === expectedCards && outcome.lines === fixture.relationships.length && /Extraction complete/.test(outcome.status), JSON.stringify(outcome));
    outcome = await extractWith(page, "ollama");
    check("Ollama extraction renders the board", outcome.boardVisible && outcome.cards === expectedCards && outcome.lines === fixture.relationships.length && /Extraction complete/.test(outcome.status), JSON.stringify(outcome));
    check("workspace has no console or page errors", errors.length === 0, errors.join(" | "));

    // Gemini busy (503) shows the friendly message and no board
    page = await browser.newPage();
    await fakeServices(page, { gemini: "busy" });
    await page.goto(`${base}/app.html`);
    await signIn(page);
    outcome = await extractWith(page, "gemini");
    check("Gemini 503 shows the 'busy' message and no stale board", /busy right now/.test(outcome.status) && !outcome.boardVisible, JSON.stringify(outcome));
  } finally {
    await browser.close();
    server.kill();
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} browser checks passed`);
  process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
