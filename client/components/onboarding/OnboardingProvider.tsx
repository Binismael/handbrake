import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useHandbrake } from "@/lib/handbrake-context";
import { OnboardingContext, type OnboardingContextValue, type TourState } from "./onboarding-context";
import { useLiveProgress, type Progress } from "./use-onboarding-progress";
import { STEPS, stepById, type StepId } from "./steps";

const STORAGE_KEY = "handbrake.onboarding.v1";

interface Stored {
  completed: StepId[];
  hidden: boolean;
  welcomed: boolean;
}

function readStored(): Stored {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
    return {
      completed: Array.isArray(raw.completed) ? raw.completed.filter((id: string) => STEPS.some((s) => s.id === id)) : [],
      hidden: raw.hidden === true,
      welcomed: raw.welcomed === true,
    };
  } catch {
    return { completed: [], hidden: false, welcomed: false };
  }
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { devMode } = useHandbrake();
  const [stored, setStored] = useState<Stored>(readStored);
  const [tour, setTour] = useState<TourState | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const lastStarted = useRef<StepId | null>(null);

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(stored)), [stored]);

  const savedDone = useCallback((id: StepId) => stored.completed.includes(id), [stored.completed]);
  const live = useLiveProgress(!devMode && savedDone("request") && !savedDone("brake"));

  // Progress is sticky: switching to the guardian wallet must not undo the owner's steps.
  // Sample data never counts, because fixtures are not the user's vault.
  const done = useMemo(
    () => Object.fromEntries(STEPS.map((s) => [s.id, savedDone(s.id) || (!devMode && live[s.id])])) as Progress,
    [live, savedDone, devMode],
  );

  const newlyDone = devMode ? [] : STEPS.filter((s) => live[s.id] && !savedDone(s.id)).map((s) => s.id);
  const newlyDoneKey = newlyDone.join(",");
  useEffect(() => {
    if (!newlyDoneKey) return;
    const ids = newlyDoneKey.split(",") as StepId[];
    setStored((s) => ({ ...s, completed: [...new Set([...s.completed, ...ids])] }));
    const finished = ids.find((id) => id === lastStarted.current);
    if (finished && !tour) {
      const step = stepById(finished);
      const next = STEPS.find((s) => !done[s.id] && !ids.includes(s.id));
      toast.success(step.doneTitle, {
        description: step.doneBody,
        action: next ? { label: "Next step", onClick: () => startTourRef.current(next.id) } : undefined,
      });
    }
  }, [newlyDoneKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const startTour = useCallback(
    (id: StepId) => {
      const step = stepById(id);
      if (step.route && pathname !== step.route) navigate(step.route);
      lastStarted.current = id;
      setPanelOpen(false);
      setTour({ stepId: id, index: 0, doneAtStart: done[id] });
    },
    [navigate, pathname, done],
  );
  const startTourRef = useRef(startTour);
  startTourRef.current = startTour;

  useEffect(() => {
    if (devMode) setTour(null);
  }, [devMode]);

  const completedCount = STEPS.filter((s) => done[s.id]).length;
  const current = STEPS.find((s) => !done[s.id]) ?? null;

  const value = useMemo<OnboardingContextValue>(
    () => ({
      done,
      completedCount,
      total: STEPS.length,
      current,
      allDone: !current,
      previewMode: devMode,
      tour,
      startTour,
      goToTarget: (index) => setTour((t) => (t ? { ...t, index } : t)),
      endTour: () => setTour(null),
      panelOpen,
      setPanelOpen,
      hidden: stored.hidden,
      hideGuide: () => {
        setStored((s) => ({ ...s, hidden: true }));
        setPanelOpen(false);
        setTour(null);
      },
      showGuide: () => {
        setStored((s) => ({ ...s, hidden: false }));
        setPanelOpen(true);
      },
      resetProgress: () => setStored((s) => ({ ...s, completed: [] })),
      welcomeOpen: !devMode && !stored.welcomed && !stored.hidden && !!current,
      closeWelcome: () => setStored((s) => ({ ...s, welcomed: true })),
    }),
    [done, completedCount, current, devMode, tour, startTour, panelOpen, stored.hidden, stored.welcomed],
  );

  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
}
