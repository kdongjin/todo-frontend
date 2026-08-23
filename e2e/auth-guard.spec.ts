import { test, expect } from "@playwright/test"

test("토큰 없이 /todos 접속 시 로그인 페이지로 리다이렉트된다", async ({ page }) => {
  await page.goto("/todos")
  await page.waitForURL("**/login")
})

test("리다이렉트 전에 Todo 목록 콘텐츠가 노출되지 않는다", async ({ page }) => {
  await page.goto("/todos")
  await expect(page.getByText("Todo 목록 (구현 예정)")).toHaveCount(0)
  await page.waitForURL("**/login")
})

test("위조 토큰으로 /todos 접속 시 토큰이 삭제되고 로그인 페이지로 이동한다(루프 없음)", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("todo_access_token", "not-a-jwt"))
  await page.goto("/todos")
  await page.waitForURL("**/login")

  const token = await page.evaluate(() => localStorage.getItem("todo_access_token"))
  expect(token).toBeNull()
})
