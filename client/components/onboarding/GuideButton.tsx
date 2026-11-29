import { useOnboarding } from "./onboarding-context";
import { ProgressRing } from "./ProgressRing";

export function GuideButton({ onClick }: { onClick?: () => void }) {
  const { completedCount, total, allDone, showGuide } = useOnboarding();
  return (
    <button
      onClick={() => {
        showGuide();
        onClick?.();
      }}
      className="flex h-10 items-center gap-2.5 rounded-lg border border-border bg-surface px-3 text-left text-[13px] text-bone transition-colors hover:bg-graphite"
    >
      <ProgressRing value={completedCount} total={total} size={18} />
      <span className="flex-1">{allDone ? "Setup complete" : "Setup guide"}</span>
      <span className="font-mono text-[11px] text-subtle tabular">
        {completedCount}/{total}
      </span>
    </button>
  );
}
