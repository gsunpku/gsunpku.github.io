const path = require("node:path");
const { defineConfig, devices } = require("@playwright/test");

const repoRoot = path.resolve(__dirname, "../..");
const baseURL = process.env.BASE_URL || "http://127.0.0.1:4000";
const port = new URL(baseURL).port || "80";

const webServer =
  process.env.NO_WEBSERVER === "1"
    ? undefined
    : {
        command: `bundle exec jekyll serve --host 127.0.0.1 --port ${port} --destination /tmp/_site_playwright --quiet`,
        cwd: repoRoot,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 300000,
      };

module.exports = defineConfig({
  testDir: __dirname,
  testMatch: "site.spec.js",
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
  workers: 1,
  use: {
    baseURL,
    channel: process.env.BROWSER_CHANNEL,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        viewport: { width: 1366, height: 900 },
      },
    },
    {
      name: "mobile",
      use: {
        ...devices["iPhone 12"],
        browserName: "chromium",
      },
    },
  ],
  webServer,
});
