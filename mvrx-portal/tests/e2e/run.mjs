// End-to-end verification of the MVRX Operations Portal against a local Supabase stack.
// Usage: npm run build && npm run test:e2e   (add --no-reset to keep the current database)
// Needs: `npx supabase start` running, .env.local filled in, Playwright with Chromium.
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";
import { readFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
import path from "node:path";
import { startMockApollo, MOCK_KEY } from "./mock-apollo.mjs";

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require("/opt/node-tools/node_modules/playwright"); }
const { chromium } = playwright;

const ROOT = path.resolve(import.meta.dirname, "../..");
const PORT = 3100;
const APOLLO_PORT = 4545;
const BASE = `http://localhost:${PORT}`;
const SHOTS = path.join(ROOT, "tests/e2e/screenshots");
mkdirSync(SHOTS, { recursive: true });

const env = Object.fromEntries(readFileSync(path.join(ROOT, ".env.local"), "utf8").split("\n").filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const SB_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const PASSWORD = "mvrx-demo-2026";
const U = { admin: "ava.admin@mvrx-demo.test", sales: "sam.sales@mvrx-demo.test", content: "dee.content@mvrx-demo.test", finance: "finn.finance@mvrx-demo.test", hr: "hana.hr@mvrx-demo.test", pending: "pat.pending@mvrx-demo.test" };

const results = [];
async function step(name, fn) {
  const t = Date.now();
  try {
    await fn();
    results.push({ name, ok: true });
    console.log(`  PASS  ${name} (${Date.now() - t} ms)`);
  } catch (e) {
    results.push({ name, ok: false, error: e });
    console.log(`  FAIL  ${name}\n        ${String(e?.message ?? e).split("\n").slice(0, 6).join("\n        ")}`);
  }
}

// Supabase REST helpers (prove the database itself enforces access) -----------------
async function token(email) {
  const r = await fetch(`${SB_URL}/auth/v1/token?grant_type=password`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ email, password: PASSWORD }) });
  const j = await r.json();
  assert.ok(j.access_token, `login failed for ${email}`);
  return j.access_token;
}
async function rest(tok, pathQ, init = {}) {
  const r = await fetch(`${SB_URL}/rest/v1/${pathQ}`, { ...init, headers: { apikey: ANON, Authorization: `Bearer ${tok}`, "content-type": "application/json", ...(init.headers ?? {}) } });
  const text = await r.text();
  return { status: r.status, body: text ? JSON.parse(text) : null };
}

const addDays = (n) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

