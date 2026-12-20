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
