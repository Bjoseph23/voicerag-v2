import { useVoiceControls, useVoiceState, useVoiceVolume } from "@assistant-ui/react";
import { MicIcon, MicOffIcon, PhoneIcon, XIcon } from "lucide-react";
import { useEffect } from "react";

import { cn } from "@/lib/utils";
import { type CallPhase, useCall } from "@/state/call";

import { SourceChips } from "./sources";

const STATUS: Record<CallPhase, string> = {
  connecting: "Connecting…",
  listening: "Listening",
  thinking: "Thinking…",
  searching: "Searching your documents…",
  speaking: "Speaking",
};

/** Five bars that follow the voice level. Green while it listens to you, monochrome while it speaks. */
function LevelMeter({ phase }: { phase: CallPhase }) {
  const volume = useVoiceVolume(); // CSS transition smooths the steps
  const v = phase === "listening" || phase === "speaking" ? volume : 0;
  return (
    <div aria-hidden className="flex h-5 items-center gap-[3px]">
      {[0.55, 0.85, 1, 0.75, 0.5].map((k, i) => (
        <span
          key={i}
          className={cn("w-[3px] rounded-full transition-[height] duration-75 motion-reduce:transition-none", phase === "listening" ? "bg-call" : "bg-foreground")}
          style={{ height: `${Math.max(3, Math.min(20, 3 + v * k * 40))}px` }}
        />
      ))}
    </div>
  );
}

type Word = { text: string; start: number };
const toWords = (text: string): Word[] => {
  const out: Word[] = [];
  const re = /\S+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) out.push({ text: m[0], start: m.index });
  return out;
};

/**
 * Lyrics-style live captions. Words appear as they are spoken (synced to audio playback);
 * the sentence being spoken is bright, earlier sentences recede, old lines fade out at the top.
 */
function LiveCaptions() {
  const { phase, captionText, revealed, userText, query } = useCall();
  const shown = toWords(captionText).filter((w) => w.start < revealed);
  let sentenceStart = 0;
  shown.forEach((w, i) => {
    if (/[.!?]["”’)]?$/.test(w.text) && i < shown.length - 1) sentenceStart = i + 1;
  });
  const showAnswer = shown.length > 0;

  return (
    <div className="flex h-full flex-col justify-end overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,black_35%)]">
      {!showAnswer && userText && (
        <p className="text-label-secondary text-[26px] leading-tight font-semibold tracking-tight text-pretty sm:text-[34px]">{userText}</p>
      )}
      {!showAnswer && phase === "searching" && query && (
        <p className="text-label-secondary mt-4 text-[15px]">
          Looking for “<span className="text-foreground">{query}</span>”
        </p>
      )}
      {showAnswer && (
        <p data-testid="live-caption" className="text-[30px] leading-[1.18] font-bold tracking-tight text-pretty sm:text-[44px]">
          {shown.map((w, i) => (
            <span
              key={i}
              className={cn("animate-in fade-in transition-opacity duration-500 motion-reduce:animate-none", i < sentenceStart ? "opacity-30" : "opacity-100")}
            >
              {w.text}{" "}
            </span>
          ))}
        </p>
      )}
      {/* Screen readers get the finished answer once, not word by word. */}
      <p className="sr-only" aria-live="polite">
        {phase === "listening" && captionText ? captionText : ""}
      </p>
    </div>
  );
}

/** Full-screen voice mode. */
export function CallView() {
  const voice = useVoiceState();
  const { mute, unmute, disconnect } = useVoiceControls();
  const phase = useCall((s) => s.phase);
  const active = !!voice && voice.status.type !== "ended";

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && disconnect();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, disconnect]);

  if (!voice || !active) return null;
  const shownPhase: CallPhase = voice.status.type === "starting" ? "connecting" : phase;
  const status = voice.isMuted ? "Muted" : STATUS[shownPhase];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Voice call"
      className="bg-background animate-in fade-in fixed inset-0 z-40 flex flex-col duration-200 motion-reduce:animate-none"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 pt-[max(env(safe-area-inset-top),0.75rem)] pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        <header className="flex h-11 items-center justify-between">
          <div className="flex items-center gap-2.5" role="status">
            <LevelMeter phase={voice.isMuted ? "connecting" : shownPhase} />
            <span className={cn("text-[15px] font-medium", shownPhase === "searching" ? "text-foreground" : "text-label-secondary")}>{status}</span>
          </div>
          <button
            onClick={disconnect}
            aria-label="Close"
            className="bg-fill text-label-secondary hover:text-foreground -mr-1 flex size-9 items-center justify-center rounded-full transition active:scale-95"
          >
            <XIcon className="size-[18px]" strokeWidth={2.5} />
          </button>
        </header>

        <div className="min-h-0 flex-1 py-6">
          <LiveCaptions />
        </div>

        <SourceChips className="mb-6" />

        <div className="flex items-center justify-center gap-10 pb-1">
          <div className="flex flex-col items-center gap-1.5">
            <button
              onClick={() => (voice.isMuted ? unmute() : mute())}
              aria-label={voice.isMuted ? "Unmute" : "Mute"}
              aria-pressed={voice.isMuted}
              className={cn(
                "flex size-[68px] items-center justify-center rounded-full transition active:scale-95",
                voice.isMuted ? "bg-foreground text-background" : "bg-fill text-foreground",
              )}
            >
              {voice.isMuted ? <MicOffIcon className="size-7" /> : <MicIcon className="size-7" />}
            </button>
            <span aria-hidden className="text-label-secondary text-[13px]">
              {voice.isMuted ? "Unmute" : "Mute"}
            </span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <button onClick={disconnect} aria-label="End call" className="bg-end flex size-[68px] items-center justify-center rounded-full text-white transition active:scale-95">
              <PhoneIcon className="size-7 rotate-[135deg]" fill="currentColor" strokeWidth={0} />
            </button>
            <span aria-hidden className="text-label-secondary text-[13px]">
              End
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CallButton({ className, label }: { className?: string; label?: string }) {
  const { connect } = useVoiceControls();
  const voice = useVoiceState();
  const busy = voice?.status.type === "starting";
  return (
    <button
      type="button"
      onClick={() => connect()}
      disabled={busy}
      aria-label={label ?? "Start voice conversation"}
      className={cn(
        "bg-call flex items-center justify-center gap-2 rounded-full text-white transition hover:brightness-110 active:scale-[0.97] disabled:opacity-60",
        label ? "h-[50px] px-7 text-[17px] font-semibold" : "size-8",
        className,
      )}
    >
      <PhoneIcon className={label ? "size-5" : "size-4"} fill="currentColor" strokeWidth={0} />
      {label}
    </button>
  );
}

/** Says why a call ended with an error and how to fix it. */
export function VoiceError() {
  const voice = useVoiceState();
  if (voice?.status.type !== "ended" || voice.status.reason !== "error") return null;
  const err = voice.status.error;
  const msg = err instanceof Error ? err.message : "Something went wrong";
  const hint = /permission/i.test(msg) ? " Allow microphone access in your browser settings, then try again." : " Check your connection and try again.";
  return (
    <p role="alert" className="text-destructive mx-auto w-full max-w-2xl px-5 pb-2 text-[15px]">
      {msg}.{hint}
    </p>
  );
}
