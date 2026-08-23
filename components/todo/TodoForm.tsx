"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Controller, useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { TiptapEditor } from "@/components/editor/TiptapEditor"
import { createTodo, updateTodo } from "@/lib/api/todo"
import { ApiError } from "@/lib/api/client"
import { cn } from "@/lib/utils"
import { todoFormSchema, type TodoFormValues } from "@/lib/validation/todo"
import type { TodoResponse } from "@/types/todo"

type TodoFormProps =
  | { mode: "create"; todo?: undefined }
  | { mode: "edit"; todo: TodoResponse }

export function TodoForm({ mode, todo }: TodoFormProps) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TodoFormValues>({
    resolver: zodResolver(todoFormSchema),
    defaultValues:
      mode === "edit"
        ? {
            title: todo.title,
            content: todo.content,
            dueDate: todo.dueDate ?? "",
            status: todo.status,
          }
        : { title: "", content: null, dueDate: "", status: "TODO" },
  })

  const mutation = useMutation<TodoResponse, unknown, TodoFormValues>({
    mutationFn: (values) => {
      const dueDate = values.dueDate ? values.dueDate : null
      if (mode === "edit") {
        return updateTodo(todo.id, {
          title: values.title,
          status: values.status,
          content: values.content ?? null,
          dueDate,
        })
      }
      return createTodo({
        title: values.title,
        content: values.content ?? undefined,
        dueDate: dueDate ?? undefined,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["todos"] })
      if (mode === "edit") {
        queryClient.invalidateQueries({ queryKey: ["todo", todo.id] })
      }
      router.push("/todos")
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, message]) => {
            setError(field as keyof TodoFormValues, { message })
          })
        } else {
          setFormError(err.message)
        }
      } else {
        setFormError("요청 처리 중 오류가 발생했습니다.")
      }
    },
  })

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    mutation.mutate(values)
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">제목</Label>
        <Input
          id="title"
          type="text"
          maxLength={255}
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? "title-error" : undefined}
          {...register("title")}
        />
        {errors.title && (
          <p id="title-error" role="alert" className="text-sm text-destructive">
            {errors.title.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>본문</Label>
        <Controller
          name="content"
          control={control}
          render={({ field }) => (
            <TiptapEditor value={field.value ?? null} onChange={field.onChange} />
          )}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="dueDate">마감일</Label>
        <Input id="dueDate" type="date" className="w-fit" {...register("dueDate")} />
      </div>

      {mode === "edit" && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="status">상태</Label>
          <Controller
            name="status"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TODO">TODO</SelectItem>
                  <SelectItem value="DONE">DONE</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </div>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={mutation.isPending}>
          <Loader2 className={cn("animate-spin", !mutation.isPending && "hidden")} />
          저장
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push("/todos")}
          disabled={mutation.isPending}
        >
          취소
        </Button>
      </div>
    </form>
  )
}
