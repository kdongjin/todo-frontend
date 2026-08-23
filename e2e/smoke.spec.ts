import { test, expect } from "@playwright/test"

test("루트 페이지가 렌더 오류 없이 로드된다", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("body")).toBeVisible()
})
