'use client'

import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import {
  Bold, Italic, Underline as UnderlineIcon, Strikethrough,
  Heading1, Heading2, Heading3,
  List, ListOrdered,
  AlignLeft, AlignCenter, AlignRight,
  IndentIncrease, Quote, Link as LinkIcon,
  Undo, Redo,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface RichTextEditorProps {
  content: string
  onChange: (html: string) => void
  placeholder?: string
}

export function RichTextEditor({ content, onChange, placeholder = 'Commencez à rédiger votre note...' }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
      }),
      Underline,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { class: 'text-[#c8202f] underline hover:text-[#a31724]' },
      }),
      Placeholder.configure({ placeholder }),
    ],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none min-h-[200px] px-4 py-3',
      },
    },
  })

  if (!editor) return null

  const ToolbarButton = ({
    onClick,
    isActive,
    icon: Icon,
    title,
  }: {
    onClick: () => void
    isActive?: boolean
    icon: React.ComponentType<{ className?: string }>
    title: string
  }) => (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={cn(
        'flex size-8 items-center justify-center rounded-md text-muted-foreground transition-all duration-150',
        isActive
          ? 'bg-[#c8202f]/10 text-[#c8202f]'
          : 'hover:bg-muted hover:text-foreground',
      )}
    >
      <Icon className="size-4" />
    </button>
  )

  return (
    <div className="overflow-hidden rounded-lg border border-border bg-background">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/30 px-2 py-1.5">
        {/* Text formatting */}
        <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} icon={Bold} title="Gras" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} icon={Italic} title="Italique" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive('underline')} icon={UnderlineIcon} title="Souligné" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive('strike')} icon={Strikethrough} title="Barré" />

        <div className="mx-1 h-5 w-px bg-border" />

        {/* Headings */}
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} isActive={editor.isActive('heading', { level: 1 })} icon={Heading1} title="Titre 1" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })} icon={Heading2} title="Titre 2" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} isActive={editor.isActive('heading', { level: 3 })} icon={Heading3} title="Titre 3" />

        <div className="mx-1 h-5 w-px bg-border" />

        {/* Lists */}
        <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive('bulletList')} icon={List} title="Liste à puces" />
        <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive('orderedList')} icon={ListOrdered} title="Liste numérotée" />

        <div className="mx-1 h-5 w-px bg-border" />

        {/* Alignment */}
        <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })} icon={AlignLeft} title="Aligner à gauche" />
        <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })} icon={AlignCenter} title="Centrer" />
        <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })} icon={AlignRight} title="Aligner à droite" />

        <div className="mx-1 h-5 w-px bg-border" />

        {/* Quote & Link */}
        <ToolbarButton onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive('blockquote')} icon={Quote} title="Citation" />
        <ToolbarButton
          onClick={() => {
            const url = window.prompt('URL du lien :')
            if (url) {
              editor.chain().focus().setLink({ href: url }).run()
            }
          }}
          isActive={editor.isActive('link')}
          icon={LinkIcon}
          title="Lien"
        />

        <div className="mx-1 h-5 w-px bg-border" />

        {/* Undo/Redo */}
        <ToolbarButton onClick={() => editor.chain().focus().undo().run()} icon={Undo} title="Annuler" />
        <ToolbarButton onClick={() => editor.chain().focus().redo().run()} icon={Redo} title="Rétablir" />
      </div>

      {/* Editor content */}
      <EditorContent
        editor={editor}
        className="tiptap-content"
      />

      <style jsx global>{`
        .tiptap-content .ProseMirror {
          min-height: 200px;
          padding: 12px 16px;
          outline: none;
          font-size: 14px;
          line-height: 1.6;
          color: var(--foreground);
        }
        .tiptap-content .ProseMirror p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: var(--muted-foreground);
          pointer-events: none;
          height: 0;
          opacity: 0.5;
        }
        .tiptap-content .ProseMirror h1 {
          font-size: 1.5em;
          font-weight: 700;
          margin: 0.8em 0 0.4em;
        }
        .tiptap-content .ProseMirror h2 {
          font-size: 1.25em;
          font-weight: 600;
          margin: 0.7em 0 0.3em;
        }
        .tiptap-content .ProseMirror h3 {
          font-size: 1.1em;
          font-weight: 600;
          margin: 0.6em 0 0.3em;
        }
        .tiptap-content .ProseMirror ul,
        .tiptap-content .ProseMirror ol {
          padding-left: 1.5em;
          margin: 0.5em 0;
        }
        .tiptap-content .ProseMirror ul {
          list-style-type: disc;
        }
        .tiptap-content .ProseMirror ol {
          list-style-type: decimal;
        }
        .tiptap-content .ProseMirror li {
          margin: 0.2em 0;
        }
        .tiptap-content .ProseMirror blockquote {
          border-left: 3px solid #c8202f;
          padding-left: 1em;
          margin: 0.5em 0;
          color: var(--muted-foreground);
          font-style: italic;
        }
        .tiptap-content .ProseMirror a {
          color: #c8202f;
          text-decoration: underline;
        }
        .tiptap-content .ProseMirror a:hover {
          color: #a31724;
        }
        .tiptap-content .ProseMirror p {
          margin: 0.3em 0;
        }
      `}</style>
    </div>
  )
}
