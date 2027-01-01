import { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, ImagePlus, Plus, Sigma, X } from 'lucide-react';
import {
  BlockTypeSelect,
  BoldItalicUnderlineToggles,
  CodeToggle,
  CreateLink,
  DiffSourceToggleWrapper,
  InsertCodeBlock,
  InsertImage,
  InsertTable,
  InsertThematicBreak,
  ListsToggle,
  MDXEditor,
  type MDXEditorMethods,
  Separator,
  UndoRedo,
  codeBlockPlugin,
  codeMirrorPlugin,
  diffSourcePlugin,
  headingsPlugin,
  imagePlugin,
  linkDialogPlugin,
  linkPlugin,
  listsPlugin,
  markdownShortcutPlugin,
  quotePlugin,
  tablePlugin,
  thematicBreakPlugin,
  toolbarPlugin,
} from '@mdxeditor/editor';
import '@mdxeditor/editor/style.css';
import { compressImageFile } from '@/elearning/imageUtils';
import { RichText } from '@/elearning/components/RichText';

const CODE_LANGUAGES = {
  '': 'Plain text',
  js: 'JavaScript',
  ts: 'TypeScript',
  html: 'HTML',
  css: 'CSS',
  json: 'JSON',
  python: 'Python',
  bash: 'Bash',
} as const;

/** Structural plugins shared by editor + read-only viewer. */
const basePlugins = [
  headingsPlugin(),
  listsPlugin(),
  quotePlugin(),
  thematicBreakPlugin(),
  markdownShortcutPlugin(),
  tablePlugin(),
  codeBlockPlugin({ defaultCodeBlockLanguage: '' }),
  codeMirrorPlugin({ codeBlockLanguages: { ...CODE_LANGUAGES } }),
  linkPlugin(),
  linkDialogPlugin(),
  imagePlugin(),
];

/**
 * Rich-text composer for announcements. `initialValue` is initial-only
 * (per MDXEditor docs) — remount with `key` to clear after publish.
 * `onChange` streams markdown one-way; never feed it back into `markdown`.
 *
 * Images are URL-only (dialog prompt) — cover art stays on the UploadButton
 * so no base64 blobs ever land in the database.
 */
export const NewsEditor = ({
  initialValue = '',
  onChange,
}: {
  initialValue?: string;
  onChange: (markdown: string) => void;
}) => (
  <MDXEditor
    markdown={initialValue}
    onChange={onChange}
    className="mdx-news-editor"
    contentEditableClassName="mdx-news-content"
    plugins={[
      ...basePlugins,
      diffSourcePlugin({ viewMode: 'rich-text' }),
      toolbarPlugin({
        toolbarContents: () => (
          <DiffSourceToggleWrapper>
            <UndoRedo />
            <Separator />
            <BoldItalicUnderlineToggles />
            <CodeToggle />
            <Separator />
            <ListsToggle />
            <BlockTypeSelect />
            <Separator />
            <CreateLink />
            <InsertImage />
            <Separator />
            <InsertTable />
            <InsertCodeBlock />
            <InsertThematicBreak />
          </DiffSourceToggleWrapper>
        ),
      }),
    ]}
  />
);

/** Read-only renderer for announcement bodies on the public site. */
export const NewsContent = ({ markdown }: { markdown: string }) => (
  <MDXEditor
    // MDXEditor only reads `markdown` on mount (same initial-only contract as
    // `NewsEditor`). Keying by the content remounts the viewer whenever the
    // markdown changes — without this, swapping the prop (next exam question,
    // next result row) keeps showing the previously rendered text.
    key={markdown}
    markdown={markdown}
    readOnly
    className="mdx-news-viewer"
    contentEditableClassName="mdx-news-content"
    plugins={basePlugins}
  />
);

const nextBlankToken = (markdown: string) => {
  let max = 0;
  for (const match of markdown.matchAll(/\[\[blank:(\d+)\]\]/g)) {
    max = Math.max(max, Number(match[1]) || 0);
  }
  return `[[blank:${max + 1}]]`;
};

/**
 * Rich editor used for questions, options, explanations and shared materials:
 * bold/italic/underline, headings, lists, links, tables, images, plus LaTeX
 * formula insertion (MathLive visual editor) and fill-in-the-gap tokens.
 */
