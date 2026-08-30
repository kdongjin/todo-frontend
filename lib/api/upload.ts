import { apiFetch } from "@/lib/api/client"
import type { UploadResponse } from "@/types/attachment"

export function uploadImage(file: File) {
  const formData = new FormData()
  formData.append("file", file)
  return apiFetch<UploadResponse>("/api/uploads/image", {
    method: "POST",
    body: formData,
  })
}

export async function deleteAttachment(attachmentId: number): Promise<void> {
  await apiFetch<null>(`/api/uploads/${attachmentId}`, { method: "DELETE" })
}
