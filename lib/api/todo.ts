import { apiFetch } from "@/lib/api/client"
import type { PageResponse } from "@/types/api"
import type { TodoResponse, TodoStatus } from "@/types/todo"

export interface GetTodosParams {
  page?: number
  status?: TodoStatus
  keyword?: string
}

export function getTodos(params: GetTodosParams = {}) {
  const qs = new URLSearchParams()
  if (params.page !== undefined) qs.set("page", String(params.page))
  if (params.status) qs.set("status", params.status)
  if (params.keyword) qs.set("keyword", params.keyword)
  const query = qs.toString()
  return apiFetch<PageResponse<TodoResponse>>(`/api/todos${query ? `?${query}` : ""}`)
}

export function getTodo(id: number) {
  return apiFetch<TodoResponse>(`/api/todos/${id}`)
}

export interface CreateTodoPayload {
  title: string
  content?: Record<string, unknown>
  dueDate?: string
}

export function createTodo(payload: CreateTodoPayload) {
  return apiFetch<TodoResponse>("/api/todos", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export interface UpdateTodoPayload {
  title: string
  status: TodoStatus
  content: Record<string, unknown> | null
  dueDate: string | null
}

export function updateTodo(id: number, payload: UpdateTodoPayload) {
  return apiFetch<TodoResponse>(`/api/todos/${id}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  })
}

export function updateTodoStatus(id: number, status: TodoStatus) {
  return apiFetch<TodoResponse>(`/api/todos/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  })
}

export async function deleteTodo(id: number): Promise<void> {
  await apiFetch<null>(`/api/todos/${id}`, { method: "DELETE" })
}
