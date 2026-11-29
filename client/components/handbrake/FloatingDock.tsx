import { useEffect, useState } from "react";
import { MessageCircleQuestion } from "lucide-react";
import { useOnboarding } from "@/components/onboarding/onboarding-context";
import { GuideLauncher, GuidePanel } from "@/components/onboarding/SetupGuide";
import { AssistantPanel } from "@/components/assistant/AssistantPanel";
import { useAssistantChat, useAssistantStatus } from "@/components/assistant/use-assistant";

export function FloatingDock() {
  const { hidden, tour, panelOpen, setPanelOpen } = useOnboarding();
  const status = useAssistantStatus();
  const chat = useAssistantChat();
  const [assistantOpen, setAssistantOpen] = useState(false);

  useEffect(() => {
    if (panelOpen) setAssistantOpen(false);
  }, [panelOpen]);

  if (tour) return null;

  const showGuide = !hidden;
  const assistantAvailable = status.data === true && (!chat.failed || assistantOpen);
  if (!showGuide && !assistantAvailable) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {showGuide && panelOpen && <GuidePanel onMinimize={() => setPanelOpen(false)} />}
      {assistantAvailable && assistantOpen && (
        <AssistantPanel chat={chat} onClose={() => setAssistantOpen(false)} />
      )}
      <div className="flex items-center gap-2">
        {showGuide && !panelOpen && <GuideLauncher />}
        {assistantAvailable && (
          <button
            onClick={() => {
              setPanelOpen(false);
              setAssistantOpen((o) => !o);
            }}
            aria-expanded={assistantOpen}
            aria-label={assistantOpen ? "Close Ask Handbrake" : "Ask Handbrake"}
            title="Ask Handbrake"
            className="grid size-11 place-items-center rounded-full border border-brake/30 bg-obsidian text-brake shadow-[0_12px_32px_-8px_rgba(0,0,0,0.7)] transition-colors hover:border-brake/60 hover:bg-brake/10 data-[open=true]:bg-brake data-[open=true]:text-obsidian"
            data-open={assistantOpen}
          >
            <MessageCircleQuestion className="size-5" strokeWidth={1.75} />
          </button>
        )}
      </div>
    </div>
  );
}
