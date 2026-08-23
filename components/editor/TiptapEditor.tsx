"use client"

import { EditorContent, useEditor, type Editor, type JSONContent } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { Bold, Italic, List, ListOrdered } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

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
}

function ToolbarButton({ editor, isActiveName, Icon, label, action }: ToolbarButtonProps) {
  const isActive = editor.isActive(isActiveName)

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={isActive}
      className={cn(isActive && "bg-muted text-foreground")}
      onClick={action}
    >
      <Icon />
    </Button>
  )
}

export function TiptapEditor({ value, onChange, editable = true }: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [StarterKit],
    content: value ?? undefined,
    editable,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm dark:prose-invert max-w-none min-h-[10rem] px-3 py-2 focus:outline-none",
      },
    },
    onUpdate: ({ editor }) => onChange(editor.getJSON()),
  })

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
      </div>
      <EditorContent editor={editor} />
    </div>
  )
}
