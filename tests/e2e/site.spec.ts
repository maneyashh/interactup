import AxeBuilder from "@axe-core/playwright";
import { loadEnvConfig } from "@next/env";
import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

loadEnvConfig(process.cwd());
process.env.DATABASE_URL ??= "file:./dev.db";

const routes: string[] = (() => {
  const sitemap = readFileSync(path.join(process.cwd(), ".next/server/app/sitemap.xml.body"), "utf8");
  return [...sitemap.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((match) => decodeURIComponent(match[1] || "/"));
})();

const MAX_DOCUMENT_BYTES = 350_000;
const MAX_INITIAL_JS_BYTES = 900_000;

test("all public sitemap pages respond and meet the document/JS budget", async ({ request }) => {
  expect(routes.length, "sitemap should expose public paths to smoke-test").toBeGreaterThan(0);
  for (const route of routes) {
    const response = await request.get(route);
    expect(response.status(), `${route} should load`).toBe(200);
    const html = await response.body();
    expect(html.byteLength, `${route} document should stay under ${MAX_DOCUMENT_BYTES} bytes`).toBeLessThan(MAX_DOCUMENT_BYTES);
    const source = html.toString("utf8");
    const scriptBytes = [...source.matchAll(/<script[^>]+src="([^"]+)"/g)].reduce((sum, match) => {
      const scriptPath = new URL(match[1], "http://localhost").pathname;
      const fullPath = path.join(process.cwd(), ".next", "static", scriptPath.replace(/^\/_next\/static\//, ""));
      try { return sum + readFileSync(fullPath).byteLength; } catch { return sum; }
    }, 0);
    expect(scriptBytes, `${route} initial JS should stay under ${MAX_INITIAL_JS_BYTES} bytes`).toBeLessThan(MAX_INITIAL_JS_BYTES);
    expect(source, `${route} should have a main landmark`).toMatch(/<main\b/);
    expect(source, `${route} should have a document title`).toMatch(/<title>/i);
  }
});

test("all internal links exposed by public sitemap pages resolve", async ({ page, request }) => {
  test.setTimeout(120_000);
  const links = new Set<string>();
  for (const route of routes) {
    await page.goto(route);
    for (const href of await page.locator("a[href]").evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href") ?? ""))) {
      if (!href || href.startsWith("#")) continue;
      const url = new URL(href, "http://127.0.0.1:3212");
      if (url.origin === "http://127.0.0.1:3212") links.add(`${url.pathname}${url.search}`);
    }
  }
  expect(links.size, "public pages should expose internal links").toBeGreaterThan(0);
  for (const href of links) {
    const response = await request.get(href);
    expect(response.status(), `${href} should resolve`).toBeLessThan(400);
  }
});

test("all public sitemap pages have no WCAG A/AA axe violations", async ({ page }) => {
  test.setTimeout(180_000);
  const found: string[] = [];
  for (const route of routes) {
    await page.goto(route);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
    for (const violation of results.violations) {
      found.push(`${route}: ${violation.id} (${violation.impact}) - ${violation.nodes.map((node) => node.target.join(", ")).join("; ")}`);
    }
  }
  expect(found, found.join("\n")).toEqual([]);
});

test("every public route hydrates without browser errors or mobile overflow", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  for (const route of routes) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${route} should not overflow horizontally on mobile`).toBe(true);
  }
  expect(errors, errors.join("\n")).toEqual([]);
});

test("core discovery and pathfinder interactions remain usable", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const openMenu = page.getByRole("button", { name: "Open menu" });
  await openMenu.click();
  await expect(page.getByRole("dialog", { name: "Site navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(openMenu).toBeFocused();
  for (const route of ["/", "/events", "/gallery", "/quiz"]) {
    await page.goto(route);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `${route} should not overflow horizontally at mobile width`).toBe(true);
  }
  await page.goto("/gallery");
  const videos = page.locator("video");
  for (let index = 0; index < await videos.count(); index += 1) {
    await expect(videos.nth(index)).toHaveAttribute("preload", "none");
    expect(await videos.nth(index).getAttribute("poster")).toBeNull();
    await expect(videos.nth(index)).toHaveAttribute("aria-label");
  }
  await page.goto("/quiz");
  for (let step = 0; step < 3; step += 1) await page.locator(".quiz-option").first().click();
  await expect(page.getByText("sample recommendation mapping", { exact: false })).toBeVisible();
  await expect(page.getByText("Suggested from:").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("dated event registration validates, stores once, confirms in the browser, serves a calendar, and cleans up", async ({ request, page }) => {
  test.setTimeout(30_000);
  const prisma = new PrismaClient();
  const slug = `e2e-registration-${Date.now()}`;
  try {
    await prisma.event.create({ data: {
      slug, title: "Temporary E2E registration", category: "QA", format: "Online", excerpt: "Temporary test listing.",
      description: "Temporary test listing; not public source content.", startsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: "LISTED", sample: true,
    } });
    const invalid = await request.post(`/api/events/${slug}/register`, { data: { name: "x", email: "invalid" } });
    expect(invalid.status()).toBe(400);
    const honeypot = await request.post(`/api/events/${slug}/register`, { data: { name: "QA Bot", email: "bot@example.invalid", website: "https://spam.invalid" } });
    expect(honeypot.status()).toBe(200);
    const email = `e2e-${Date.now()}@example.invalid`;
    const registration = await request.post(`/api/events/${slug}/register`, { data: { name: "QA Participant", email } });
    expect(registration.status(), await registration.text()).toBe(201);
    const duplicate = await request.post(`/api/events/${slug}/register`, { data: { name: "QA Participant", email } });
    expect(duplicate.status()).toBe(409);
    await page.goto(`/events/${slug}`);
    await page.getByLabel("Your name").fill("Browser QA Participant");
    await page.getByLabel("Email", { exact: true }).fill(`browser-${email}`);
    await page.getByRole("button", { name: "Register interest" }).click();
    await expect(page.getByRole("heading", { name: "Your note is in." })).toBeVisible();
    await expect(page.getByText(`Your interest in “Temporary E2E registration” has been sent to InteractUp.`, { exact: false })).toBeVisible();
    const calendar = await request.get(`/api/events/${slug}/ics`);
    expect(calendar.status()).toBe(200);
    expect(calendar.headers()["content-type"]).toContain("text/calendar");
  } finally {
    await prisma.event.deleteMany({ where: { slug } });
    await prisma.$disconnect();
  }
});

test("public forms, admin authentication, and a temporary admin setting work safely", async ({ request, page }) => {
  const prisma = new PrismaClient();
  const email = `e2e-${Date.now()}@example.invalid`;
  const key = `e2e-temporary-${Date.now()}`;
  let created = false;
  try {
    const invalid = await request.post("/api/forms", { data: { type: "contact", name: "QA User", email: "not-an-email" } });
    expect(invalid.status()).toBe(400);
    const honeypot = await request.post("/api/forms", { data: { type: "contact", name: "QA User", email: "qa@example.invalid", website: "https://spam.invalid" } });
    expect(honeypot.status()).toBe(200);
    const submission = await request.post("/api/forms", { data: { type: "contact", name: "QA Participant", email, message: "Temporary automated test submission." } });
    expect(submission.status(), await submission.text()).toBe(201);
    await page.goto("/contact");
    await page.getByLabel("Your name").fill("Browser QA Participant");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("What would you like to talk about?").fill("Temporary browser test submission.");
    await page.getByRole("button", { name: "Send your note" }).click();
    await expect(page.getByText("Your note has been received.", { exact: false })).toBeVisible();
    const unauthenticated = await request.get("/api/admin?collection=events");
    expect(unauthenticated.status()).toBe(401);

    await page.goto("/admin");
    await page.getByLabel("Admin passphrase").fill("incorrect");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("That passphrase didn’t match.", { exact: true })).toBeVisible();
    await page.getByLabel("Admin passphrase").fill("e2e-only-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: "Control room" })).toBeVisible();
    const crossOrigin = await page.request.post(new URL("/api/admin", page.url()).href, { headers: { origin: "https://attacker.invalid" }, data: { collection: "settings", data: { key, value: "must be rejected" } } });
    expect(crossOrigin.status()).toBe(403);

    const create = await page.evaluate(async (settingKey) => {
      const response = await fetch("/api/admin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ collection: "settings", data: { key: settingKey, value: "temporary test value" } }) });
      return { status: response.status, body: await response.text() };
    }, key);
    expect(create.status, create.body).toBe(201);
    created = true;
    const settings = await page.evaluate(async () => {
      const response = await fetch("/api/admin?collection=settings", { cache: "no-store" });
      return { status: response.status, body: await response.json() };
    });
    expect(settings.status).toBe(200);
    expect(settings.body.data.some((setting: { key: string }) => setting.key === key)).toBe(true);
  } finally {
    try {
      if (created) {
        const cleanup = await page.evaluate(async (settingKey) => {
          const response = await fetch("/api/admin", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ collection: "settings", id: settingKey }) });
          return { status: response.status, body: await response.text() };
        }, key);
        expect([200, 404], cleanup.body).toContain(cleanup.status);
      }
    } finally {
      await prisma.siteSetting.deleteMany({ where: { key } });
      await prisma.submission.deleteMany({ where: { email } });
      await prisma.$disconnect();
    }
  }
});
