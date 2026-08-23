import { test, expect } from "@playwright/test"

const FAKE_JWT =
  "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksInN1YiI6InRlc3QifQ.sig"

test("토큰 프래그먼트로 콜백 접속 시 저장 후 목록으로 이동", async ({ page }) => {
  await page.goto(`/oauth2/callback#token=${FAKE_JWT}`)
  await page.waitForURL("**/todos")

  const token = await page.evaluate(() => localStorage.getItem("todo_access_token"))
  expect(token).toBe(FAKE_JWT)

  const hash = await page.evaluate(() => location.hash)
  expect(hash).toBe("")
})

test("에러 프래그먼트로 콜백 접속 시 로그인 페이지로 이동하고 안내 메시지가 표시된다", async ({ page }) => {
  await page.goto("/oauth2/callback#error=AUTH_007")
  await page.waitForURL("**/login*")

  await expect(page.locator('p[role="alert"]')).toContainText("소셜 로그인")

  const hash = await page.evaluate(() => location.hash)
  expect(hash).toBe("")
})

test("Google 버튼 클릭 시 소셜 로그인 인가 URL로 이동이 시작된다", async ({ page }) => {
  await page.route("**/oauth2/authorization/google", (route) => route.abort())

  await page.goto("/login")

  const [request] = await Promise.all([
    page.waitForRequest("**/oauth2/authorization/google"),
    page.getByRole("button", { name: /Google/ }).click(),
  ])

  expect(request.url()).toContain("/oauth2/authorization/google")
})
