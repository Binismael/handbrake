import { createContext, useContext } from "react";
import type { Progress } from "./use-onboarding-progress";
import type { OnboardingStep, StepId } from "./steps";

export interface TourState {
  stepId: StepId;
  index: number;
  /** Replaying a finished step should not show the success card straight away. */
  doneAtStart: boolean;
}

export interface OnboardingContextValue {
  done: Progress;
  completedCount: number;
  total: number;
  current: OnboardingStep | null;
  allDone: boolean;
  previewMode: boolean;
  tour: TourState | null;
  startTour: (id: StepId) => void;
  goToTarget: (index: number) => void;
  endTour: () => void;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  hidden: boolean;
  hideGuide: () => void;
  showGuide: () => void;
  resetProgress: () => void;
  welcomeOpen: boolean;
  closeWelcome: () => void;
}

export const OnboardingContext = createContext<OnboardingContextValue | null>(null);

export function useOnboarding() {
  const ctx = useContext(OnboardingContext);
  if (!ctx) throw new Error("useOnboarding must be used inside OnboardingProvider");
  return ctx;
}
