import { create } from "zustand";

/** What the call screen shows. Driven by the realtime adapter. */
export type CallPhase = "connecting" | "listening" | "thinking" | "searching" | "speaking";

type CallState = {
  phase: CallPhase;
  query: string; // what it's searching for
  userText: string; // live caption of what you're saying
  captionText: string; // the assistant's full transcript for the current answer
  revealed: number; // how many characters of captionText have actually been spoken
  set: (p: Partial<Omit<CallState, "set">>) => void;
};

export const useCall = create<CallState>((set) => ({
  phase: "connecting",
  query: "",
  userText: "",
  captionText: "",
  revealed: 0,
  set: (p) => set(p),
}));
