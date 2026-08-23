import { test, expect } from "@playwright/test"

// 이 스펙은 mock을 쓰지 않고 실제 백엔드가 http://localhost:8080에 떠 있어야 통과한다.
// 실행 절차: 1) todo-backend에서 `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`로 백엔드 기동
//           2) todo-frontend에서 `npm run test:e2e` 실행

test("A 계정의 Todo를 B 계정에서 접근하면 목록으로 리다이렉트된다", async ({ browser }) => {
  const password = "password123"

  const ctxA = await browser.newContext()
  const pageA = await ctxA.newPage()
  const emailA = `e2e-iso-a-${Date.now()}@example.com`

  await pageA.goto("/signup")
  await pageA.getByLabel("이메일").fill(emailA)
  await pageA.getByLabel("비밀번호", { exact: true }).fill(password)
  await pageA.getByLabel("비밀번호 확인").fill(password)
  await pageA.getByRole("button", { name: "회원가입" }).click()
  await pageA.waitForURL("**/login")

  await pageA.getByLabel("이메일").fill(emailA)
  await pageA.getByLabel("비밀번호").fill(password)
  await pageA.getByRole("button", { name: "로그인" }).click()
  await pageA.waitForURL("**/todos")

  await pageA.goto("/todos/new")
  const title = `E2E 격리 할 일 ${Date.now()}`
  await pageA.getByLabel("제목").fill(title)
  await pageA.getByRole("button", { name: "저장" }).click()
  await pageA.waitForURL("**/todos")

  await pageA.getByText(title, { exact: true }).click()
  await pageA.waitForURL(/\/todos\/\d+$/)
  const todoId = pageA.url().split("/").pop()

  const ctxB = await browser.newContext()
  const pageB = await ctxB.newPage()
  const emailB = `e2e-iso-b-${Date.now()}@example.com`

  await pageB.goto("/signup")
  await pageB.getByLabel("이메일").fill(emailB)
  await pageB.getByLabel("비밀번호", { exact: true }).fill(password)
  await pageB.getByLabel("비밀번호 확인").fill(password)
  await pageB.getByRole("button", { name: "회원가입" }).click()
  await pageB.waitForURL("**/login")

  await pageB.getByLabel("이메일").fill(emailB)
  await pageB.getByLabel("비밀번호").fill(password)
  await pageB.getByRole("button", { name: "로그인" }).click()
  await pageB.waitForURL("**/todos")

  await pageB.goto(`/todos/${todoId}`)
  await pageB.waitForURL("**/todos")
  await expect(pageB.getByText("요청하신 Todo를 찾을 수 없습니다.")).toBeVisible()
  await expect(pageB.getByText(title, { exact: true })).not.toBeVisible()

  await ctxA.close()
  await ctxB.close()
})
