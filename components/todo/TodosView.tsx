"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Plus } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"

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
  const reduced = useReducedMotion()

  const page = Number(searchParams.get("page") ?? "0") || 0
  const status: TodoStatus | "ALL" = isTodoStatus(searchParams.get("status"))
    ? (searchParams.get("status") as TodoStatus)
    : "ALL"
  const keyword = searchParams.get("keyword") ?? ""

  const notice = searchParams.get("notice")
  const [showNotFoundNotice, setShowNotFoundNotice] = useState(notice === "todo-not-found")

  useEffect(() => {
    if (!notice) return
    const params = new URLSearchParams(searchParams)
    params.delete("notice")
    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- notice가 사라진 뒤 재실행되지 않도록 최초 마운트 시 1회만 URL을 정리한다.
  }, [])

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
      {showNotFoundNotice && (
        <div
          role="alert"
          className="rounded-lg border border-border bg-muted px-3 py-2 text-sm text-muted-foreground"
        >
          요청하신 Todo를 찾을 수 없습니다.
          <button
            type="button"
            onClick={() => setShowNotFoundNotice(false)}
            className="ml-2 underline underline-offset-4 hover:text-foreground"
          >
            닫기
          </button>
        </div>
      )}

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

      <AnimatePresence mode="wait">
        <motion.div
          key={page}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.12 }}
        >
          <TodoList query={query} />
        </motion.div>
      </AnimatePresence>

      <Pagination
        page={page}
        totalPages={query.data?.totalPages ?? 0}
        onPageChange={(next) => updateParams({ page: next })}
        className="justify-center pt-2"
      />
    </div>
  )
}
