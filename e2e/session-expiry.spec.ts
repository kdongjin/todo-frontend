import { test, expect } from "@playwright/test"

// 이 스펙은 mock을 쓰지 않고 실제 백엔드가 http://localhost:8080에 떠 있어야 통과한다.
// 실행 절차: 1) todo-backend에서 `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`로 백엔드 기동
//           2) todo-frontend에서 `npm run test:e2e` 실행

function jwtWithFutureExp(): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")
  const payload = Buffer.from(
    JSON.stringify({ sub: "1", exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString("base64url")
  return `${header}.${payload}.signature`
}

test("만료(서명 불일치) 토큰으로 API 호출 시 토큰이 삭제되고 로그인 페이지로 이동한다", async ({ page }) => {
  const email = `e2e-exp-${Date.now()}@example.com`
  const password = "password123"

  await page.goto("/signup")
  await page.getByLabel("이메일").fill(email)
  await page.getByLabel("비밀번호", { exact: true }).fill(password)
  await page.getByLabel("비밀번호 확인").fill(password)
  await page.getByRole("button", { name: "회원가입" }).click()
  await page.waitForURL("**/login")

  await page.getByLabel("이메일").fill(email)
  await page.getByLabel("비밀번호").fill(password)
  await page.getByRole("button", { name: "로그인" }).click()
  await page.waitForURL("**/todos")

  // 클라이언트 사이드 exp 검사는 통과하지만 서명이 없어 실 백엔드에서는 반드시 401이 되는 토큰으로 교체한다.
  await page.evaluate((t) => localStorage.setItem("todo_access_token", t), jwtWithFutureExp())

  await page.goto("/todos")
  await page.waitForURL("**/login")

  const token = await page.evaluate(() => localStorage.getItem("todo_access_token"))
  expect(token).toBeNull()
})
