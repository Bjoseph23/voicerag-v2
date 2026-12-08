import { AssistantRuntimeProvider, ThreadPrimitive, useAuiState, useLocalRuntime } from "@assistant-ui/react";
import { ChevronRightIcon, LibraryBigIcon, MessageCircleIcon, SquarePenIcon } from "lucide-react";
import { type ComponentType, useEffect, useMemo, useState } from "react";

import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { CallButton, CallView, VoiceError } from "@/components/app/call-view";
import { Library } from "@/components/app/documents";
import { SourceChips, SourceDialog } from "@/components/app/sources";
import { TooltipProvider } from "@/components/ui/tooltip";
import { api, type AppConfig, type Doc } from "@/lib/api";
import { prettyTitle } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useLibrary } from "@/state/library";
import { useSources } from "@/state/sources";
import { RealtimeAdapter } from "@/voice/realtime-adapter";
import { textAdapter } from "@/voice/text-adapter";

type Tab = "ask" | "library";
const TABS: { id: Tab; label: string; icon: ComponentType<{ className?: string; strokeWidth?: number }> }[] = [
  { id: "ask", label: "Ask", icon: MessageCircleIcon },
  { id: "library", label: "Library", icon: LibraryBigIcon },
];

function suggestionsFor(docs: Doc[] | null): string[] {
  const titles = (docs ?? []).filter((d) => d.state === "ready").map((d) => prettyTitle(d.name));
  if (!titles.length) return [];
  return [`Summarize “${titles[0]}”`, titles[1] ? `What does “${titles[1]}” say?` : `What are the key facts in “${titles[0]}”?`, "What topics do my documents cover?"];
}

function Welcome({ docs }: { docs: Doc[] | null }) {
  const suggestions = suggestionsFor(docs);
  const count = docs?.length ?? 0;
  return (
    <div className="mx-auto w-full max-w-2xl px-1 pt-4 pb-6 sm:pt-12">
      <h1 className="text-[34px] leading-tight font-bold tracking-tight">Ask</h1>
      <p className="text-label-secondary mt-1 text-[17px]">Talk to your documents. Answers come only from your Library.</p>
      <CallButton label="Start Conversation" className="mt-6 w-full sm:w-auto" />

      {suggestions.length > 0 && (
        <section className="mt-9">
          <h2 className="text-label-secondary px-4 text-[13px] uppercase">Try asking</h2>
          <div className="bg-fill/60 mt-1.5 overflow-hidden rounded-xl dark:bg-[#1c1c1e]">
            {suggestions.map((s, i) => (
              <ThreadPrimitive.Suggestion
                key={s}
                prompt={s}
                send
                className="flex min-h-11 w-full items-center gap-3 pl-4 text-left text-[17px] transition active:bg-fill"
              >
                <span className={cn("flex min-h-11 flex-1 items-center justify-between gap-3 py-2.5 pr-3", i > 0 && "border-separator border-t")}>
                  {s}
                  <ChevronRightIcon className="text-label-secondary size-4 shrink-0" />
                </span>
              </ThreadPrimitive.Suggestion>
            ))}
          </div>
        </section>
      )}
      <p className="text-label-secondary mt-3 px-4 text-[13px]">
        {docs === null ? "" : count === 0 ? "Your Library is empty. Add documents first. " : `Based on ${count} document${count === 1 ? "" : "s"}. `}
        Answers can be wrong, so check the sources.
      </p>
    </div>
  );
}

/** Compact bar shown once a conversation has started (the large title scrolls away like iOS). */
function AskBar({ onNew }: { onNew: () => void }) {
  const hasMessages = useAuiState((s) => s.thread.messages.length > 0);
  if (!hasMessages) return null;
  return (
    <div className="max-md:glass-bar border-separator relative z-10 flex h-11 shrink-0 items-center justify-center max-md:border-b md:absolute md:top-2 md:right-2 md:size-11">
      <span className="text-[17px] font-semibold md:hidden">Ask</span>
      <button onClick={onNew} aria-label="New conversation" className="text-tint absolute right-2 flex size-11 md:right-0 items-center justify-center rounded-full transition active:opacity-50">
        <SquarePenIcon className="size-[22px]" />
      </button>
    </div>
  );
}

export default function App() {
  const voice = useMemo(() => new RealtimeAdapter(), []);
  const runtime = useLocalRuntime(textAdapter, { adapters: { voice } });
  const [tab, setTab] = useState<Tab>("ask");
  const [config, setConfig] = useState<AppConfig | null>(null);
  const library = useLibrary();

  useEffect(() => {
    api.config().then(setConfig).catch(() => setConfig(null));
  }, []);

  const newConversation = () => {
    runtime.thread.reset();
    useSources.getState().setLatest([]);
  };

  const components = useMemo(() => ({ Welcome: () => <Welcome docs={library.docs} />, ComposerExtra: () => <CallButton /> }), [library.docs]);

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <TooltipProvider>
        <div className="bg-background text-foreground flex h-dvh">
          {/* Regular width: sidebar */}
          <nav aria-label="Sections" className="bg-sidebar text-sidebar-foreground hidden w-60 shrink-0 flex-col px-3 pt-6 pb-4 md:flex">
            <p className="px-3 pb-4 text-[20px] font-bold tracking-tight">VoiceRAG</p>
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                aria-current={tab === id ? "page" : undefined}
                className={cn("text-foreground flex h-9 items-center gap-2.5 rounded-lg px-3 text-[15px] transition", tab === id ? "bg-fill font-semibold" : "hover:bg-fill/60")}
              >
                <Icon className={cn("size-[18px]", tab === id ? "text-tint" : "text-label-secondary")} />
                {label}
                {id === "library" && library.docs && <span className="text-label-secondary ml-auto text-[13px]">{library.docs.length}</span>}
              </button>
            ))}
            {config && <p className="text-label-secondary mt-auto px-3 text-[12px]">Voice model: {config.model}</p>}
          </nav>

          <div className="relative flex min-w-0 flex-1 flex-col">
            <main className="relative min-h-0 flex-1">
              <div className={cn("flex h-full flex-col", tab !== "ask" && "hidden")}>
                <AskBar onNew={newConversation} />
                <div className="min-h-0 flex-1 pt-[env(safe-area-inset-top)]">
                  <Thread components={components} autoFocus={false} />
                </div>
                <div className="pb-[calc(env(safe-area-inset-bottom)+57px)] md:pb-3">
                  <VoiceError />
                  <SourceChips className="mx-auto w-full max-w-2xl px-5" />
                </div>
              </div>
              {tab === "library" && (
                <div className="h-full overflow-y-auto pt-[env(safe-area-inset-top)] pb-[calc(env(safe-area-inset-bottom)+57px)] md:pb-0">
                  <Library config={config} docs={library.docs} error={library.error} issues={library.issues} onUpload={library.upload} onDelete={library.remove} />
                </div>
              )}
            </main>

            {/* Compact width: floating tab bar */}
            <nav aria-label="Sections" className="glass-bar border-separator absolute inset-x-0 bottom-0 z-20 flex border-t pb-[env(safe-area-inset-bottom)] md:hidden">
              {TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  aria-current={tab === id ? "page" : undefined}
                  className={cn("flex h-[49px] flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium", tab === id ? "text-tint" : "text-label-secondary")}
                >
                  <Icon className="size-6" strokeWidth={tab === id ? 2.25 : 1.75} />
                  {label}
                </button>
              ))}
            </nav>
          </div>
        </div>
        <CallView />
        <SourceDialog />
      </TooltipProvider>
    </AssistantRuntimeProvider>
  );
}
