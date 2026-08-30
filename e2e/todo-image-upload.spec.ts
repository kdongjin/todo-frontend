import { test, expect, type Page } from "@playwright/test"

const FAKE_ME = {
  id: 1,
  email: "user@example.com",
  name: "홍길동",
  provider: "LOCAL",
  createdAt: "2026-01-01T00:00:00Z",
}

// 1x1 투명 PNG
const PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
const PNG_BUFFER = Buffer.from(PNG_BASE64, "base64")

const UPLOAD_RESPONSE = {
  attachmentId: 1,
  url: "http://localhost:8080/uploads/mock-image.png",
  originalName: "photo.png",
  fileSize: PNG_BUFFER.byteLength,
}

function jwtWithFutureExp(): string {
  const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")
  const payload = Buffer.from(
    JSON.stringify({ sub: "1", exp: Math.floor(Date.now() / 1000) + 3600 }),
  ).toString("base64url")
  return `${header}.${payload}.signature`
}

/**
 * 브라우저 컨텍스트 안에서 이미지 파일이 담긴 실제 DragEvent("drop")/ClipboardEvent("paste")를
 * 만들어 .ProseMirror 요소에 직접 dispatch한다. Playwright의 dispatchEvent 헬퍼는 커스텀 이벤트
 * 타입을 일반 Event로만 합성해 ProseMirror의 handleDrop/handlePaste가 dataTransfer를 읽지 못하므로,
 * page.evaluate 안에서 진짜 DragEvent/ClipboardEvent 생성자를 사용한다.
 */
async function dispatchImageEvent(page: Page, type: "drop" | "paste") {
  const box = await page.locator(".ProseMirror").boundingBox()
  if (!box) throw new Error(".ProseMirror element not found")
  const clientX = box.x + box.width / 2
  const clientY = box.y + box.height / 2

  await page.evaluate(
    ({ base64, type, clientX, clientY }) => {
      const byteChars = atob(base64)
      const bytes = new Uint8Array(byteChars.length)
      for (let i = 0; i < byteChars.length; i++) bytes[i] = byteChars.charCodeAt(i)
      const file = new File([bytes], "photo.png", { type: "image/png" })
      const dataTransfer = new DataTransfer()
      dataTransfer.items.add(file)

      const target = document.querySelector(".ProseMirror")
      if (!target) throw new Error(".ProseMirror element not found")

      const event =
        type === "drop"
          ? new DragEvent("drop", { bubbles: true, cancelable: true, dataTransfer, clientX, clientY })
          : new ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dataTransfer })
      target.dispatchEvent(event)
    },
    { base64: PNG_BASE64, type, clientX, clientY },
  )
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

test("파일 선택으로 이미지를 업로드하면 본문에 표시된다", async ({ page }) => {
  await page.route("**/api/uploads/image", async (route) => {
    expect(route.request().method()).toBe("POST")
    await route.fulfill({
      status: 201,
      json: { success: true, data: UPLOAD_RESPONSE, message: null, errorCode: null },
    })
  })

  await page.goto("/todos/new")
  await page.locator('input[type="file"]').setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: PNG_BUFFER,
  })

  await expect(page.locator(`.ProseMirror img[src="${UPLOAD_RESPONSE.url}"]`)).toBeVisible()
})

test("드래그앤드롭으로 이미지를 업로드하면 본문에 표시된다", async ({ page }) => {
  await page.route("**/api/uploads/image", async (route) => {
    await route.fulfill({
      status: 201,
      json: { success: true, data: UPLOAD_RESPONSE, message: null, errorCode: null },
    })
  })

  await page.goto("/todos/new")
  await dispatchImageEvent(page, "drop")

  await expect(page.locator(`.ProseMirror img[src="${UPLOAD_RESPONSE.url}"]`)).toBeVisible()
})

test("붙여넣기로 이미지를 업로드하면 본문에 표시된다", async ({ page }) => {
  await page.route("**/api/uploads/image", async (route) => {
    await route.fulfill({
      status: 201,
      json: { success: true, data: UPLOAD_RESPONSE, message: null, errorCode: null },
    })
  })

  await page.goto("/todos/new")
  await page.locator(".ProseMirror").click()
  await dispatchImageEvent(page, "paste")

  await expect(page.locator(`.ProseMirror img[src="${UPLOAD_RESPONSE.url}"]`)).toBeVisible()
})

test("업로드 실패 시 에러 메시지가 노출되고 에디터는 정상 동작한다", async ({ page }) => {
  await page.route("**/api/uploads/image", async (route) => {
    await route.fulfill({
      status: 400,
      json: {
        success: false,
        data: null,
        message: "허용되지 않는 이미지 형식입니다.",
        errorCode: "FILE_002",
      },
    })
  })

  await page.goto("/todos/new")
  await page.locator('input[type="file"]').setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: PNG_BUFFER,
  })

  await expect(page.locator('p[role="alert"]')).toHaveText("허용되지 않는 이미지 형식입니다.")
  await expect(page.locator(".ProseMirror img")).toHaveCount(0)

  const editor = page.locator(".ProseMirror")
  await editor.click()
  await editor.pressSequentially("업로드 실패 후에도 입력 가능")
  await expect(editor).toContainText("업로드 실패 후에도 입력 가능")
})

test("클라이언트 검증 — 5MB 초과 파일은 요청 없이 즉시 거부된다", async ({ page }) => {
  let uploadCalled = false
  await page.route("**/api/uploads/image", async (route) => {
    uploadCalled = true
    await route.fulfill({
      status: 201,
      json: { success: true, data: UPLOAD_RESPONSE, message: null, errorCode: null },
    })
  })

  await page.goto("/todos/new")
  const oversized = Buffer.alloc(6 * 1024 * 1024)
  await page.locator('input[type="file"]').setInputFiles({
    name: "big.png",
    mimeType: "image/png",
    buffer: oversized,
  })

  await expect(page.locator('p[role="alert"]')).toHaveText("이미지 크기는 5MB를 초과할 수 없습니다.")
  expect(uploadCalled).toBe(false)
})
