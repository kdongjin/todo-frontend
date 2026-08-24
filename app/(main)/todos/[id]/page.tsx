"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { TodoForm } from "@/components/todo/TodoForm"
import { useTodo } from "@/hooks/useTodo"
import { deleteTodo } from "@/lib/api/todo"
import { ApiError } from "@/lib/api/client"

function LoadingState() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="animate-spin text-muted-foreground" size={32} />
    </div>
  )
}

export default function TodoDetailPage() {
  const params = useParams<{ id: string }>()
  const todoId = Number(params.id)
  const router = useRouter()
  const queryClient = useQueryClient()
  const [deleteOpen, setDeleteOpen] = useState(false)

  const { data, isPending, isError, error } = useTodo(todoId)

  const isNotFound = isError && error instanceof ApiError && error.errorCode === "TODO_001"

  useEffect(() => {
    if (isNotFound) {
      router.replace("/todos?notice=todo-not-found")
    }
  }, [isNotFound, router])

  const deleteMutation = useMutation({
    mutationFn: () => deleteTodo(todoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] })
      router.push("/todos")
    },
  })

  const deleteError =
    deleteMutation.error instanceof ApiError
      ? deleteMutation.error.message
      : deleteMutation.isError
        ? "삭제에 실패했습니다."
        : null

  if (isPending) return <LoadingState />

  if (isNotFound) return null

  if (isError) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
        <p role="alert" className="text-sm text-destructive">
          Todo를 불러오는 중 오류가 발생했습니다.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Todo 편집</h1>
        <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="destructive" size="sm">
              <Trash2 />
              삭제
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Todo 삭제</DialogTitle>
              <DialogDescription>
                이 Todo를 삭제하시겠습니까? 삭제한 항목은 목록에서 더 이상 표시되지 않습니다.
              </DialogDescription>
            </DialogHeader>
            {deleteError && (
              <p role="alert" className="text-sm text-destructive">
                {deleteError}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDeleteOpen(false)}
                disabled={deleteMutation.isPending}
              >
                취소
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
              >
                <Loader2 className={deleteMutation.isPending ? "animate-spin" : "hidden"} />
                삭제
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <TodoForm mode="edit" todo={data} />
    </div>
  )
}
