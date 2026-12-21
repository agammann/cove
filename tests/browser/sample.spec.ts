import { pathToFileURL } from "node:url";
import { test, expect } from "@playwright/test";

test("visitors can copy the fictional handoff or use the selected text", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  await page.getByRole("link", { name: "Try a sample handoff" }).click();
  const sample = page.getByRole("article", {
    name: "Before and after a handoff",
  });
  await expect(sample).toBeInViewport();
  await expect(sample.getByText(/Can you share the site survey/)).toBeVisible();
  const notes = sample.getByText(/^Library garden brief/);
  await expect(notes).toContainText("Still waiting on the nursery quote.");
  const budget = /Leave costs open until (it|the nursery quote) arrives, then add a budget table/;
  await expect(notes).toContainText(budget);
  const handoff = await sample.getByText(/^Draft Friday/).innerText();
  expect(handoff).toMatch(/native plant selection.*Leave costs open/);
  expect(handoff).toMatch(budget);
  const copy = sample.getByRole("button", { name: "Copy sample handoff" });
  await copy.click();
  await expect(sample.getByRole("status")).toContainText("Copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    handoff,
  );

  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await copy.click();
  await expect(sample.getByRole("status")).toContainText(
    "Automatic copy failed",
  );
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(
    handoff,
  );
});

test("a direct sample link opens the handoff on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto("/#sample-handoff");
  await expect(page.locator("#sample-handoff")).toBeInViewport();
});

test("the offline garden editor keeps changes in the current tab", async ({
  page,
  context,
}) => {
  const url = pathToFileURL("docs/try-it.html").href;
  await page.goto(url);
  const step = page.getByLabel("Edit the next step");
  const preview = page.locator("#text");
  const original = await preview.innerText();
  expect(original).toContain("then add a budget table.");
  const edit = "Review <draft> & confirm Friday.";
  await step.fill(edit);
  await expect(preview).toContainText(edit);
  await page.getByRole("button", { name: "Full" }).click();
  await expect(preview).toContainText("Recommended next action");
  await page.getByRole("button", { name: "Select handoff" }).click();
  expect(await page.evaluate(() => window.getSelection()?.toString())).toContain(
    edit,
  );

  const other = await context.newPage();
  await other.goto(url);
  await expect(other.locator("#text")).toHaveText(original);
  await expect(step).toHaveValue(edit);
  await step.fill("   ");
  await expect(preview).toContainText("Review open questions");
  await expect(preview).toContainText("Not recorded.");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(preview).toHaveText(original);
  await expect(page.getByRole("button", { name: "Concise" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});
