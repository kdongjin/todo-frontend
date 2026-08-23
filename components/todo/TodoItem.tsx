"use client"

import { useState } from "react"
import Link from "next/link"
import { CalendarDays, Trash2 } from "lucide-react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { motion, useReducedMotion } from "motion/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ApiError } from "@/lib/api/client"
import { deleteTodo, updateTodoStatus } from "@/lib/api/todo"
import type { PageResponse } from "@/types/api"
import type { TodoResponse, TodoStatus } from "@/types/todo"

export type TodoItemProps = {
  todo: TodoResponse
}

export function TodoItem({ todo }: TodoItemProps) {
  const queryClient = useQueryClient()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const reduced = useReducedMotion()

  const statusMutation = useMutation({
    mutationFn: (nextStatus: TodoStatus) => updateTodoStatus(todo.id, nextStatus),
    onSuccess: (updated) => {
      queryClient.setQueriesData<PageResponse<TodoResponse>>(
        { queryKey: ["todos"] },
        (old) =>
          old
            ? { ...old, content: old.content.map((t) => (t.id === updated.id ? updated : t)) }
            : old,
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteTodo(todo.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] })
      setDeleteOpen(false)
    },
  })

  const statusError =
    statusMutation.error instanceof ApiError
      ? statusMutation.error.message
      : statusMutation.isError
        ? "상태 변경에 실패했습니다."
        : null

  const deleteError =
    deleteMutation.error instanceof ApiError
      ? deleteMutation.error.message
      : deleteMutation.isError
        ? "삭제에 실패했습니다."
        : null

  return (
    <Card className="gap-1.5">
      <CardHeader className="grid-cols-[auto_1fr_auto_auto] grid-rows-1 items-center gap-3">
        <motion.span
          className="inline-flex"
          whileTap={{ scale: reduced ? 1 : 0.85 }}
          transition={{ type: "spring", stiffness: 500, damping: 20 }}
        >
          <Checkbox
            checked={todo.status === "DONE"}
            disabled={statusMutation.isPending}
            onCheckedChange={() =>
              statusMutation.mutate(todo.status === "DONE" ? "TODO" : "DONE")
            }
            aria-label="완료 상태 토글"
          />
        </motion.span>
        <Link href={`/todos/${todo.id}`} className="min-w-0 rounded-sm outline-none">
          <div className="flex min-w-0 flex-col gap-1.5">
            <CardTitle className="truncate">{todo.title}</CardTitle>
            {todo.dueDate && (
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <CalendarDays className="size-3.5" />
                {todo.dueDate}
              </p>
            )}
          </div>
        </Link>
        <Badge variant={todo.status === "DONE" ? "secondary" : "outline"}>
          {todo.status}
        </Badge>
        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label="삭제">
              <Trash2 />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Todo 삭제</DialogTitle>
              <DialogDescription>이 작업은 되돌릴 수 없습니다.</DialogDescription>
            </DialogHeader>
            {deleteError && (
              <p role="alert" className="text-sm text-destructive">
                {deleteError}
              </p>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDeleteOpen(false)}
                disabled={deleteMutation.isPending}
              >
                취소
              </Button>
              <Button
                variant="destructive"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
              >
                삭제
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      {statusError && (
        <p role="alert" className="px-6 text-xs text-destructive">
          {statusError}
        </p>
      )}
    </Card>
  )
}