export const RichEditor = ({
  initialValue = '',
  onChange,
  placeholder = 'Write here…',
  compact = false,
  showBlank = false,
  allowImage = false,
}: {
  initialValue?: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  compact?: boolean;
  showBlank?: boolean;
  allowImage?: boolean;
}) => {
  const editorRef = useRef<MDXEditorMethods>(null);
  const latestRef = useRef(initialValue);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const mathHostRef = useRef<HTMLDivElement | null>(null);
  const mathFieldRef = useRef<any>(null);
  const [mathOpen, setMathOpen] = useState(false);
  const [mathDisplay, setMathDisplay] = useState(false);
  const [latex, setLatex] = useState('');
  const [mathError, setMathError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);

  useEffect(() => {
    if (!mathOpen) return;
    let cancelled = false;
    setMathError(null);
    (async () => {
      try {
        await import('mathlive');
        if (cancelled || !mathHostRef.current) return;
        mathHostRef.current.innerHTML = '';
        const field: any = document.createElement('math-field');
        field.style.width = '100%';
        field.style.minHeight = '110px';
        field.style.fontSize = '1.35rem';
        field.style.padding = '10px 12px';
        field.style.border = '1px solid #d7e3dc';
        field.style.borderRadius = '6px';
        field.style.background = '#fff';
        field.setAttribute('virtual-keyboard-mode', 'manual');
        field.value = latex;
        field.addEventListener('input', (event: any) => setLatex(String(event?.target?.value ?? '')));
        mathHostRef.current.appendChild(field);
        mathFieldRef.current = field;
        try {
          (window as any).mathVirtualKeyboard?.show?.();
        } catch {
          /* ignore */
        }
      } catch {
        if (!cancelled) setMathError('MathLive could not load here — you can still type LaTeX below.');
      }
    })();
    return () => {
      cancelled = true;
      mathFieldRef.current = null;
      if (mathHostRef.current) mathHostRef.current.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mathOpen]);

  useEffect(() => {
    if (mathFieldRef.current && mathFieldRef.current.value !== latex) {
      mathFieldRef.current.value = latex;
    }
  }, [latex]);

  const insert = (markdown: string) => {
    editorRef.current?.insertMarkdown(markdown);
    latestRef.current = `${latestRef.current}${markdown}`;
    onChange(latestRef.current);
  };

  const openMath = () => {
    setLatex('');
    setMathError(null);
    setMathOpen(true);
  };
  const closeMath = () => {
    setMathOpen(false);
    try {
      (window as any).mathVirtualKeyboard?.hide?.();
    } catch {
      /* ignore */
    }
  };
  const insertMath = () => {
    const trimmed = latex.trim();
    if (!trimmed) {
      setMathError('Type or build a formula first.');
      return;
    }
    insert(mathDisplay ? `\n\n$$${trimmed}$$\n\n` : ` $${trimmed}$ `);
    closeMath();
  };

  const onImageFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setImageBusy(true);
    try {
      const { dataUrl } = await compressImageFile(file, { maxDim: 1200, quality: 0.8 });
      if (dataUrl.length > 1_500_000) {
        throw new Error('That image is too large after compression. Try a smaller image or paste an image URL instead.');
      }
      insert(`\n\n![${file.name.replace(/[\[\]]/g, '')}](${dataUrl})\n\n`);
    } catch (err: any) {
      setUploadError(err?.message ?? 'Could not add that image.');
    } finally {
      setImageBusy(false);
    }
  };

  const mathPreview = mathDisplay ? `$$${latex || 'x^2'}$$` : `$${latex || 'x^2'}$`;

  return (
    <div className="rounded border border-line bg-white">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-cream/50 px-2.5 py-2">
        <button
          type="button"
          onClick={openMath}
          className="inline-flex min-h-8 items-center gap-1 rounded border border-brand-200 bg-white px-2.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
          title="Insert a mathematical or scientific formula"
        >
          <Sigma size={13} aria-hidden="true" /> Formula
        </button>
        {showBlank && (
          <button
            type="button"
            onClick={() => insert(` ${nextBlankToken(latestRef.current)} `)}
            className="inline-flex min-h-8 items-center gap-1 rounded border border-brand-200 bg-white px-2.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400"
            title="Insert a fill-in-the-gap blank"
          >
            <Plus size={13} aria-hidden="true" /> Insert blank
          </button>
        )}
        {allowImage && (
          <>
            <button
              type="button"
              disabled={imageBusy}
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex min-h-8 items-center gap-1 rounded border border-brand-200 bg-white px-2.5 text-[11px] font-extrabold text-brand-800 hover:border-brand-400 disabled:opacity-50"
              title="Upload an image into the content"
            >
              <ImagePlus size={13} aria-hidden="true" /> {imageBusy ? 'Adding image…' : 'Add image'}
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(event) => {
                void onImageFile(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
          </>
        )}
        <button
          type="button"
          onClick={() => setShowPreview((value) => !value)}
          className="inline-flex min-h-8 items-center gap-1 rounded border border-line bg-white px-2.5 text-[11px] font-extrabold text-muted hover:border-brand-400 hover:text-brand-800"
          title="Preview rendered content (formulas, tables, images)"
        >
          {showPreview ? <EyeOff size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
          {showPreview ? 'Hide preview' : 'Preview'}
        </button>
        <span className="ml-auto text-[10px] text-muted">
          {compact ? 'Bold, italic, underline, formula' : 'Markdown + LaTeX ($...$ inline, $$...$$ block)'}
        </span>
      </div>
      {uploadError && (
        <p className="border-b border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-semibold text-rose-700">{uploadError}</p>
      )}
      <MDXEditor
        ref={editorRef}
        markdown={initialValue}
        onChange={(markdown) => {
          latestRef.current = markdown;
          onChange(markdown);
        }}
        placeholder={placeholder}
        className="mdx-news-editor rich-mdx-editor"
        contentEditableClassName="mdx-news-content"
        plugins={[
          ...basePlugins,
          diffSourcePlugin({ viewMode: 'rich-text' }),
          toolbarPlugin({
            toolbarContents: () =>
              compact ? (
                <DiffSourceToggleWrapper>
                  <UndoRedo />
                  <Separator />
                  <BoldItalicUnderlineToggles />
                </DiffSourceToggleWrapper>
              ) : (
                <DiffSourceToggleWrapper>
                  <UndoRedo />
                  <Separator />
                  <BoldItalicUnderlineToggles />
                  <CodeToggle />
                  <Separator />
                  <ListsToggle />
                  <BlockTypeSelect />
                  <Separator />
                  <CreateLink />
                  <InsertTable />
                  <Separator />
                  <InsertCodeBlock />
                  <InsertThematicBreak />
                </DiffSourceToggleWrapper>
              ),
          }),
        ]}
      />
      {showPreview && (
        <div className="max-h-72 overflow-y-auto border-t border-line bg-white px-4 py-3">
          {latestRef.current.trim() ? (
            <RichText content={latestRef.current} />
          ) : (
            <p className="text-xs text-muted">Nothing to preview yet.</p>
          )}
        </div>
      )}

      {mathOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-black/55 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Insert formula"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeMath();
          }}
        >
          <div className="w-full max-w-2xl rounded border border-line bg-white shadow-xl">
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-brand-700">Formula editor</p>
                <h3 className="font-display text-base font-extrabold text-ink">Insert a formula</h3>
              </div>
              <button type="button" onClick={closeMath} className="rounded border border-line p-1.5 text-muted hover:text-ink" aria-label="Close formula editor">
                <X size={15} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-3 p-4">
              <div>
                <p className="text-xs font-bold text-ink">Visual math editor (MathLive)</p>
                <div ref={mathHostRef} className="mt-1.5 min-h-[110px] rounded border border-line bg-white" />
              </div>
              <label className="block text-xs font-bold text-ink">
                LaTeX (editable)
                <textarea
                  value={latex}
                  onChange={(event) => setLatex(event.target.value)}
                  rows={3}
                  placeholder="e.g. \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}"
                  className="mt-1.5 w-full rounded border border-line bg-white px-3 py-2 font-mono text-xs text-ink outline-none focus:border-brand-500"
                />
              </label>
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-ink">
                  <input type="checkbox" checked={mathDisplay} onChange={(event) => setMathDisplay(event.target.checked)} className="h-4 w-4 accent-brand-700" />
                  Display formula (own centred block)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      (window as any).mathVirtualKeyboard?.toggle?.();
                    } catch {
                      /* ignore */
                    }
                  }}
                  className="text-[11px] font-bold text-brand-700 underline"
                >
                  Toggle math keyboard
                </button>
              </div>
              <div className="rounded border border-line bg-cream/40 p-3">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-muted">Preview (KaTeX)</p>
                <div className="mt-1.5 overflow-x-auto text-lg">
                  <RichText content={mathPreview} />
                </div>
              </div>
              {mathError && <p className="rounded border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800">{mathError}</p>}
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={closeMath} className="min-h-10 rounded border border-line bg-white px-4 text-xs font-bold text-muted hover:text-ink">
                  Cancel
                </button>
                <button type="button" onClick={insertMath} className="min-h-10 rounded bg-brand-900 px-4 text-xs font-extrabold text-white hover:bg-brand-700">
                  Insert formula
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
