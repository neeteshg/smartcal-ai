import { CalEvent } from '@/lib/data';

interface TimeSlot {
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
}

const toMinutes = (h: number, m: number) => h * 60 + m;
const fromMinutes = (mins: number): { hour: number; min: number } => ({
  hour: Math.floor(mins / 60),
  min: mins % 60,
});

const EARLIEST = toMinutes(8, 0);
const LATEST = toMinutes(22, 0);

// Dynamic travel buffer based on user's transport mode
function getTravelBuffer(): number {
  try {
    // Read transport preference from localStorage (set during onboarding)
    const walkingSpeed = typeof window !== 'undefined'
      ? JSON.parse(localStorage.getItem('smartcal-profile-preferences') || '{}').walkingSpeed
      : null;
    if (walkingSpeed === 'Fast') return 5;  // Drive/Bike
    if (walkingSpeed === 'Slow') return 20; // Slow walker
    return 15; // Normal walk (default)
  } catch {
    return 15;
  }
}

const TRAVEL_BUFFER = getTravelBuffer();

export function findNextFreeSlot(
  events: CalEvent[],
  durationMinutes: number = 60,
  dayOfWeek: number = 0
): TimeSlot | null {
  const dayEvents = events
    .filter((e) => (e.dayOfWeek ?? 0) === dayOfWeek)
    .map((e) => ({
      start: toMinutes(e.startHour, e.startMin),
      end: toMinutes(e.endHour, e.endMin),
      type: e.type,
    }))
    .sort((a, b) => a.start - b.start);

  const gaps: { start: number; end: number; priority: number }[] = [];

  // Find gaps between events
  for (let i = 0; i < dayEvents.length - 1; i++) {
    const gapStart = dayEvents[i].end;
    const gapEnd = dayEvents[i + 1].start - TRAVEL_BUFFER;
    const available = gapEnd - gapStart;
    if (available >= durationMinutes) {
      const isClassGap =
        dayEvents[i].type === 'class' && dayEvents[i + 1].type === 'class';
      gaps.push({ start: gapStart, end: gapEnd, priority: isClassGap ? 1 : 3 });
    }
  }

  // After last event
  if (dayEvents.length > 0) {
    const lastEnd = dayEvents[dayEvents.length - 1].end;
    if (lastEnd + durationMinutes <= LATEST) {
      gaps.push({ start: lastEnd, end: lastEnd + durationMinutes, priority: 2 });
    }
  }

  // Before first event
  if (dayEvents.length > 0) {
    const firstStart = dayEvents[0].start - TRAVEL_BUFFER;
    if (EARLIEST + durationMinutes <= firstStart) {
      gaps.push({ start: EARLIEST, end: firstStart, priority: 4 });
    }
  }

  // If no events at all
  if (dayEvents.length === 0) {
    gaps.push({ start: toMinutes(9, 0), end: toMinutes(9, 0) + durationMinutes, priority: 4 });
  }

  // Sort by priority
  gaps.sort((a, b) => a.priority - b.priority);

  if (gaps.length === 0) return null;

  const best = gaps[0];
  const s = fromMinutes(best.start);
  const e = fromMinutes(best.start + durationMinutes);

  return {
    startHour: s.hour,
    startMin: s.min,
    endHour: e.hour,
    endMin: e.min,
  };
}

export function formatSlotTime(slot: TimeSlot): string {
  const fmt = (h: number, m: number) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return m > 0 ? `${hour12}:${String(m).padStart(2, '0')} ${period}` : `${hour12} ${period}`;
  };
  return `${fmt(slot.startHour, slot.startMin)} – ${fmt(slot.endHour, slot.endMin)}`;
}
