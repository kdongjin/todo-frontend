import { Suspense } from "react"
import { Loader2 } from "lucide-react"

import { TodosView } from "@/components/todo/TodosView"

function TodosFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Loader2 className="animate-spin text-muted-foreground" size={32} />
    </div>
  )
}

export default function TodosPage() {
  return (
    <Suspense fallback={<TodosFallback />}>
      <TodosView />
    </Suspense>
  )
}
