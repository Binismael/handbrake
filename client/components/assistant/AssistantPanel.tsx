import { useEffect, useRef, useState } from "react";
import { ChevronDown, MessageCircleQuestion, SendHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { AssistantMessage } from "./AssistantMessage";
import { MAX_MESSAGE_CHARS, type useAssistantChat } from "./use-assistant";

const STARTERS = ["How do I set up my vault?", "What can my guardian do?", "Why does my withdrawal wait?"];

export function AssistantPanel({
  chat,
  onClose,
}: {
  chat: ReturnType<typeof useAssistantChat>;
  onClose: () => void;
}) {
  const { messages, pending, ask } = chat;
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => inputRef.current?.focus(), []);

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, pending]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const send = (text: string) => {
    if (!text.trim() || pending) return;
    ask(text);
    setDraft("");
  };

  const remaining = MAX_MESSAGE_CHARS - draft.length;

  return (
    <section
      aria-label="Ask Handbrake"
      className="flex h-[min(560px,calc(100dvh-6rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-obsidian font-sans shadow-[0_24px_60px_-12px_rgba(0,0,0,0.85)] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 sm:h-[min(580px,calc(100dvh-7rem))]"
    >
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span className="grid size-8 place-items-center rounded-lg border border-brake/30 bg-brake/10 text-brake">
          <MessageCircleQuestion className="size-4" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[14px] font-semibold text-bone">Ask Handbrake</h2>
          <p className="font-mono text-[10.5px] uppercase tracking-label text-subtle">Help guide · Devnet</p>
        </div>
        <button
          onClick={onClose}
          className="grid size-8 place-items-center rounded-md text-subtle hover:bg-graphite hover:text-bone"
          aria-label="Close Ask Handbrake"
        >
          <ChevronDown className="size-4" />
        </button>
      </header>

      <div ref={logRef} role="log" aria-live="polite" className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col justify-end gap-4">
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              Questions about vaults, guardians or withdrawals? Ask here, or start with one of these:
            </p>
            <div className="flex flex-col gap-2">
              {STARTERS.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="rounded-xl border border-border bg-surface px-3.5 py-2.5 text-left text-[13.5px] text-bone transition-colors hover:border-brake/40 hover:bg-brake/[0.06]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {messages.map((m) => (
              <AssistantMessage key={m.id} message={m} />
            ))}
            {pending && (
              <div className="flex items-center gap-1 self-start rounded-2xl rounded-bl-md border border-border bg-surface px-3.5 py-3">
                <span className="sr-only">Ask Handbrake is typing</span>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="size-1.5 rounded-full bg-subtle motion-safe:animate-bounce"
                    style={{ animationDelay: `${i * 120}ms` }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <form
        className="border-t border-border px-3 pb-3 pt-3"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
      >
        <div className="flex items-end gap-2 rounded-xl border border-border bg-surface px-3 py-2 focus-within:border-brake/50">
          <label htmlFor="assistant-input" className="sr-only">
            Your question
          </label>
          <textarea
            id="assistant-input"
            ref={inputRef}
            rows={1}
            value={draft}
            maxLength={MAX_MESSAGE_CHARS}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(draft);
              }
            }}
            placeholder="Ask about Handbrake…"
            className="max-h-28 min-h-[24px] flex-1 resize-none bg-transparent py-0.5 text-[13.5px] text-bone outline-none [field-sizing:content] placeholder:text-subtle"
          />
          <button
            type="submit"
            disabled={!draft.trim() || pending}
            className="grid size-8 shrink-0 place-items-center rounded-lg bg-brake text-obsidian transition-opacity hover:bg-brake/90 disabled:opacity-30"
            aria-label="Send question"
          >
            <SendHorizontal className="size-4" />
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <p className="text-[11.5px] text-subtle">Guide only. It never sees your keys and can't move funds.</p>
          {remaining <= 100 && (
            <span className={cn("shrink-0 font-mono text-[11px] tabular", remaining <= 20 ? "text-hold" : "text-subtle")}>
              {remaining}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}
