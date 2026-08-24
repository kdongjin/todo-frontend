import { test, expect } from "@playwright/test"

// 이 스펙은 mock을 쓰지 않고 실제 백엔드가 http://localhost:8080에 떠 있어야 통과한다.
// 실행 절차: 1) todo-backend에서 `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev`로 백엔드 기동
//           2) todo-frontend에서 `npm run test:e2e` 실행

test("가입부터 로그아웃까지 전체 플로우", async ({ page }) => {
  const email = `e2e-full-${Date.now()}@example.com`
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

  await page.goto("/todos/new")
  const title = `E2E 할 일 ${Date.now()}`
  await page.getByLabel("제목").fill(title)
  await page.getByRole("button", { name: "저장" }).click()
  await page.waitForURL("**/todos")
  await expect(page.getByText(title, { exact: true })).toBeVisible()

  await page.getByText(title, { exact: true }).click()
  await page.waitForURL(/\/todos\/\d+$/)
  const newTitle = `${title} (수정)`
  await page.getByLabel("제목", { exact: true }).fill(newTitle)
  await page.getByRole("button", { name: "저장" }).click()
  await page.waitForURL("**/todos")
  await expect(page.getByText(newTitle, { exact: true })).toBeVisible()

  const checkbox = page.getByRole("checkbox", { name: "완료 상태 토글" })
  await checkbox.click()
  await expect(checkbox).toBeChecked()

  await page.getByRole("button", { name: "삭제" }).click()
  await page.getByRole("dialog").getByRole("button", { name: "삭제" }).click()
  await expect(page.getByText(newTitle, { exact: true })).not.toBeVisible()

  await page.getByRole("button", { name: "사용자 메뉴" }).click()
  await page.getByText("로그아웃").click()
  await page.waitForURL("**/login")

  const token = await page.evaluate(() => localStorage.getItem("todo_access_token"))
  expect(token).toBeNull()
})
