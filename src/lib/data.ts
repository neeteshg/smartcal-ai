export type EventType = 'class' | 'travel' | 'meal' | 'study' | 'break';

export interface CalEvent {
  id: string;
  title: string;
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  type: EventType;
  location?: string;
  calendar?: string;
  aiGenerated?: boolean;
  aiAccepted?: boolean;
  aiNote?: string;
  dayOfWeek?: number; // 0=Mon, 1=Tue, ... 6=Sun (for week view)
  startISO?: string;
  endISO?: string;
  googleEventId?: string;
  importedFromIcs?: boolean;
}

export const defaultEvents: CalEvent[] = [
  {
    id: 'demo-1',
    title: 'DSO-545 Statistical Computing',
    startHour: 9,
    startMin: 0,
    endHour: 10,
    endMin: 20,
    type: 'class',
    location: 'JKP Hall 110',
    calendar: 'USC',
    dayOfWeek: 0,
  },
  {
    id: 'demo-2',
    title: 'Walk to Library',
    startHour: 10,
    startMin: 20,
    endHour: 10,
    endMin: 35,
    type: 'travel',
    location: 'Leavey Library',
    dayOfWeek: 0,
  },
  {
    id: 'demo-3',
    title: 'Study: Problem Set #4',
    startHour: 10,
    startMin: 35,
    endHour: 12,
    endMin: 0,
    type: 'study',
    location: 'Leavey Library',
    aiGenerated: true,
    aiAccepted: false,
    aiNote: 'Between-class study block — your peak campus time',
    dayOfWeek: 0,
  },
  {
    id: 'demo-4',
    title: 'Lunch Break',
    startHour: 12,
    startMin: 0,
    endHour: 12,
    endMin: 45,
    type: 'meal',
    location: 'USC Village',
    dayOfWeek: 0,
  },
  {
    id: 'demo-5',
    title: 'GSBA-510 Strategy',
    startHour: 13,
    startMin: 0,
    endHour: 14,
    endMin: 30,
    type: 'class',
    location: 'HOH 421',
    calendar: 'USC',
    dayOfWeek: 0,
  },
  {
    id: 'demo-6',
    title: 'Walk to Fertitta Hall',
    startHour: 14,
    startMin: 30,
    endHour: 14,
    endMin: 45,
    type: 'travel',
    aiGenerated: true,
    aiAccepted: false,
    aiNote: 'Travel buffer: HOH → Fertitta (~12 min walk)',
    dayOfWeek: 0,
  },
  {
    id: 'demo-7',
    title: 'FBE-529 Corporate Finance',
    startHour: 15,
    startMin: 0,
    endHour: 16,
    endMin: 30,
    type: 'class',
    location: 'Fertitta Hall 212',
    calendar: 'USC',
    dayOfWeek: 0,
  },
  {
    id: 'demo-8',
    title: 'Evening Study Session',
    startHour: 18,
    startMin: 0,
    endHour: 19,
    endMin: 30,
    type: 'study',
    location: 'Doheny Library',
    aiGenerated: true,
    aiAccepted: false,
    aiNote: 'Your preferred evening study window',
    dayOfWeek: 0,
  },
];

export const weekEvents: CalEvent[] = [
  ...defaultEvents,
];

export type SuggestionCategory = 'travel' | 'meal' | 'study' | 'break' | 'conflict';

export interface AISuggestion {
  id: string;
  category: SuggestionCategory;
  title: string;
  subtitle: string;
  detail: string;
  priority: number; // higher = more urgent
  startHour?: number;
  startMin?: number;
  endHour?: number;
  endMin?: number;
}

export const aiSuggestions: AISuggestion[] = [];
export function formatTime(hour: number, min: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  const m = min.toString().padStart(2, '0');
  return `${h}:${m} ${period}`;
}

export function formatTimeShort(hour: number, min: number): string {
  const h = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
  return min > 0 ? `${h}:${min.toString().padStart(2, '0')}` : `${h}${hour >= 12 ? 'p' : 'a'}`;
}

export function eventDurationMinutes(e: CalEvent): number {
  return (e.endHour * 60 + e.endMin) - (e.startHour * 60 + e.startMin);
}

export const weeklyInsights = {
  healthScore: 0,
  totalEvents: 0,
  studyHours: 0,
  mealsPlanned: 0,
  freeTimeHours: 0,
  suggestionsAccepted: 0,
  suggestionsTotal: 0,
  timeBreakdown: [] as { label: string; hours: number; color: string }[],
  productivityByHour: [] as { hour: number; score: number }[],
  categoryAcceptance: [] as { category: string; accepted: number; total: number }[],
  dailyStudyHours: [] as number[],
  productivityInsight: '',
  weeklyComparison: '',
};
