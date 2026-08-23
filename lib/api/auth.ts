import { apiFetch } from "@/lib/api/client"
import type { LoginUser, UserResponse } from "@/types/user"

export interface SignupPayload {
  email: string
  password: string
  name?: string
}

export function signup(payload: SignupPayload) {
  return apiFetch<UserResponse>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export interface LoginPayload {
  email: string
  password: string
}

export interface LoginResult {
  accessToken: string
  tokenType: string
  expiresIn: number
  user: LoginUser
}

export function login(payload: LoginPayload) {
  return apiFetch<LoginResult>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function getMe() {
  return apiFetch<UserResponse>("/api/auth/me")
}
