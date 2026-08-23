import Link from "next/link"
import { CalendarDays } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import type { TodoResponse } from "@/types/todo"

export type TodoItemProps = {
  todo: TodoResponse
}

export function TodoItem({ todo }: TodoItemProps) {
  return (
    <Link href={`/todos/${todo.id}`}>
      <Card className="transition-colors hover:bg-muted/50">
        <CardHeader className="grid-cols-[1fr_auto] grid-rows-1 items-center">
          <div className="flex min-w-0 flex-col gap-1.5">
            <CardTitle className="truncate">{todo.title}</CardTitle>
            {todo.dueDate && (
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" />
                {todo.dueDate}
              </p>
            )}
          </div>
          <Badge variant={todo.status === "DONE" ? "secondary" : "outline"}>
            {todo.status}
          </Badge>
        </CardHeader>
      </Card>
    </Link>
  )
}
