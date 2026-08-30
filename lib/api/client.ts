import { getToken, removeToken } from "@/lib/auth/token"
import type { ApiResponse } from "@/types/api"

const AUTH_FREE_PATHS = ["/login", "/signup"]

export class ApiError extends Error {
  errorCode: string
  fieldErrors?: Record<string, string>

  constructor(message: string, errorCode: string, fieldErrors?: Record<string, string>) {
    super(message)
    this.name = "ApiError"
    this.errorCode = errorCode
    this.fieldErrors = fieldErrors
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const isFormData = options.body instanceof FormData
  const headers: HeadersInit = {
    // FormData는 브라우저가 boundary를 포함해 Content-Type을 자동 설정하므로 직접 지정하지 않는다.
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  }

  const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (res.status === 401) {
    removeToken()
    if (typeof window !== "undefined" && !AUTH_FREE_PATHS.includes(window.location.pathname)) {
      window.location.href = "/login"
    }
  }

  const body: ApiResponse<T> = await res.json()

  if (!body.success) {
    const fieldErrors =
      body.errorCode === "COMMON_001" ? (body.data as unknown as Record<string, string>) : undefined
    throw new ApiError(body.message ?? "요청에 실패했습니다.", body.errorCode ?? "COMMON_500", fieldErrors)
  }

  return body.data as T
}
