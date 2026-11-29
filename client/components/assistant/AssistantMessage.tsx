import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "./use-assistant";

const URL_PATTERN = /(https:\/\/[^\s)]+[^\s).,!?])/g;

function Linkified({ text }: { text: string }) {
  return (
    <>
      {text.split(URL_PATTERN).map((part, i) =>
        i % 2 === 1 ? (
          <a
            key={i}
            href={part}
            target="_blank"
            rel="noreferrer noopener"
            className="break-all text-brake underline underline-offset-2 hover:text-brake/80"
          >
            {part.replace(/^https:\/\//, "")}
          </a>
        ) : (
          part
        ),
      )}
    </>
  );
}

export function AssistantMessage({ message }: { message: ChatMessage }) {
  const mine = message.role === "user";
  return (
    <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed",
          mine && "rounded-br-md bg-brake/[0.14] text-bone",
          !mine && !message.tone && "rounded-bl-md border border-border bg-surface text-bone/90",
          message.tone === "warning" && "rounded-bl-md border border-hold/30 bg-hold/[0.07] text-bone",
          message.tone === "error" && "rounded-bl-md border border-border bg-surface text-muted-foreground",
          mine && message.local && "italic text-muted-foreground",
        )}
      >
        {message.tone === "warning" && <AlertTriangle className="mb-1.5 size-4 text-hold" aria-hidden />}
        {mine ? message.content : <Linkified text={message.content} />}
      </div>
    </div>
  );
}
