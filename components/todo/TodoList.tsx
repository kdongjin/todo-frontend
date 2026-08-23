import type { UseQueryResult } from "@tanstack/react-query"
import Link from "next/link"
import { Loader2, ListTodo } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ApiError } from "@/lib/api/client"
import type { PageResponse } from "@/types/api"
import type { TodoResponse } from "@/types/todo"
import { TodoItem } from "@/components/todo/TodoItem"

export type TodoListProps = {
  query: UseQueryResult<PageResponse<TodoResponse>>
}

export function TodoList({ query }: TodoListProps) {
  if (query.isLoading) {
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
        <p className="text-sm">불러오는 중...</p>
      </div>
    )
  }

  if (query.isError) {
    const message =
      query.error instanceof ApiError ? query.error.message : "목록을 불러오지 못했습니다."
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <p className="text-sm text-destructive">{message}</p>
      </div>
    )
  }

  const content = query.data?.content ?? []

  if (content.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
        <ListTodo className="size-8" />
        <p className="text-sm">아직 등록한 Todo가 없어요.</p>
        <Button asChild size="sm">
          <Link href="/todos/new">새 Todo 작성하기</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      {content.map((todo) => (
        <TodoItem key={todo.id} todo={todo} />
      ))}
    </div>
  )
}
