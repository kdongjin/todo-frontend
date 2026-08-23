"use client"

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Pagination } from "@/components/common/Pagination"
import { TodoFilter } from "@/components/todo/TodoFilter"
import { TodoList } from "@/components/todo/TodoList"
import { useTodos } from "@/hooks/useTodos"
import type { TodoStatus } from "@/types/todo"

function isTodoStatus(value: string | null): value is TodoStatus {
  return value === "TODO" || value === "DONE"
}

export function TodosView() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const page = Number(searchParams.get("page") ?? "0") || 0
  const status: TodoStatus | "ALL" = isTodoStatus(searchParams.get("status"))
    ? (searchParams.get("status") as TodoStatus)
    : "ALL"
  const keyword = searchParams.get("keyword") ?? ""

  const query = useTodos({ page, status, keyword })

  function updateParams(next: { page?: number; status?: TodoStatus | "ALL"; keyword?: string }) {
    const params = new URLSearchParams(searchParams)

    if (next.status !== undefined) {
      if (next.status === "ALL") params.delete("status")
      else params.set("status", next.status)
      params.delete("page")
    }

    if (next.keyword !== undefined) {
      if (next.keyword === "") params.delete("keyword")
      else params.set("keyword", next.keyword)
      params.delete("page")
    }

    if (next.page !== undefined) {
      if (next.page === 0) params.delete("page")
      else params.set("page", String(next.page))
    }

    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold">Todo 목록</h1>
        <Button asChild size="sm">
          <Link href="/todos/new">
            <Plus />새 Todo
          </Link>
        </Button>
      </div>

      <TodoFilter
        status={status}
        keyword={keyword}
        onStatusChange={(next) => updateParams({ status: next })}
        onKeywordChange={(next) => updateParams({ keyword: next })}
      />

      <TodoList query={query} />

      <Pagination
        page={page}
        totalPages={query.data?.totalPages ?? 0}
        onPageChange={(next) => updateParams({ page: next })}
        className="justify-center pt-2"
      />
    </div>
  )
}
