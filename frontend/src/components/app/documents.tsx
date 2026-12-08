import { FileTextIcon, Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type AppConfig, type Doc } from "@/lib/api";
import { fmtSize, prettyTitle } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUS = {
  ready: { text: "Ready", cls: "text-label-secondary" },
  indexing: { text: "Indexing…", cls: "text-label-secondary" },
  error: { text: "Couldn't be indexed", cls: "text-destructive" },
} as const;

type Props = {
  config: AppConfig | null;
  docs: Doc[] | null;
  error: string | null;
  issues: string[];
  onUpload: (files: File[]) => Promise<string | null>;
  onDelete: (name: string) => Promise<string | null>;
};

/** Library: the documents the assistant answers from. Layout follows an iOS inset grouped list. */
export function Library({ config, docs, error, issues, onUpload, onDelete }: Props) {
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ kind: "error" | "info"; text: string } | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const maxMb = config?.max_upload_mb ?? 25;

  const upload = async (files: File[]) => {
    if (!files.length) return;
    const tooBig = files.find((f) => f.size > maxMb * 1024 * 1024);
    if (tooBig) return setMessage({ kind: "error", text: `“${tooBig.name}” is larger than ${maxMb} MB. Choose a smaller file.` });
    setUploading(true);
    setMessage(null);
    const err = await onUpload(files);
    setUploading(false);
    if (input.current) input.current.value = "";
    setMessage(err ? { kind: "error", text: err } : { kind: "info", text: `Added ${files.length === 1 ? `“${files[0].name}”` : `${files.length} documents`}. It can take up to 3 minutes before you can ask about ${files.length === 1 ? "it" : "them"}.` });
  };

  const remove = async (name: string) => {
    setConfirm(null);
    setDeleting(name);
    const err = await onDelete(name);
    setDeleting(null);
    if (err) setMessage({ kind: "error", text: err });
  };

  return (
    <div
      className="relative mx-auto w-full max-w-2xl px-4 pt-3 pb-8 sm:px-6 sm:pt-8"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => e.currentTarget === e.target && setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void upload([...e.dataTransfer.files]);
      }}
    >
      <div className="flex items-end justify-between gap-4 px-1">
        <h1 className="text-[34px] leading-tight font-bold tracking-tight">Library</h1>
        <button
          onClick={() => input.current?.click()}
          disabled={uploading}
          className="text-tint mb-1 flex h-11 items-center gap-1 rounded-lg px-2 text-[17px] transition active:opacity-50 disabled:opacity-50"
        >
          {uploading ? <Loader2Icon className="size-5 animate-spin" /> : <PlusIcon className="size-5" strokeWidth={2.25} />}
          {uploading ? "Adding…" : "Add"}
        </button>
      </div>
      <input ref={input} type="file" multiple hidden accept={config?.allowed_extensions.join(",")} onChange={(e) => void upload([...(e.target.files ?? [])])} />

      {message && (
        <p role="status" className={cn("mt-2 px-1 text-[15px]", message.kind === "error" ? "text-destructive" : "text-label-secondary")}>
          {message.text}
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive mt-2 px-1 text-[15px]">
          {error}
        </p>
      )}

      {docs === null && !error && <p className="text-label-secondary mt-6 px-1 text-[15px]">Loading…</p>}

      {docs?.length === 0 && (
        <div className="mt-16 flex flex-col items-center px-6 text-center">
          <FileTextIcon className="text-label-secondary size-10" strokeWidth={1.5} />
          <h2 className="mt-3 text-[20px] font-semibold">No Documents</h2>
          <p className="text-label-secondary mt-1 text-[15px]">Add PDFs, Word, PowerPoint, Excel, Markdown or text files, then ask about them.</p>
          <button onClick={() => input.current?.click()} className="bg-fill text-tint mt-5 h-11 rounded-full px-5 text-[17px] font-medium transition active:scale-95">
            Add Documents
          </button>
        </div>
      )}

      {!!docs?.length && (
        <>
          <ul className="bg-card mt-4 overflow-hidden rounded-xl sm:mt-6 sm:border">
            {docs.map((d, i) => (
              <li key={d.name} className="flex min-h-[60px] items-center gap-3 pl-4">
                <span className="bg-fill flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <FileTextIcon className="text-label-secondary size-[18px]" />
                </span>
                <div className={cn("flex min-w-0 flex-1 items-center gap-2 self-stretch py-2.5 pr-1", i > 0 && "border-separator border-t")}>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[17px]">{prettyTitle(d.name)}</p>
                    <p className={cn("flex items-center gap-1 text-[13px]", STATUS[d.state].cls)}>
                      {d.state === "indexing" && <Loader2Icon className="size-3 animate-spin motion-reduce:animate-none" />}
                      {STATUS[d.state].text} · {fmtSize(d.size)}
                    </p>
                  </div>
                  <button
                    onClick={() => setConfirm(d.name)}
                    disabled={deleting === d.name}
                    aria-label={`Delete ${d.name}`}
                    className="text-label-secondary hover:text-destructive flex size-11 shrink-0 items-center justify-center rounded-full transition active:opacity-50 disabled:opacity-50"
                  >
                    {deleting === d.name ? <Loader2Icon className="size-[18px] animate-spin" /> : <Trash2Icon className="size-[18px]" />}
                  </button>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-label-secondary mt-2 px-4 text-[13px]">
            The assistant answers only from these documents. New documents can take up to 3 minutes to become searchable.
            <span className="hidden sm:inline"> You can also drop files here.</span>
          </p>
        </>
      )}

      {issues.length > 0 && (
        <details className="text-label-secondary mt-6 px-4 text-[13px]">
          <summary className="cursor-pointer">Indexing reported {issues.length === 1 ? "a problem" : `${issues.length} problems`}</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {issues.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </details>
      )}

      {dragging && (
        <div className="border-tint bg-background/80 pointer-events-none absolute inset-2 flex items-center justify-center rounded-2xl border-2 border-dashed text-[17px] font-medium">
          Drop to add to your Library
        </div>
      )}

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent showCloseButton={false} className="max-w-[300px] gap-0 p-0 text-center">
          <DialogHeader className="p-5 pb-4 text-center sm:text-center">
            <DialogTitle className="text-[17px] font-semibold">Delete “{confirm ? prettyTitle(confirm) : ""}”?</DialogTitle>
            <DialogDescription className="text-label-secondary mt-1 text-[13px]">
              The assistant will no longer answer from this document. This can’t be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="border-separator grid grid-cols-2 gap-0 border-t p-0 sm:flex-none">
            <button onClick={() => setConfirm(null)} className="text-tint h-11 text-[17px] transition active:bg-fill">
              Cancel
            </button>
            <button onClick={() => confirm && void remove(confirm)} className="text-destructive border-separator h-11 border-l text-[17px] font-semibold transition active:bg-fill">
              Delete
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
