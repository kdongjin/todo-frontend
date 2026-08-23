import { useQuery } from "@tanstack/react-query"

import { getTodo } from "@/lib/api/todo"

export function useTodo(id: number) {
  return useQuery({
    queryKey: ["todo", id],
    queryFn: () => getTodo(id),
    retry: false,
  })
}
