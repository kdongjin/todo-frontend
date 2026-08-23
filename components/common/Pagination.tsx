"use client"

import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type PaginationProps = {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
}

type PageItem = number | "ellipsis"

function getPageRange(page: number, totalPages: number, delta = 1): PageItem[] {
  const pages = new Set<number>()
  pages.add(0)
  pages.add(totalPages - 1)
  for (let i = page - delta; i <= page + delta; i++) {
    if (i >= 0 && i < totalPages) pages.add(i)
  }

  const sorted = Array.from(pages).sort((a, b) => a - b)
  const result: PageItem[] = []
  sorted.forEach((p, idx) => {
    if (idx > 0 && p - sorted[idx - 1] > 1) {
      result.push("ellipsis")
    }
    result.push(p)
  })
  return result
}

export function Pagination({ page, totalPages, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null

  const items = getPageRange(page, totalPages)

  return (
    <nav aria-label="Pagination" className={cn("flex items-center gap-1", className)}>
      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="이전 페이지"
        disabled={page === 0}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft />
      </Button>

      {items.map((item, idx) =>
        item === "ellipsis" ? (
          <span
            key={`ellipsis-${idx}`}
            aria-hidden="true"
            className="flex size-7 items-center justify-center text-muted-foreground"
          >
            <MoreHorizontal className="size-3.5" />
          </span>
        ) : (
          <Button
            key={item}
            size="icon-sm"
            variant={item === page ? "default" : "ghost"}
            aria-current={item === page ? "page" : undefined}
            aria-label={`${item + 1} 페이지`}
            onClick={() => onPageChange(item)}
          >
            {item + 1}
          </Button>
        )
      )}

      <Button
        size="icon-sm"
        variant="ghost"
        aria-label="다음 페이지"
        disabled={page === totalPages - 1}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight />
      </Button>
    </nav>
  )
}
