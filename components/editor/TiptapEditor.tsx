"use client"

import { useRef, useState } from "react"
import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Image from "@tiptap/extension-image"
import { Bold, Italic, List, ListOrdered, ImagePlus, Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { uploadImage } from "@/lib/api/upload"
import { ApiError } from "@/lib/api/client"

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"]
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

type TiptapEditorProps = {
  value: JSONContent | null
  onChange: (json: JSONContent) => void
  editable?: boolean
}

type ToolbarButtonProps = {
  editor: Editor
  isActiveName: string
  Icon: typeof Bold
  label: string
  action: () => void
  disabled?: boolean
}

function ToolbarButton({ editor, isActiveName, Icon, label, action, disabled }: ToolbarButtonProps) {
  const isActive = editor.isActive(isActiveName)

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={isActive}
      disabled={disabled}
      className={cn(isActive && "bg-muted text-foreground")}
      onClick={action}
    >
      <Icon />
    </Button>
  )
}

function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "JPG, PNG, WEBP, GIF 이미지만 첨부할 수 있습니다."
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return "이미지 크기는 5MB를 초과할 수 없습니다."
  }
  return null
}

export function TiptapEditor({ value, onChange, editable = true }: TiptapEditorProps) {
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const editor = useEditor({
    extensions: [StarterKit, Image],
    content: value ?? undefined,
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm dark:prose-invert max-w-none min-h-[10rem] px-3 py-2 focus:outline-none",
      },
      handlePaste: (_view, event) => {
        const file = Array.from(event.clipboardData?.items ?? [])
          .find((item) => item.type.startsWith("image/"))
          ?.getAsFile()
        if (!file) return false
        event.preventDefault()
        void handleImageUpload(file)
        return true
      },
      handleDrop: (_view, event) => {
        const file = Array.from(event.dataTransfer?.files ?? []).find((f) => f.type.startsWith("image/"))
        if (!file) return false
        event.preventDefault()
        void handleImageUpload(file)
        return true
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
  })

  async function handleImageUpload(file: File) {
    const validationError = validateImageFile(file)
    if (validationError) {
      setUploadError(validationError)
      return
    }

    setUploadError(null)
    setIsUploading(true)
    try {
      const result = await uploadImage(file)
      editor?.chain().focus().setImage({ src: result.url }).run()
    } catch (error) {
      setUploadError(error instanceof ApiError ? error.message : "이미지 업로드에 실패했습니다.")
    } finally {
      setIsUploading(false)
    }
  }

  function handleFileInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (file) void handleImageUpload(file)
  }

  if (!editor) return null

  return (
    <div className="rounded-xl border border-border bg-background">
      <div className="flex items-center gap-1 border-b border-border px-2 py-1">
        <ToolbarButton
          editor={editor}
          isActiveName="bold"
          Icon={Bold}
          label="굵게"
          action={() => editor.chain().focus().toggleBold().run()}
        />
        <ToolbarButton
          editor={editor}
          isActiveName="italic"
          Icon={Italic}
          label="기울임"
          action={() => editor.chain().focus().toggleItalic().run()}
        />
        <ToolbarButton
          editor={editor}
          isActiveName="bulletList"
          Icon={List}
          label="글머리 목록"
          action={() => editor.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          editor={editor}
          isActiveName="orderedList"
          Icon={ListOrdered}
          label="번호 목록"
          action={() => editor.chain().focus().toggleOrderedList().run()}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="이미지 첨부"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          {isUploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(",")}
          className="hidden"
          onChange={handleFileInputChange}
        />
      </div>
      <EditorContent editor={editor} />
      {uploadError && (
        <p role="alert" className="border-t border-border px-3 py-2 text-sm text-destructive">
          {uploadError}
        </p>
      )}
    </div>
  )
}
