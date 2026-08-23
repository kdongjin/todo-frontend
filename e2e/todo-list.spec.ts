import { test, expect, type Page, type Route } from "@playwright/test"

const FAKE_ME = {
  id: 1,
  email: "user@example.com",
  name: "홍길동",
  provider: "LOCAL",
  createdAt: "2026-01-01T00:00:00Z",
}

type MockTodo = {
  id: number
  title: string
  content: null
  status: "TODO" | "DONE"
  dueDate: string | null
  createdAt: string
  updatedAt: string
}

const ALL_TODOS: MockTodo[] = Array.from({ length: 12 }, (_, i) => {
  const id = i + 1
  return {
    id,
    title: id === 5 ? "Apple 마감 확인" : `할 일 ${id}`,
    content: null,
    status: id % 3 === 0 ? "DONE" : "TODO",
    dueDate: null,
    createdAt: `2026-01-${String(id).padStart(2, "0")}T00:00:00Z`,
    updatedAt: `2026-01-${String(id).padStart(2, "0")}T00:00:00Z`,
  }
})

function jwtWithFutureExp(): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")
  const payload = Buffer.from(
    JSON.stringify({ sub: "1", exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString("base64url")
  return `${header}.${payload}.signature`
}

async function mockTodosApi(page: Page, source: MockTodo[] = ALL_TODOS) {
  await page.route("**/api/todos*", async (route: Route) => {
    const url = new URL(route.request().url())
    const pageParam = Number(url.searchParams.get("page") ?? "0")
    const size = Number(url.searchParams.get("size") ?? "10")
    const status = url.searchParams.get("status")
    const keyword = url.searchParams.get("keyword")

    let filtered = source
    if (status) filtered = filtered.filter((t) => t.status === status)
    if (keyword) {
      const lower = keyword.toLowerCase()
      filtered = filtered.filter((t) => t.title.toLowerCase().includes(lower))
    }

    const totalElements = filtered.length
    const totalPages = Math.max(1, Math.ceil(totalElements / size))
    const content = filtered.slice(pageParam * size, pageParam * size + size)

    await route.fulfill({
      json: {
        success: true,
        data: {
          content,
          page: pageParam,
          size,
          totalElements,
          totalPages: totalElements === 0 ? 0 : totalPages,
          hasNext: pageParam < totalPages - 1,
        },
        message: null,
        errorCode: null,
      },
    })
  })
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

test("Todo 12건 생성 시 목록에 10건만 표시되고 2페이지가 존재한다", async ({ page }) => {
  await mockTodosApi(page)
  await page.goto("/todos")

  await expect(page.getByText("할 일 1", { exact: true })).toBeVisible()
  const cards = page.locator("a[href^='/todos/']:not([href='/todos/new'])")
  await expect(cards).toHaveCount(10)

  await expect(page.getByRole("button", { name: "2 페이지" })).toBeVisible()
})

test("2페이지 이동 시 나머지 2건이 표시되고 aria-current가 부여된다", async ({ page }) => {
  await mockTodosApi(page)
  await page.goto("/todos")

  await page.getByRole("button", { name: "2 페이지" }).click()
  await page.waitForURL("**/todos?page=1")

  const cards = page.locator("a[href^='/todos/']:not([href='/todos/new'])")
  await expect(cards).toHaveCount(2)
  await expect(page.getByRole("button", { name: "2 페이지" })).toHaveAttribute(
    "aria-current",
    "page",
  )
})

test("상태 필터 DONE 선택 시 완료 항목만 표시된다", async ({ page }) => {
  await mockTodosApi(page)
  await page.goto("/todos")

  await page.getByRole("combobox", { name: "상태 필터" }).click()
  await page.getByRole("option", { name: "DONE" }).click()
  await page.waitForURL("**/todos?status=DONE")

  const cards = page.locator("a[href^='/todos/']:not([href='/todos/new'])")
  await expect(cards).toHaveCount(4)
  for (const badgeText of await page.getByText("DONE", { exact: true }).allTextContents()) {
    expect(badgeText).toBe("DONE")
  }
})

test("검색어 입력 시 대소문자를 구분하지 않고 매칭 항목만 표시된다", async ({ page }) => {
  await mockTodosApi(page)
  await page.goto("/todos")

  await page.getByRole("textbox", { name: "제목 검색" }).fill("apple")
  await page.waitForURL("**/todos?keyword=apple")

  const cards = page.locator("a[href^='/todos/']:not([href='/todos/new'])")
  await expect(cards).toHaveCount(1)
  await expect(page.getByText("Apple 마감 확인")).toBeVisible()
})

test("Todo가 없는 계정에서 빈 상태 UI가 렌더된다", async ({ page }) => {
  await mockTodosApi(page, [])
  await page.goto("/todos")

  await expect(page.getByText("아직 등록한 Todo가 없어요.")).toBeVisible()
  await expect(page.getByRole("link", { name: "새 Todo 작성하기" })).toBeVisible()
})
