const { test, expect } = require("@playwright/test");

const personalPages = ["/", "/news/", "/publications/", "/cv/", "/teaching/"];
const removedRoutes = [
  "/blog/",
  "/projects/",
  "/books/",
  "/people/",
  "/repositories/",
  "/plugins/",
  "/AGENTS.md",
  "/CLAUDE.md",
  "/requirements.txt",
  "/test/style_contract.js",
  "/assets/rendercv/settings.yaml",
  "/assets/json/resume.json",
  "/assets/jupyter/blog.ipynb.html",
  "/assets/rendercv/rendercv_output/Albert_Einstein_CV.pdf",
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (!window.localStorage.getItem("preferred-lang")) {
      window.localStorage.setItem("preferred-lang", "en");
    }
    if (!window.localStorage.getItem("theme")) {
      window.localStorage.setItem("theme", "light");
    }
  });
});

test("personal pages load without JavaScript errors", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  for (const path of personalPages) {
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(response.status()).toBe(200);
    await expect(page).toHaveTitle(/Guangyu Sun/);
  }
  expect(errors).toEqual([]);
});

test("language toggle switches content and persists the preference", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "desktop language navigation test");

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const button = page.locator("#lang-toggle-btn");
  const english = page.locator(".lang-en").first();
  const chinese = page.locator(".lang-zh").first();

  await expect(button).toBeVisible();
  await expect(english).toBeVisible();
  await expect(chinese).toBeHidden();

  await button.click();
  await expect(chinese).toBeVisible();
  await expect(english).toBeHidden();
  await expect(button).toHaveText("EN");
  expect(await page.evaluate(() => window.localStorage.getItem("preferred-lang"))).toBe("zh");

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.locator(".lang-zh").first()).toBeVisible();
  await expect(page.locator("#lang-toggle-btn")).toHaveText("EN");

  await page.locator("#lang-toggle-btn").click();
  await expect(page.locator(".lang-en").first()).toBeVisible();
});

test("publication search and more-authors controls work", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "desktop publication interaction test");

  await page.goto("/publications/", { waitUntil: "domcontentloaded" });
  const titles = page.locator(".publications .title");
  const initialCount = await titles.count();
  expect(initialCount).toBeGreaterThan(100);

  const moreAuthors = page.locator(".more-authors").first();
  await expect(moreAuthors).toBeVisible();
  const originalText = await moreAuthors.innerText();
  await moreAuthors.click();
  await expect.poll(() => moreAuthors.innerText()).not.toBe(originalText);

  const search = page.locator("input").first();
  await expect(search).toBeVisible();
  await search.fill("COMET");
  await expect(page.locator(".publications .title:visible").filter({ hasText: "COMET" }).first()).toBeVisible();
  await expect.poll(async () => page.locator(".publications .title:visible").count()).toBeLessThan(initialCount);
});

test("CV and teaching content support Chinese", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "desktop translation test");

  await page.goto("/cv/", { waitUntil: "domcontentloaded" });
  await expect(page.locator(".cv")).toContainText("Education");
  await expect(page.locator(".cv")).toContainText("Experience");
  await expect(page.locator(".cv")).toContainText("Awards");

  await page.locator("#lang-toggle-btn").click();
  await expect(page.getByText("教育背景", { exact: true })).toBeVisible();
  await expect(page.getByText("工作经历", { exact: true })).toBeVisible();
  await expect(page.getByText("获奖与荣誉", { exact: true })).toBeVisible();

  await page.goto("/teaching/", { waitUntil: "domcontentloaded" });
  await expect(page.getByText("计算机体系结构与智能芯片设计", { exact: true })).toBeVisible();
  await expect(page.getByText("先进芯片架构设计研究探索", { exact: true })).toBeVisible();
});

test("theme control changes the active theme", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "theme controls are collapsed in the mobile menu");

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const toggle = page.locator("#light-toggle");
  await expect(toggle).toBeVisible();
  const initialTheme = await page.locator("html").getAttribute("data-theme");
  await toggle.click();
  await expect.poll(() => page.locator("html").getAttribute("data-theme")).not.toBe(initialTheme);
});

test("mobile navigation expands and the homepage does not overflow", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "mobile navigation test");

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const toggle = page.locator(".navbar-toggler");
  const navigation = page.locator(".navbar-collapse");
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(navigation).toHaveClass(/show/);
  await toggle.click();
  await expect(navigation).not.toHaveClass(/show/);

  const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(hasOverflow).toBe(false);
  await expect(page.locator(".profile img").first()).toBeVisible();
});

test("news and teaching details keep stable trailing-slash URLs", async ({ request }) => {
  for (const path of ["/news/2025-11-01-pact2025/", "/teachings/advanced-chip-architecture/"]) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
  }
});

test("removed template and development routes return 404", async ({ request }) => {
  for (const path of removedRoutes) {
    const response = await request.get(path);
    expect(response.status()).toBe(404, `${path} should not be published`);
  }
});
