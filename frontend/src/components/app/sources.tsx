import { FileTextIcon } from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { prettyTitle } from "@/lib/format";
import { cn } from "@/lib/utils";
import { type Source, useSources } from "@/state/sources";

/** One chip per document used in the latest answer; tap to read the passages. */
export function SourceChips({ className }: { className?: string }) {
  const latest = useSources((s) => s.latest);
  const setOpen = useSources((s) => s.setOpen);
  if (!latest.length) return null;
  const byDoc = new Map<string, Source[]>();
  latest.forEach((s) => byDoc.set(s.title, [...(byDoc.get(s.title) ?? []), s]));
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="text-label-secondary text-[13px]">Sources</span>
      {[...byDoc.entries()].map(([title, chunks]) => (
        <button
          key={title}
          onClick={() => setOpen(chunks[0])}
          aria-label={`Source: ${prettyTitle(title)}. Show passages`}
          className="bg-fill text-foreground flex h-8 max-w-[15rem] items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition active:scale-95"
        >
          <FileTextIcon className="text-label-secondary size-3.5 shrink-0" />
          <span className="truncate">{prettyTitle(title) || "Document"}</span>
        </button>
      ))}
    </div>
  );
}

export function SourceDialog() {
  const open = useSources((s) => s.open);
  const latest = useSources((s) => s.latest);
  const setOpen = useSources((s) => s.setOpen);
  const passages = open ? latest.filter((s) => s.title === open.title) : [];
  return (
    <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="pr-6 text-[17px] font-semibold">{open ? prettyTitle(open.title) : ""}</DialogTitle>
          <DialogDescription className="text-label-secondary text-[13px]">
            {passages.length === 1 ? "The passage" : `The ${passages.length} passages`} the answer was based on
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {passages.map((p) => (
            <p key={p.chunk_id} className="bg-fill rounded-xl p-4 text-[15px] leading-relaxed whitespace-pre-wrap">
              {p.chunk.trim()}
            </p>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
