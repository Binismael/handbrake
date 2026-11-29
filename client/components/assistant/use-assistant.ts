import { useCallback, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { looksLikeSecret, SECRET_WARNING } from "@shared/secret-guard";

export const MAX_MESSAGE_CHARS = 500;
const MAX_TURNS = 6;
const ENDPOINT = "/api/assistant";

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  /** Shown on screen only; never sent back as conversation history. */
  local?: boolean;
  tone?: "warning" | "error";
}

export function useAssistantStatus() {
  return useQuery({
    queryKey: ["assistant-status"],
    queryFn: async () => {
      const res = await fetch(ENDPOINT);
      if (!res.ok) return false;
      const data = (await res.json()) as { enabled?: unknown };
      return data.enabled === true;
    },
    staleTime: Infinity,
    retry: false,
  });
}

let nextId = 0;

function history(messages: ChatMessage[], question: string) {
  const turns = messages
    .filter((m) => !m.local)
    .map(({ role, content }) => ({ role, content }))
    .concat({ role: "user" as const, content: question })
    .slice(-MAX_TURNS);
  while (turns.length > 1 && turns[0].role !== "user") turns.shift();
  return turns;
}

export function useAssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const add = (m: Omit<ChatMessage, "id">) => setMessages((list) => [...list, { ...m, id: nextId++ }]);

  const ask = useCallback(
    async (raw: string) => {
      const question = raw.trim().slice(0, MAX_MESSAGE_CHARS);
      if (!question || pending) return;

      if (looksLikeSecret(question)) {
        add({ role: "user", content: "Message hidden: it looked like a seed phrase or private key.", local: true });
        add({ role: "assistant", content: SECRET_WARNING, local: true, tone: "warning" });
        return;
      }

      const turns = history(messages, question);
      add({ role: "user", content: question });
      setPending(true);
      try {
        const res = await fetch(ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: turns }),
        });
        const data = (await res.json().catch(() => ({}))) as { reply?: string; blocked?: boolean };
        if (res.ok && data.reply) {
          add({ role: "assistant", content: data.reply, local: data.blocked, tone: data.blocked ? "warning" : undefined });
        } else if (res.status === 429) {
          add({
            role: "assistant",
            content: "You've asked a lot of questions in a short time. Please wait a minute and try again.",
            local: true,
            tone: "error",
          });
        } else if (res.status === 503) {
          add({
            role: "assistant",
            content: "Ask Handbrake is busy right now. Please try again in a few seconds.",
            local: true,
            tone: "error",
          });
        } else {
          throw new Error(String(res.status));
        }
      } catch {
        setFailed(true);
        add({
          role: "assistant",
          content: "Ask Handbrake is unavailable right now. The README on GitHub covers every step.",
          local: true,
          tone: "error",
        });
      } finally {
        setPending(false);
      }
    },
    [messages, pending],
  );

  return { messages, pending, failed, ask };
}
