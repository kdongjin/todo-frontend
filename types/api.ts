export type ErrorCode =
  | "COMMON_001"
  | "COMMON_002"
  | "COMMON_500"
  | "AUTH_001"
  | "AUTH_002"
  | "AUTH_003"
  | "AUTH_004"
  | "AUTH_005"
  | "AUTH_006"
  | "AUTH_007"
  | "TODO_001"
  | "TODO_002"
  | "FILE_001"
  | "FILE_002"
  | "FILE_003"
  | "FILE_004"

export type ApiResponse<T> = {
  success: boolean
  data: T | null
  message: string | null
  errorCode: string | null
}

export type ValidationErrorResponse = ApiResponse<Record<string, string>> & {
  success: false
  errorCode: "COMMON_001"
}

export type PageResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  hasNext: boolean
}
