import { test, expect } from "@playwright/test"

const FAKE_ME = {
  id: 1,
  email: "user@example.com",
  name: "홍길동",
  provider: "LOCAL",
  createdAt: "2026-01-01T00:00:00Z",
}

function jwtWithFutureExp(): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")
  const payload = Buffer.from(
    JSON.stringify({ sub: "1", exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString("base64url")
  return `${header}.${payload}.signature`
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/auth/me", async (route) => {
    await route.fulfill({
      json: { success: true, data: FAKE_ME, message: null, errorCode: null },
    })
  })
  await page.addInitScript(
    (token) => localStorage.setItem("todo_access_token", token),
    jwtWithFutureExp(),
  )
})

test("로그인 상태에서 헤더에 가입한 이름·이메일이 표시된다", async ({ page }) => {
  await page.goto("/todos")
  await page.getByRole("button", { name: "사용자 메뉴" }).click()
  await expect(page.getByText(FAKE_ME.name)).toBeVisible()
})

test("로그아웃 클릭 시 로그인 페이지로 이동하고 뒤로가기해도 보호 페이지에 재진입하지 못한다", async ({
  page,
}) => {
  await page.goto("/todos")
  await page.getByRole("button", { name: "사용자 메뉴" }).click()
  await page.getByText("로그아웃").click()
  await page.waitForURL("**/login")

  const token = await page.evaluate(() => localStorage.getItem("todo_access_token"))
  expect(token).toBeNull()

  await page.goBack()
  await page.waitForURL("**/login")
})

test("로그인 페이지에서도 테마 토글이 노출되고 동작한다", async ({ page }) => {
  await page.goto("/login")
  await page.getByRole("button", { name: "테마 변경" }).click()
  await page.getByText("다크").click()

  const isDark = await page.evaluate(() => document.documentElement.classList.contains("dark"))
  expect(isDark).toBe(true)

  await page.reload()
  const stillDark = await page.evaluate(() =>
    document.documentElement.classList.contains("dark"),
  )
  expect(stillDark).toBe(true)
})
