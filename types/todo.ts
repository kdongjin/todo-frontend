export type TodoStatus = "TODO" | "DONE"

export interface TodoResponse {
  id: number
  title: string
  content: Record<string, unknown> | null
  status: TodoStatus
  dueDate: string | null
  createdAt: string
  updatedAt: string
}
