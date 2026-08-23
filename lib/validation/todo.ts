import type { JSONContent } from "@tiptap/react"
import { z } from "zod"

export const todoFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "제목을 입력하세요.")
    .max(255, "제목은 255자 이내여야 합니다."),
  content: z.custom<JSONContent | null>().nullable(),
  dueDate: z.string().nullable(),
  status: z.enum(["TODO", "DONE"]),
})

export type TodoFormValues = z.infer<typeof todoFormSchema>
