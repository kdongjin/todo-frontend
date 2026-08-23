export type AuthProvider = "LOCAL" | "GOOGLE" | "KAKAO"

export interface UserResponse {
  id: number
  email: string
  name: string | null
  provider: AuthProvider
  createdAt: string
}

export type LoginUser = Omit<UserResponse, "createdAt">
