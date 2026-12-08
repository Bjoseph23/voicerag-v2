# 0002: Apple-HIG redesign with lyrics-style live captions

- **Date:** 2026-11-12
- **Status:** accepted

## Context
Bill: "UI looks very bad, and AI generic gradient." Asked to use assistant-ui plus the `apple-design` skill
(Apple HIG references) and to have captions stream as the AI talks.

## Decision
- Tokens modelled on Apple semantic colors, light/dark from the device (no app toggle), system font stack,
  17 px body. Contrast: secondary label #6e6e73 on white 5.1:1, #98989d on black 7.2:1; tint #0066cc 5.6:1 / #0a84ff 5.8:1.
- One color, one meaning: tint = tappable text actions; green #248a3d = start call (white glyph 4.6:1);
  red #d70015 = end call / destructive (5.3:1). Everything else monochrome (`branding.md`, `color.md`).
- Navigation: bottom glass tab bar (Ask / Library) on compact width, sidebar on regular width (`tab-bars.md`).
  Glass only on floating bars, opaque under Reduce Transparency (`liquid-glass.md` checklist).
- Signature: full-screen call with **lyrics-style captions** synced to audio playback: words appear as heard,
  the current sentence bright, earlier ones at 30%, old lines fade out. Specific status ("Searching your
  documents…", with the query) during the wait (`generative-ai.md` › Outputs).
- Removed: gradients, glowing orb, sparkle tile, glow shadows, chat attachments button.

## Why / alternatives
Caption sync: the realtime API gives no word timings, and text arrives ahead of audio. Reveal rate =
transcript length / received audio once all audio is in, otherwise ~16 chars/s, driven by played audio time.

## Consequences
- `frontend/src/state/call.ts` holds call phase + caption state; the adapter drives it.
- Backend emits `extension.tool_started` (name, query) so the UI can say what it's doing.
