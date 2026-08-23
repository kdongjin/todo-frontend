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

function makeTodos(count: number): MockTodo[] {
  return Array.from({ length: count }, (_, i) => {
    const id = i + 1
    return {
      id,
      title: `할 일 ${id}`,
      content: null,
      status: "TODO" as const,
      dueDate: null,
      createdAt: `2026-01-${String(id).padStart(2, "0")}T00:00:00Z`,
      updatedAt: `2026-01-${String(id).padStart(2, "0")}T00:00:00Z`,
    }
  })
}

function jwtWithFutureExp(): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")
  const payload = Buffer.from(
    JSON.stringify({ sub: "1", exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString("base64url")
  return `${header}.${payload}.signature`
}

async function mockTodoApis(page: Page, store: MockTodo[]) {
  await page.route("**/api/todos*", async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (req.method() !== "GET") {
      await route.fallback()
      return
    }

    const pageParam = Number(url.searchParams.get("page") ?? "0")
    const size = Number(url.searchParams.get("size") ?? "10")
    const content = store.slice(pageParam * size, pageParam * size + size)
    const totalPages = store.length === 0 ? 0 : Math.max(1, Math.ceil(store.length / size))

    await route.fulfill({
      json: {
        success: true,
        data: {
          content,
          page: pageParam,
          size,
          totalElements: store.length,
          totalPages,
          hasNext: pageParam < totalPages - 1,
        },
        message: null,
        errorCode: null,
      },
    })
  })

  await page.route("**/api/todos/*/status", async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    const id = Number(url.pathname.split("/")[url.pathname.split("/").length - 2])
    const todo = store.find((t) => t.id === id)

    if (!todo) {
      await route.fulfill({
        status: 404,
        json: { success: false, data: null, message: "Todo를 찾을 수 없습니다.", errorCode: "TODO_001" },
      })
      return
    }

    const body = JSON.parse(req.postData() ?? "{}")
    todo.status = body.status
    todo.updatedAt = new Date().toISOString()
    await route.fulfill({
      json: { success: true, data: todo, message: null, errorCode: null },
    })
  })

  await page.route("**/api/todos/*", async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    const id = Number(url.pathname.split("/").pop())
    const method = req.method()
    const index = store.findIndex((t) => t.id === id)

    if (method === "DELETE") {
      if (index === -1) {
        await route.fulfill({
          status: 404,
          json: { success: false, data: null, message: "Todo를 찾을 수 없습니다.", errorCode: "TODO_001" },
        })
        return
      }
      store.splice(index, 1)
      await route.fulfill({
        json: { success: true, data: null, message: null, errorCode: null },
      })
      return
    }

    await route.continue()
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

test("체크박스 토글 시 상태가 변경되고 페이지가 유지된 채로 목록이 갱신된다", async ({ page }) => {
  const store = makeTodos(3)
  await mockTodoApis(page, store)

  await page.goto("/todos")
  await expect(page.getByText("할 일 1", { exact: true })).toBeVisible()

  const checkbox = page.getByRole("checkbox", { name: "완료 상태 토글" }).first()

  await checkbox.click()
  await expect(checkbox).toBeChecked()
  expect(store.find((t) => t.id === 1)?.status).toBe("DONE")

  await expect(page).toHaveURL(/\/todos(\?.*)?$/)
})

test("같은 항목을 빠르게 두 번 클릭해도 최종 상태가 의도대로 유지된다", async ({ page }) => {
  const store = makeTodos(1)
  await mockTodoApis(page, store)

  await page.goto("/todos")
  const checkbox = page.getByRole("checkbox", { name: "완료 상태 토글" })

  await checkbox.click()
  await checkbox.click()

  await expect(checkbox).not.toBeChecked()
  expect(store.find((t) => t.id === 1)?.status).toBe("TODO")
})

test("삭제 확인 후 목록에서 사라지고 새로고침 후에도 사라진 상태가 유지된다", async ({ page }) => {
  const store = makeTodos(2)
  await mockTodoApis(page, store)

  await page.goto("/todos")
  await expect(page.getByText("할 일 1", { exact: true })).toBeVisible()

  await page.getByRole("button", { name: "삭제" }).first().click()
  await page.getByRole("dialog").getByRole("button", { name: "삭제" }).click()

  await expect(page.getByText("할 일 1", { exact: true })).not.toBeVisible()
  expect(store.some((t) => t.id === 1)).toBe(false)

  await page.reload()
  await expect(page.getByText("할 일 1", { exact: true })).not.toBeVisible()
  await expect(page.getByText("할 일 2", { exact: true })).toBeVisible()
})

test("삭제된 항목이 totalElements 감소에 반영된다", async ({ page }) => {
  const store = makeTodos(2)
  await mockTodoApis(page, store)

  let lastTotalElements: number | undefined
  page.on("response", async (response) => {
    if (response.url().includes("/api/todos") && response.request().method() === "GET") {
      const json = await response.json().catch(() => null)
      if (json?.data?.totalElements !== undefined) {
        lastTotalElements = json.data.totalElements
      }
    }
  })

  await page.goto("/todos")
  await expect(page.getByText("할 일 1", { exact: true })).toBeVisible()
  expect(lastTotalElements).toBe(2)

  await page.getByRole("button", { name: "삭제" }).first().click()
  await page.getByRole("dialog").getByRole("button", { name: "삭제" }).click()

  await expect(page.getByText("할 일 1", { exact: true })).not.toBeVisible()
  await expect.poll(() => lastTotalElements).toBe(1)
})
