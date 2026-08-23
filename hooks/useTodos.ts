import { useQuery } from "@tanstack/react-query"

import { getTodos } from "@/lib/api/todo"
import type { TodoStatus } from "@/types/todo"

export type TodoListParams = {
  page: number
  status: TodoStatus | "ALL"
  keyword: string
}

export function useTodos(params: TodoListParams) {
  return useQuery({
    queryKey: ["todos", params],
    queryFn: () =>
      getTodos({
        page: params.page,
        status: params.status === "ALL" ? undefined : params.status,
        keyword: params.keyword || undefined,
      }),
  })
}
