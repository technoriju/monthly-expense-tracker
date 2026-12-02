import { ChartPie, Mic, PlusCircle, ShieldCheck, type LucideIcon } from 'lucide-react-native';

export type OnboardingHighlightId = 'track' | 'voice' | 'budgets' | 'offline';
export type HighlightTone = 'primary' | 'income' | 'info' | 'accent';

export interface OnboardingHighlight {
  id: OnboardingHighlightId;
  icon: LucideIcon;
  tone: HighlightTone;
}

/** Core app capabilities summarized on the single onboarding screen. */
export const ONBOARDING_HIGHLIGHTS: readonly OnboardingHighlight[] = [
  { id: 'track', icon: PlusCircle, tone: 'primary' },
  { id: 'voice', icon: Mic, tone: 'income' },
  { id: 'budgets', icon: ChartPie, tone: 'info' },
  { id: 'offline', icon: ShieldCheck, tone: 'accent' },
];
