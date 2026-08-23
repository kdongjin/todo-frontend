import { TodoForm } from "@/components/todo/TodoForm"

export default function NewTodoPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-6">
      <h1 className="text-lg font-semibold">새 Todo</h1>
      <TodoForm mode="create" />
    </div>
  )
}
