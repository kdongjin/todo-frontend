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
  content: Record<string, unknown> | null
  status: "TODO" | "DONE"
  dueDate: string | null
  createdAt: string
  updatedAt: string
}

const CONTENT_WITH_FORMATTING = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", marks: [{ type: "bold" }], text: "우유 사기" }],
    },
    {
      type: "bulletList",
      content: [
        {
          type: "listItem",
          content: [{ type: "paragraph", content: [{ type: "text", text: "계란 사기" }] }],
        },
      ],
    },
  ],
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

    if (req.method() === "POST") {
      const body = JSON.parse(req.postData() ?? "{}")
      const id = store.length ? Math.max(...store.map((t) => t.id)) + 1 : 1
      const now = new Date().toISOString()
      const created: MockTodo = {
        id,
        title: body.title,
        content: body.content ?? null,
        status: "TODO",
        dueDate: body.dueDate ?? null,
        createdAt: now,
        updatedAt: now,
      }
      store.push(created)
      await route.fulfill({
        status: 201,
        json: { success: true, data: created, message: null, errorCode: null },
      })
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

  await page.route("**/api/todos/*", async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    const id = Number(url.pathname.split("/").pop())
    const method = req.method()
    const todo = store.find((t) => t.id === id)

    if (method === "GET") {
      if (!todo) {
        await route.fulfill({
          status: 404,
          json: {
            success: false,
            data: null,
            message: "Todo를 찾을 수 없습니다.",
            errorCode: "TODO_001",
          },
        })
        return
      }
      await route.fulfill({
        json: { success: true, data: todo, message: null, errorCode: null },
      })
      return
    }

    if (method === "PUT") {
      if (!todo) {
        await route.fulfill({
          status: 404,
          json: {
            success: false,
            data: null,
            message: "Todo를 찾을 수 없습니다.",
            errorCode: "TODO_001",
          },
        })
        return
      }
      const body = JSON.parse(req.postData() ?? "{}")
      todo.title = body.title
      todo.status = body.status
      todo.content = body.content ?? null
      todo.dueDate = body.dueDate ?? null
      todo.updatedAt = new Date().toISOString()
      await route.fulfill({
        json: { success: true, data: todo, message: null, errorCode: null },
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

test("제목 + Tiptap 본문(굵게/목록)을 작성해 저장하면 목록에 표시된다", async ({ page }) => {
  const store: MockTodo[] = []
  await mockTodoApis(page, store)

  await page.goto("/todos/new")
  await page.getByLabel("제목").fill("장보기")

  const editor = page.locator(".ProseMirror")
  await editor.click()
  await editor.pressSequentially("우유 사기")
  await page.keyboard.press("Control+A")
  await page.getByRole("button", { name: "굵게" }).click()
  await page.keyboard.press("End")
  await page.keyboard.press("Enter")
  await page.getByRole("button", { name: "글머리 목록" }).click()
  await editor.pressSequentially("계란 사기")

  await page.getByRole("button", { name: "저장" }).click()
  await page.waitForURL("**/todos")

  await expect(page.getByText("장보기", { exact: true })).toBeVisible()
  expect(store).toHaveLength(1)
  expect(store[0].title).toBe("장보기")
})

test("상세 진입 시 저장한 본문 서식이 그대로 복원된다", async ({ page }) => {
  const store: MockTodo[] = [
    {
      id: 1,
      title: "장보기",
      content: CONTENT_WITH_FORMATTING,
      status: "TODO",
      dueDate: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  ]
  await mockTodoApis(page, store)

  await page.goto("/todos/1")

  await expect(page.locator(".ProseMirror strong", { hasText: "우유 사기" })).toBeVisible()
  await expect(page.locator(".ProseMirror li", { hasText: "계란 사기" })).toBeVisible()
})

test("수정 후 저장하면 목록에 변경 내용이 반영된다", async ({ page }) => {
  const store: MockTodo[] = [
    {
      id: 1,
      title: "원래 제목",
      content: null,
      status: "TODO",
      dueDate: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  ]
  await mockTodoApis(page, store)

  await page.goto("/todos/1")
  await page.getByLabel("제목").fill("수정된 제목")
  await page.getByRole("button", { name: "저장" }).click()
  await page.waitForURL("**/todos")

  await expect(page.getByText("수정된 제목", { exact: true })).toBeVisible()
  await expect(page.getByText("원래 제목", { exact: true })).not.toBeVisible()
})

test("제목 미입력 시 저장이 차단된다", async ({ page }) => {
  const store: MockTodo[] = []
  await mockTodoApis(page, store)

  await page.goto("/todos/new")
  await page.getByRole("button", { name: "저장" }).click()

  await expect(page.getByText("제목을 입력하세요.")).toBeVisible()
  await expect(page).toHaveURL(/\/todos\/new$/)
  expect(store).toHaveLength(0)
})

test("존재하지 않는 Todo 접속 시 목록으로 이동하고 안내 메시지가 노출된다", async ({ page }) => {
  const store: MockTodo[] = []
  await mockTodoApis(page, store)

  await page.goto("/todos/999999")
  await page.waitForURL("**/todos")

  await expect(page.getByText("요청하신 Todo를 찾을 수 없습니다.")).toBeVisible()
  await expect(page).toHaveURL(/\/todos$/)
})
