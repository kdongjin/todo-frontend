"use client"

import { useEffect, useState } from "react"
import { Search } from "lucide-react"

import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useDebouncedValue } from "@/hooks/useDebouncedValue"
import type { TodoStatus } from "@/types/todo"

export type TodoFilterProps = {
  status: TodoStatus | "ALL"
  keyword: string
  onStatusChange: (status: TodoStatus | "ALL") => void
  onKeywordChange: (keyword: string) => void
}

export function TodoFilter({ status, keyword, onStatusChange, onKeywordChange }: TodoFilterProps) {
  const [draft, setDraft] = useState(keyword)
  const debouncedDraft = useDebouncedValue(draft, 300)

  useEffect(() => {
    onKeywordChange(debouncedDraft)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedDraft])

  useEffect(() => {
    // URL 뒤로가기 등 외부에서 keyword가 바뀌면 인풋 표시값을 동기화한다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraft(keyword)
  }, [keyword])

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Select value={status} onValueChange={(value) => onStatusChange(value as TodoStatus | "ALL")}>
        <SelectTrigger className="w-full sm:w-32" aria-label="상태 필터">
          <SelectValue placeholder="전체" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">전체</SelectItem>
          <SelectItem value="TODO">TODO</SelectItem>
          <SelectItem value="DONE">DONE</SelectItem>
        </SelectContent>
      </Select>

      <div className="relative flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="제목 검색"
          aria-label="제목 검색"
          className="pl-8"
        />
      </div>
    </div>
  )
}