async function main() {
  if (!process.argv.includes("--no-reset")) {
    console.log("Resetting local database with fictional seed data…");
    execSync("npx supabase db reset", { cwd: ROOT, stdio: "ignore" });
  }
  try { await fetch(`${BASE}/login`); throw new Error(`Port ${PORT} is already in use. Stop the other server first.`); } catch (e) { if (String(e.message).startsWith("Port")) throw e; }
  const apollo = await startMockApollo(APOLLO_PORT);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: ROOT, env: { ...process.env, SITE_URL: BASE, APOLLO_API_BASE_URL: `http://127.0.0.1:${APOLLO_PORT}`, NEXT_TELEMETRY_DISABLED: "1" }, stdio: ["ignore", "pipe", "pipe"], detached: true,
  });
  const stopServer = () => { try { process.kill(-server.pid, "SIGTERM"); } catch {} };
  process.on("exit", stopServer);
  let serverLog = "";
  server.stdout.on("data", (d) => (serverLog += d));
  server.stderr.on("data", (d) => (serverLog += d));
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`${BASE}/login`)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }

  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const pageErrors = [];
  async function signIn(email, opts = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, ...opts });
    const page = await ctx.newPage();
    page.on("pageerror", (e) => pageErrors.push(`${email}: ${e.message}`));
    await page.goto(`${BASE}/login`);
    await page.fill("#email", email);
    await page.fill("#password", PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await page.waitForURL((u) => !u.pathname.startsWith("/login"));
    return { ctx, page };
  }
  const dialog = (page) => page.locator("dialog[open]");

  const sales = await signIn(U.sales, { permissions: ["clipboard-read", "clipboard-write"] });
  const content = await signIn(U.content);
  const finance = await signIn(U.finance);
  const hr = await signIn(U.hr);
  const admin = await signIn(U.admin);
  const tok = { sales: await token(U.sales), content: await token(U.content), finance: await token(U.finance), hr: await token(U.hr), pending: await token(U.pending) };

  let leadUrl, clientUrl, clientId, questionnaireUrl, postUrl;

  console.log("\nWorkflows");
  await step("Add a lead with only the company name", async () => {
    const p = sales.page;
    await p.goto(`${BASE}/crm`);
    await p.getByRole("button", { name: "Add Lead" }).click();
    await dialog(p).locator("#f-company_name").fill("Orbit Analytics");
    await dialog(p).getByRole("button", { name: "Add lead" }).click();
    await p.waitForURL(/\/crm\/[0-9a-f-]{36}$/);
    leadUrl = p.url();
    await p.getByRole("heading", { name: "Orbit Analytics" }).waitFor();
  });

  await step("Edit lead, move to Won, and it persists after refresh", async () => {
    const p = sales.page;
    await p.fill("#f-contact_name", "Lena Park");
    await p.fill("#f-work_email", "lena@orbit-analytics.example");
    await p.getByRole("button", { name: "Save changes" }).click();
    await p.getByText("Lead saved.").waitFor();
    await p.selectOption("#f-stage", "Won");
    await p.getByRole("button", { name: "Update" }).click();
    await p.getByRole("heading", { name: "Convert to client" }).waitFor();
    await p.reload();
    assert.equal(await p.inputValue("#f-contact_name"), "Lena Park");
    assert.equal(await p.inputValue("#f-stage"), "Won");
  });

  await step("Convert the Won deal to a client, carrying over company, contact and scope", async () => {
    const p = sales.page;
    await p.fill("#f-agreed_scope", "Two LinkedIn posts per week and a monthly analytics report.");
    await p.getByRole("button", { name: "Convert to Client" }).click();
    await p.waitForURL(/\/clients\/[0-9a-f-]{36}$/);
    clientUrl = p.url();
    clientId = clientUrl.split("/").pop();
    await p.getByRole("heading", { name: "Orbit Analytics" }).waitFor();
    await p.getByText("Lena Park").waitFor();
    await p.locator("dd").getByText("Two LinkedIn posts per week").waitFor();
    await p.goto(leadUrl);
    await p.getByRole("link", { name: "Open client account" }).waitFor();
  });

  await step("Repeated conversion is safe (same client, no duplicate)", async () => {
    const leadId = leadUrl.split("/").pop();
    const a = await rest(tok.sales, "rpc/convert_lead_to_client", { method: "POST", body: JSON.stringify({ p_lead_id: leadId }) });
    const b = await rest(tok.sales, "rpc/convert_lead_to_client", { method: "POST", body: JSON.stringify({ p_lead_id: leadId }) });
    assert.equal(a.body, clientId);
    assert.equal(b.body, clientId);
    const clients = await rest(tok.sales, "clients?select=id&name=eq.Orbit%20Analytics");
    assert.equal(clients.body.length, 1);
    const contacts = await rest(tok.sales, `client_contacts?select=id&client_id=eq.${clientId}`);
    assert.equal(contacts.body.length, 1);
  });

  await step("Copy the client's onboarding questionnaire link", async () => {
    const p = sales.page;
    await p.goto(clientUrl);
    await p.getByTestId("copy-questionnaire-link").click();
    await p.getByTestId("questionnaire-url").waitFor();
    questionnaireUrl = await p.inputValue('[data-testid="questionnaire-url"]');
    assert.match(questionnaireUrl, new RegExp(`^${BASE}/q/[0-9a-f]{48}$`));
    assert.equal(await p.evaluate(() => navigator.clipboard.readText()), questionnaireUrl);
    await p.reload();
    assert.equal(await p.inputValue('[data-testid="questionnaire-url"]'), questionnaireUrl, "same link after refresh");
  });

  await step("Submit the questionnaire while signed out, see confirmation", async () => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p = await ctx.newPage();
    await p.goto(questionnaireUrl);
    await p.getByRole("heading", { name: /Welcome, Orbit Analytics/ }).waitFor();
    assert.equal(await p.getByRole("navigation", { name: "Main" }).count(), 0, "no portal navigation on the public page");
    await p.screenshot({ path: path.join(SHOTS, "questionnaire-mobile.png"), fullPage: true });
    await p.fill("#q-goals", "Launch our analytics product to mid-size retailers.");
    await p.fill("#q-audience", "Heads of ecommerce at UK retailers.");
    await p.fill("#q-approval_contacts", "Lena Park, lena@orbit-analytics.example");
    await p.fill("#q-tool_access", "LinkedIn Page admin, Canva team");
    await p.fill("#q-submitted_by_name", "Lena Park");
    await p.fill("#q-submitted_by_email", "lena@orbit-analytics.example");
    await p.getByRole("button", { name: "Send answers" }).click();
    await p.waitForURL(/\/thanks$/);
    await p.getByRole("heading", { name: /Thank you/ }).waitFor();
    await p.goto(questionnaireUrl);
    await p.getByText("We already have your answers").waitFor();
    // The link exposes nothing else
    await p.goto(`${BASE}/clients/${clientId}`);
    assert.match(p.url(), /\/login/);
    await ctx.close();
  });

  await step("Review answers internally and mark onboarding complete", async () => {
    const p = sales.page;
    await p.goto(clientUrl);
    const resp = p.getByTestId("questionnaire-response");
    await resp.getByText("Launch our analytics product").waitFor();
    await resp.getByRole("button", { name: "Mark reviewed" }).click();
    await resp.getByText("Reviewed").waitFor();
    await p.getByRole("button", { name: "Mark onboarding complete" }).click();
    await p.getByRole("button", { name: "Reopen onboarding" }).waitFor();
    await p.reload();
    await p.locator("#onboarding").getByText("Complete", { exact: true }).waitFor();
  });

  await step("Schedule a post, request approval, record Slack approval, mark Published", async () => {
    const p = content.page;
    await p.goto(`${BASE}/content`);
    await p.getByRole("button", { name: "Add Post" }).click();
    const d = dialog(p);
    await d.locator("#f-title").fill("Orbit launch teaser");
    await d.locator("#f-client_id").selectOption({ label: "Orbit Analytics" });
    await d.locator("#f-platform").selectOption("LinkedIn");
    await d.locator("#f-planned_date").fill(addDays(2));
    await d.getByRole("button", { name: "Add post" }).click();
    await p.waitForURL(/\/content\/[0-9a-f-]{36}$/);
    postUrl = p.url();
    await p.getByText("Approval at risk").first().waitFor();
    await p.selectOption("#f-status", "Needs Approval");
    await p.getByRole("button", { name: "Update" }).click();
    await p.getByRole("heading", { name: "Record approval" }).waitFor();
    // Home links straight to this post
    await p.goto(BASE);
    await p.getByRole("link", { name: /Approval needed: Orbit launch teaser/ }).click();
    await p.waitForURL(postUrl);
    await p.selectOption("#f-approval_channel", "Slack");
    await p.fill("#f-approval_note", "Lena approved in #orbit-client");
    await p.getByRole("button", { name: "Record approval" }).click();
    await p.getByRole("heading", { name: "Mark published" }).waitFor();
    await p.fill("#f-live_url", "https://linkedin.example/posts/orbit-teaser");
    await p.getByRole("button", { name: "Mark Published" }).click();
    await p.getByText(/^Published on /).waitFor();
    await p.reload();
    await p.getByText("Received via Slack").waitFor();
    await p.getByRole("link", { name: "https://linkedin.example/posts/orbit-teaser" }).waitFor();
    // The same record appears on the client's account page
    await p.goto(clientUrl);
    await p.getByRole("link", { name: /Orbit launch teaser/ }).waitFor();
  });

  await step("Mark an invoice paid; it persists and totals stay per currency", async () => {
    const p = finance.page;
    await p.goto(`${BASE}/invoices`);
    const row = p.locator("tr", { hasText: "MVRX-1041" });
    await row.getByText("Overdue").waitFor();
    await row.getByRole("button", { name: "Mark paid" }).click();
    await row.getByText("Paid", { exact: true }).waitFor();
    await p.reload();
    await p.locator("tr", { hasText: "MVRX-1041" }).getByText("Paid", { exact: true }).waitFor();
    const totals = await p.getByTestId("currency-totals").innerText();
    for (const c of ["GBP", "USD", "INR"]) assert.ok(totals.includes(c), `${c} total shown`);
    await p.screenshot({ path: path.join(SHOTS, "invoices.png"), fullPage: true });
  });

  let invoiceId;
  await step("Record an invoice with a private PDF upload (finance only can open it)", async () => {
    const p = finance.page;
    await p.getByRole("button", { name: "Record Invoice" }).click();
    const d = dialog(p);
    await d.locator("#f-party_id").selectOption({ label: "Lumen Fitness Co" });
    await d.locator("#f-invoice_number").fill("MVRX-2001");
    await d.locator("#f-amount").fill("999.50");
    await d.locator("#f-currency").selectOption("USD");
    await d.getByText("More details").click();
    await d.locator("#f-file").setInputFiles({ name: "invoice.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n% fictional test invoice\n%%EOF\n") });
    await d.getByRole("button", { name: "Record invoice" }).click();
    await p.waitForURL(/\/invoices\/[0-9a-f-]{36}$/);
    invoiceId = p.url().split("/").pop();
    const r = await p.request.get(`${BASE}/invoices/${invoiceId}/file`, { maxRedirects: 0 });
    assert.equal(r.status(), 307);
    const file = await fetch(r.headers()["location"]);
    assert.equal(file.status, 200);
    assert.ok((await file.text()).startsWith("%PDF"));
    const denied = await content.page.request.get(`${BASE}/invoices/${invoiceId}/file`, { maxRedirects: 0 });
    assert.notEqual(denied.status(), 307, "delivery user must not get a signed link");
    const storage = await fetch(`${SB_URL}/storage/v1/object/list/invoices`, { method: "POST", headers: { apikey: ANON, Authorization: `Bearer ${tok.content}`, "content-type": "application/json" }, body: JSON.stringify({ prefix: "client" }) });
    assert.deepEqual(await storage.json(), [], "delivery user sees no invoice files in storage");
  });

  await step("Complete an HR checklist item; it persists after refresh", async () => {
    const p = hr.page;
    await p.goto(`${BASE}/hr/checklists`);
    await p.getByRole("link", { name: /Onboarding: Jo Winters/ }).click();
    await p.waitForURL(/\/hr\/checklists\/[0-9a-f-]{36}$/);
    const item = p.getByLabel("Google Workspace account created");
    assert.equal(await item.isChecked(), false);
    await item.check();
    await p.waitForLoadState("networkidle");
    await p.waitForTimeout(500);
    await p.reload();
    assert.equal(await p.getByLabel("Google Workspace account created").isChecked(), true);
    await p.getByText(/3 of 7 done/).waitFor();
  });

  await step("Import leads from CSV (duplicates by work email are left unchanged)", async () => {
    const p = sales.page;
    await p.goto(`${BASE}/crm`);
    await p.getByRole("button", { name: "Import CSV" }).click();
    const csv = "Company,First Name,Last Name,Email,Source,Notes\nPolar Pixel Studio,Ana,Reyes,ana@polarpixel.example,LinkedIn,Met at a meetup\nCopperleaf Coffee Roasters,Tomas,Brandt,tomas@copperleaf.example,Referral,SHOULD NOT OVERWRITE\nNorthgate Builders,,,,Inbound,\n";
    await dialog(p).locator('input[type="file"]').setInputFiles({ name: "leads.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
    await dialog(p).getByText("3 rows ready to import").waitFor();
    await dialog(p).getByRole("button", { name: "Import leads" }).click();
    await dialog(p).getByText(/Imported 2 leads\. 1 already in the CRM/).waitFor();
    const copper = await rest(tok.sales, "leads?select=notes&company_name=eq.Copperleaf%20Coffee%20Roasters");
    assert.equal(copper.body.length, 1);
    assert.equal(copper.body[0].notes, "Introduced by Iris at Northwind.");
  });

  console.log("\nApollo (mock Apollo server, not a real Apollo account)");
  await step("Admin: a wrong Apollo key is rejected and not saved", async () => {
    const p = admin.page;
    await p.goto(`${BASE}/settings`);
    await p.fill("#f-api_key", "wrong-key");
    await p.getByRole("button", { name: "Save Apollo settings" }).click();
    await p.getByText(/The key was not saved\. Apollo rejected the API key/).waitFor();
  });

  await step("Admin connects Apollo; the key never reaches the browser or other users", async () => {
    const p = admin.page;
    await p.fill("#f-api_key", MOCK_KEY);
    await p.locator('input[name="enabled"]').check();
    await p.getByRole("button", { name: "Save Apollo settings" }).click();
    await p.getByText("Apollo is connected and enabled").waitFor();
    await p.reload();
    assert.ok(!(await p.content()).includes(MOCK_KEY), "full key not in page HTML");
    await p.getByText("1234", { exact: true }).waitFor();
    for (const t of [tok.sales, tok.content]) {
      const r = await rest(t, "integration_secrets?select=*");
      assert.ok(r.status === 401 || r.status === 403 || (Array.isArray(r.body) && r.body.length === 0), "secret table unreadable");
    }
  });

  await step("Sales previews saved Apollo contacts and imports selected ones, preserving notes, owner and stage", async () => {
    const p = sales.page;
    const before = (await rest(tok.sales, "leads?select=owner_id,stage,notes,job_title&work_email=eq.tomas@copperleaf.example")).body[0];
    await p.goto(`${BASE}/crm`);
    await p.getByRole("link", { name: "Import from Apollo" }).click();
    await p.waitForURL(/\/crm\/apollo/);
    await p.getByText("Meridian Health Labs").waitFor();
    await p.getByLabel("Select Tomas Brandt").check();
    await p.getByLabel("Select Nadia Osei").check();
    await p.getByRole("button", { name: "Import selected" }).click();
    await p.getByText(/Imported 1 new lead\. 1 existing lead matched and filled in/).waitFor();
    const after = (await rest(tok.sales, "leads?select=owner_id,stage,notes,job_title,apollo_id,linkedin_url&work_email=eq.tomas@copperleaf.example")).body[0];
    assert.equal(after.apollo_id, "apollo-c-001");
    assert.equal(after.notes, before.notes);
    assert.equal(after.owner_id, before.owner_id);
    assert.equal(after.stage, before.stage);
    assert.equal(after.job_title, before.job_title, "existing job title kept");
    assert.equal(after.linkedin_url, "https://linkedin.example/in/tomas", "blank field filled");
    const nadia = (await rest(tok.sales, "leads?select=source,stage,apollo_id&apollo_id=eq.apollo-c-002")).body;
    assert.equal(nadia.length, 1);
    assert.equal(nadia[0].source, "Apollo");
    // Importing again changes nothing
    await p.getByLabel("Select Tomas Brandt").check();
    await p.getByLabel("Select Nadia Osei").check();
    await p.getByRole("button", { name: "Import selected" }).click();
    await p.getByText(/Imported 0 new leads\. 0 existing leads matched and filled in, 2 already up to date/).waitFor();
  });

  await step("Admin disconnects Apollo; manual entry and CSV import remain", async () => {
    const p = admin.page;
    await p.goto(`${BASE}/settings`);
    p.once("dialog", (d) => d.accept());
    await p.getByRole("button", { name: "Disconnect Apollo" }).click();
    await p.locator("#apollo-title").locator("..").getByText("Off", { exact: true }).waitFor();
    await sales.page.goto(`${BASE}/crm`);
    assert.equal(await sales.page.getByRole("link", { name: "Import from Apollo" }).count(), 0);
    await sales.page.getByRole("button", { name: "Import CSV" }).waitFor();
    await sales.page.getByRole("button", { name: "Add Lead" }).waitFor();
  });

  console.log("\nPermissions");
  await step("Signed-out visitors are sent to sign in for every internal page", async () => {
    const ctx = await browser.newContext();
    const p = await ctx.newPage();
    for (const route of ["/", "/crm", "/clients", "/content", "/invoices", "/hr", "/settings", `/invoices/${invoiceId}/file`]) {
      await p.goto(BASE + route);
      assert.match(p.url(), /\/login/, `${route} requires sign-in`);
    }
    await ctx.close();
  });

  await step("Delivery user cannot reach CRM, invoices, settings or HR-only records", async () => {
    const p = content.page;
    for (const route of ["/crm", leadUrl.replace(BASE, ""), "/invoices", `/invoices/${invoiceId}`, "/settings"]) {
      await p.goto(BASE + route);
      assert.equal(new URL(p.url()).pathname, "/", `${route} redirects home`);
    }
    await p.goto(BASE);
    const attention = await p.getByTestId("attention-list").innerText();
    assert.ok(!/invoice/i.test(attention) && !/Follow up/i.test(attention), "home hides invoices and leads");
    await p.goto(`${BASE}/hr/recruitment/50000000-0000-4000-a000-000000000001`);
    await p.getByText("restricted to HR").waitFor();
    assert.ok(!(await p.content()).includes("Strong pacing"), "candidate feedback hidden");
    await p.goto(`${BASE}/hr/team/20000000-0000-4000-a000-000000000004`);
    assert.ok(!(await p.content()).includes("29,000"), "compensation hidden");
  });

  await step("Database blocks restricted records directly (not just the UI)", async () => {
    const counts = async (t, table) => (await rest(t, `${table}?select=*`)).body?.length ?? 0;
    assert.equal(await counts(tok.content, "leads"), 0);
    assert.equal(await counts(tok.content, "invoices"), 0);
    assert.equal(await counts(tok.content, "candidate_feedback"), 0);
    assert.equal(await counts(tok.content, "team_member_private"), 0);
    assert.equal(await counts(tok.sales, "invoices"), 0);
    assert.equal(await counts(tok.finance, "leads"), 0);
    assert.equal(await counts(tok.finance, "questionnaire_responses"), 0);
    assert.equal(await counts(tok.pending, "clients"), 0);
    assert.ok((await counts(tok.hr, "candidate_feedback")) > 0);
    const write = await rest(tok.content, "invoices", { method: "POST", body: JSON.stringify({ kind: "client", client_id: clientId, invoice_number: "HACK-1", amount: 1, currency: "GBP" }) });
    assert.ok(write.status >= 400, "delivery cannot create invoices");
    const promote = await rest(tok.sales, `profiles?id=eq.00000000-0000-4000-a000-000000000002`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ roles: ["admin"] }) });
    assert.ok(promote.status >= 400 || promote.body.length === 0, "non-admin cannot change roles");
    const anonClients = await fetch(`${SB_URL}/rest/v1/clients?select=*`, { headers: { apikey: ANON } });
    assert.deepEqual(await anonClients.json(), []);
  });

  await step("A user with no role sees the waiting-for-access page", async () => {
    const { ctx, page } = await signIn(U.pending);
    await page.goto(`${BASE}/clients`);
    assert.match(page.url(), /\/no-access/);
    await ctx.close();
  });

  await step("Revoked questionnaire links stop working", async () => {
    const p = sales.page;
    await p.goto(clientUrl);
    p.once("dialog", (d) => d.accept());
    await p.getByRole("button", { name: "Revoke link" }).click();
    await p.getByTestId("questionnaire-url").waitFor({ state: "detached" });
    const html = await (await fetch(questionnaireUrl)).text();
    assert.ok(html.includes("Page not found") && !html.includes("Welcome,"), "revoked link shows not found");
    const tokenValue = questionnaireUrl.split("/").pop();
    const lookup = await fetch(`${SB_URL}/rest/v1/rpc/questionnaire_lookup`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ p_token: tokenValue }) });
    assert.deepEqual(await lookup.json(), []);
    const submit = await fetch(`${SB_URL}/rest/v1/rpc/questionnaire_submit`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ p_token: tokenValue, p_answers: { goals: "x" } }) });
    assert.equal(await submit.json(), false, "revoked link cannot submit");
  });

  console.log("\nExperience");
  await step("Home loads the 3D sculpture on desktop after the dashboard", async () => {
    const fresh = await signIn(U.admin); // new browser session, no earlier performance fallback
    const p = fresh.page;
    await p.getByRole("heading", { name: "Needs attention" }).waitFor();
    await p.waitForSelector('[data-sculpture-mode="3d"]', { timeout: 20000 });
    await p.mouse.move(1200, 700, { steps: 5 });
    await p.screenshot({ path: path.join(SHOTS, "home-desktop.png") });
    // This container renders WebGL in software, so the performance guard should then hand back to the static art.
    await p.waitForSelector('[data-sculpture-mode="static"]', { timeout: 20000 });
    await fresh.ctx.close();
  });

  await step("Static sculpture with reduced motion and on mobile", async () => {
    const rm = await signIn(U.admin, { reducedMotion: "reduce" });
    await rm.page.waitForTimeout(2500);
    assert.equal(await rm.page.getAttribute("[data-sculpture-mode]", "data-sculpture-mode"), "static");
    await rm.ctx.close();
    const mob = await signIn(U.admin, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await mob.page.waitForTimeout(2500);
    assert.equal(await mob.page.getAttribute("[data-sculpture-mode]", "data-sculpture-mode"), "static");
    await mob.page.getByRole("button", { name: "Menu" }).tap();
    await mob.page.getByRole("link", { name: "Content Calendar" }).tap();
    await mob.page.waitForURL(/\/content/);
    await mob.page.getByTestId("content-list").waitFor();
    await mob.page.screenshot({ path: path.join(SHOTS, "content-mobile.png"), fullPage: true });
    await mob.ctx.close();
  });

  await step("Keyboard: skip link, open and close a form dialog", async () => {
    const p = sales.page;
    await p.goto(`${BASE}/crm`);
    await p.keyboard.press("Tab");
    assert.equal(await p.evaluate(() => document.activeElement?.textContent), "Skip to content");
    await p.getByRole("button", { name: "Add Lead" }).focus();
    await p.keyboard.press("Enter");
    await dialog(p).waitFor();
    await p.keyboard.press("Escape");
    assert.equal(await p.locator("dialog[open]").count(), 0);
  });

  await browser.close();
  stopServer();
  apollo.close();

  const failed = results.filter((r) => !r.ok);
  if (pageErrors.length) console.log(`\nBrowser errors:\n  ${pageErrors.join("\n  ")}`);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed.`);
  if (failed.length) {
    if (process.env.E2E_DEBUG) console.log(serverLog.slice(-4000));
    process.exit(1);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
