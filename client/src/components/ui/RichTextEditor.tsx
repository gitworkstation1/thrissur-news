// client/src/components/RichTextEditor.tsx
'use client';

// 1. ADD useMemo to your React import
import React, { useMemo, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Link from '@tiptap/extension-link';
import Youtube from '@tiptap/extension-youtube'; 
import { Bold, Italic, List, ListOrdered, Quote, Heading2, Heading3, Link as LinkIcon, RemoveFormatting, Video } from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (content: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({ value, onChange, placeholder }: RichTextEditorProps) {
  
  // --- ⚡ THE FIX: Wrap extensions in useMemo so they only load ONCE ---
  const extensions = useMemo(() => [
    StarterKit,
    Link.configure({
      openOnClick: false,
    }),
    Youtube.configure({
      HTMLAttributes: {
        class: 'w-full aspect-video rounded-xl shadow-sm my-6',
      },
    }),
  ], []);

  const editor = useEditor({
    extensions: extensions, // <-- Pass the memoized array here
    content: value || '',
    immediatelyRender: false,
    shouldRerenderOnTransaction: true, // keeps the pressed-in buttons in step with the cursor
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm dark:prose-invert max-w-none focus:outline-none min-h-[280px] p-4 sm:p-5 text-base text-fg',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Article body',
      },
    },
  });

  const [ask, setAsk] = useState<null | 'link' | 'video'>(null);
  const [url, setUrl] = useState('');

  if (!editor) {
    return null;
  }

  const on = {
    h2: editor.isActive('heading', { level: 2 }), h3: editor.isActive('heading', { level: 3 }),
    bold: editor.isActive('bold'), italic: editor.isActive('italic'), link: editor.isActive('link'),
    ul: editor.isActive('bulletList'), ol: editor.isActive('orderedList'), quote: editor.isActive('blockquote'),
    empty: editor.isEmpty,
  };

  const open = (kind: 'link' | 'video') => {
    setUrl(kind === 'link' ? editor.getAttributes('link').href || '' : '');
    setAsk(ask === kind ? null : kind);
  };
  const apply = () => {
    const address = url.trim();
    if (ask === 'link') {
      const chain = editor.chain().focus().extendMarkRange('link');
      if (address) chain.setLink({ href: address }).run();
      else chain.unsetLink().run();
    } else if (address) {
      editor.commands.setYoutubeVideo({ src: address });
    }
    setAsk(null);
  };
  const icon = 'w-[18px] h-[18px]';
  const line = <span aria-hidden="true" className="mx-1 hidden sm:block h-5 w-px shrink-0 bg-line" />;

  return (
    <div className="w-full rounded-2xl border border-line bg-tile transition duration-[120ms] focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15">
      <div role="toolbar" aria-label="Formatting" className="grid grid-cols-5 justify-items-center sm:flex sm:items-center rounded-t-2xl border-b border-line bg-fill p-1.5">
        <ToolbarButton title="Heading 2" isActive={on.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} icon={<Heading2 className={icon} />} />
        <ToolbarButton title="Heading 3" isActive={on.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} icon={<Heading3 className={icon} />} />
        {line}
        <ToolbarButton title="Bold" isActive={on.bold} onClick={() => editor.chain().focus().toggleBold().run()} icon={<Bold className={icon} />} />
        <ToolbarButton title="Italic" isActive={on.italic} onClick={() => editor.chain().focus().toggleItalic().run()} icon={<Italic className={icon} />} />
        <ToolbarButton title="Link" isActive={on.link || ask === 'link'} onClick={() => open('link')} icon={<LinkIcon className={icon} />} />
        {line}
        <ToolbarButton title="Bullet list" isActive={on.ul} onClick={() => editor.chain().focus().toggleBulletList().run()} icon={<List className={icon} />} />
        <ToolbarButton title="Numbered list" isActive={on.ol} onClick={() => editor.chain().focus().toggleOrderedList().run()} icon={<ListOrdered className={icon} />} />
        <ToolbarButton title="Quote" isActive={on.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()} icon={<Quote className={icon} />} />
        {line}
        <ToolbarButton title="Add YouTube video" isActive={ask === 'video'} onClick={() => open('video')} icon={<Video className={icon} />} />
        <ToolbarButton title="Clear formatting" isActive={false} onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()} icon={<RemoveFormatting className={icon} />} />
      </div>

      {ask && (
        <div className="view-in flex items-center gap-2 border-b border-line p-2">
          <input
            key={ask}
            autoFocus
            type="text"
            inputMode="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); apply(); }
              if (e.key === 'Escape') { setAsk(null); editor.commands.focus(); }
            }}
            aria-label={ask === 'link' ? 'Link address' : 'YouTube video address'}
            placeholder={ask === 'link' ? 'Paste a link' : 'Paste a YouTube link'}
            className="h-11 min-w-0 flex-1 rounded-xl bg-fill px-4 text-base sm:text-sm text-fg placeholder:text-fg2 !outline-none"
          />
          <button type="button" onClick={apply} className="h-11 shrink-0 rounded-full bg-fg px-5 text-sm font-semibold text-tile">
            {ask === 'video' ? 'Add video' : url.trim() || !on.link ? 'Add link' : 'Remove link'}
          </button>
        </div>
      )}

      <div className="relative cursor-text" onClick={(e) => { if (e.target === e.currentTarget) editor.commands.focus(); }}>
        {on.empty && !on.ul && !on.ol && !on.quote && (
          <p aria-hidden="true" className="pointer-events-none absolute left-4 top-4 sm:left-5 sm:top-5 text-base text-fg2">{placeholder || 'Write your story here'}</p>
        )}
        <EditorContent editor={editor} />
      </div>

      <style jsx global>{`
        .ProseMirror { outline: none !important; }
        .ProseMirror > :first-child { margin-top: 0; }
        .ProseMirror h2 { font-size: 1.5rem; font-weight: 700; margin-top: 1.5rem; margin-bottom: 0.75rem; }
        .ProseMirror h3 { font-size: 1.25rem; font-weight: 600; margin-top: 1.25rem; margin-bottom: 0.5rem; }
        .ProseMirror ul { list-style-type: disc; padding-left: 1.5rem; margin-bottom: 1rem; }
        .ProseMirror ol { list-style-type: decimal; padding-left: 1.5rem; margin-bottom: 1rem; }
        .ProseMirror blockquote { border-left: 3px solid #dc2626; padding-left: 1rem; color: #4b5563; font-style: italic; margin-block: 1rem; }
        .dark .ProseMirror blockquote { color: #9ca3af; border-left-color: #ef4444; }
        .ProseMirror a { color: #2563eb; text-decoration: underline; cursor: pointer; }
        .dark .ProseMirror a { color: #60a5fa; }
        .ProseMirror div[data-youtube-video] {
          cursor: default;
          display: flex;
          justify-content: center;
        }
      `}</style>
    </div>
  );
}

function ToolbarButton({ onClick, isActive, icon, title }: { onClick: () => void, isActive: boolean, icon: React.ReactNode, title: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={isActive}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg transition-colors duration-[120ms] ${
        isActive ? 'bg-tile text-accent shadow-control dark:bg-white/15' : 'text-fg2 hover:bg-fill-strong hover:text-fg'
      }`}
    >
      {icon}
    </button>
  );
}
