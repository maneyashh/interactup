import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3212";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: 2,
  timeout: 120_000,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3212",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      DATABASE_URL: "file:./dev.db",
      ADMIN_SESSION_SECRET: "e2e-only-session-secret-not-for-production",
      ADMIN_PASSWORD_HASH: "$2b$10$tH9WjKZo7slmpVvqKsPfFeIsxzdfK1uYwHYv/.4/qOJbhbFdUmefC",
      NEXT_PUBLIC_SITE_URL: baseURL,
      NODE_ENV: "production",
    },
  },
});
