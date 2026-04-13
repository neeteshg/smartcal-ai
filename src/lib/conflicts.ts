import { CalEvent, formatTime } from './data';

export interface Conflict {
  existingEvent: CalEvent;
  newEvent: CalEvent;
  overlapMinutes: number;
}

export interface Resolution {
  id: string;
  label: string;
  description: string;
  impact: string;
  recommended: boolean;
  warning?: boolean;
  newStartHour?: number;
  newStartMin?: number;
  newEndHour?: number;
  newEndMin?: number;
}

function toMin(h: number, m: number) {
  return h * 60 + m;
}

/** Check if two events are on the same calendar day */
function sameDay(a: CalEvent, b: CalEvent): boolean {
  // If both have ISO dates, compare by actual date
  if (a.startISO && b.startISO) {
    const aDate = new Date(a.startISO);
    const bDate = new Date(b.startISO);
    return (
      aDate.getFullYear() === bDate.getFullYear() &&
      aDate.getMonth() === bDate.getMonth() &&
      aDate.getDate() === bDate.getDate()
    );
  }
  // If both have dayOfWeek, compare by day of week
  if (a.dayOfWeek !== undefined && b.dayOfWeek !== undefined) {
    return a.dayOfWeek === b.dayOfWeek;
  }
  // If one has ISO and the other has dayOfWeek, compare day-of-week
  if (a.startISO && b.dayOfWeek !== undefined) {
    return ((new Date(a.startISO).getDay() + 6) % 7) === b.dayOfWeek;
  }
  if (b.startISO && a.dayOfWeek !== undefined) {
    return ((new Date(b.startISO).getDay() + 6) % 7) === a.dayOfWeek;
  }
  // No date info on either — assume same day (legacy fallback)
  return true;
}

export function detectConflicts(newEvent: CalEvent, events: CalEvent[]): Conflict[] {
  const nStart = toMin(newEvent.startHour, newEvent.startMin);
  const nEnd = toMin(newEvent.endHour, newEvent.endMin);

  return events
    .filter((e) => e.id !== newEvent.id && sameDay(e, newEvent))
    .map((e) => {
      const eStart = toMin(e.startHour, e.startMin);
      const eEnd = toMin(e.endHour, e.endMin);
      const overlapStart = Math.max(nStart, eStart);
      const overlapEnd = Math.min(nEnd, eEnd);
      const overlapMinutes = overlapEnd - overlapStart;
      if (overlapMinutes > 0) {
        return { existingEvent: e, newEvent, overlapMinutes };
      }
      return null;
    })
    .filter(Boolean) as Conflict[];
}

/** Round up to nearest 5 minutes */
function roundUpTo5(minutes: number): number {
  return Math.ceil(minutes / 5) * 5;
}

/** Primary resolution: move the later event to after the earlier one ends, verified clear of ALL other events */
export function generateResolutions(conflict: Conflict, allEvents: CalEvent[] = []): Resolution {
  const { existingEvent, newEvent } = conflict;
  const existingEnd = toMin(existingEvent.endHour, existingEvent.endMin);
  const duration = toMin(newEvent.endHour, newEvent.endMin) - toMin(newEvent.startHour, newEvent.startMin);

  // Get all same-day events (excluding the conflicting newEvent itself)
  const sameDayEvents = allEvents
    .filter((e) => e.id !== newEvent.id && sameDay(e, newEvent))
    .map((e) => ({ start: toMin(e.startHour, e.startMin), end: toMin(e.endHour, e.endMin) }))
    .sort((a, b) => a.start - b.start);

  // Start scanning from 15 min after the existing event ends
  let candidateStart = roundUpTo5(existingEnd + 15);
  const MAX_TIME = 22 * 60; // 10 PM

  // Scan forward in 15-min increments until we find a clear slot
  while (candidateStart + duration <= MAX_TIME) {
    const candidateEnd = candidateStart + duration;
    const hasOverlap = sameDayEvents.some(
      (e) => candidateStart < e.end && candidateEnd > e.start
    );
    if (!hasOverlap) break;
    candidateStart = roundUpTo5(candidateStart + 15);
  }

  const rescheduleStart = candidateStart;
  const rescheduleEnd = rescheduleStart + duration;
  const rsH = Math.floor(rescheduleStart / 60);
  const rsM = rescheduleStart % 60;
  const reH = Math.floor(rescheduleEnd / 60);
  const reM = rescheduleEnd % 60;

  const isValid = rescheduleEnd <= MAX_TIME;

  return {
    id: 'reschedule',
    label: `Reschedule to ${formatTime(rsH, rsM)}`,
    description: isValid
      ? `Move "${newEvent.title}" to ${formatTime(rsH, rsM)} – ${formatTime(reH, reM)}`
      : `No available slot found today for "${newEvent.title}"`,
    impact: isValid ? 'No other events affected.' : 'Consider moving to another day.',
    recommended: isValid,
    warning: !isValid,
    newStartHour: isValid ? rsH : undefined,
    newStartMin: isValid ? rsM : undefined,
    newEndHour: isValid ? reH : undefined,
    newEndMin: isValid ? reM : undefined,
  };
}

/** Alternative resolutions for the 'Other options' link */
export function getAlternativeResolutions(conflict: Conflict): Resolution[] {
  const { existingEvent, newEvent } = conflict;

  const newEndMin = toMin(newEvent.startHour, newEvent.startMin);
  const shortenH = Math.floor(newEndMin / 60);
  const shortenM = newEndMin % 60;
  const cutMinutes = toMin(existingEvent.endHour, existingEvent.endMin) - newEndMin;

  return [
    {
      id: 'shorten',
      label: `Leave ${existingEvent.title} ${cutMinutes} min early`,
      description: `End "${existingEvent.title}" at ${formatTime(shortenH, shortenM)} instead`,
      impact: `You'll miss the last ${cutMinutes} minutes of ${existingEvent.title}.`,
      recommended: false,
    },
    {
      id: 'keep',
      label: 'Keep both (not recommended)',
      description: 'Save the overlapping events as-is',
      impact: `${conflict.overlapMinutes}-minute overlap. You cannot attend both fully.`,
      recommended: false,
      warning: true,
    },
  ];
}

/** Find all conflicts among existing events (for proactive warnings) */
export function findAllConflicts(events: CalEvent[]): Conflict[] {
  const conflicts: Conflict[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const a = events[i];
      const b = events[j];
      if (!sameDay(a, b)) continue;
      const aStart = toMin(a.startHour, a.startMin);
      const aEnd = toMin(a.endHour, a.endMin);
      const bStart = toMin(b.startHour, b.startMin);
      const bEnd = toMin(b.endHour, b.endMin);
      const overlapStart = Math.max(aStart, bStart);
      const overlapEnd = Math.min(aEnd, bEnd);
      if (overlapEnd - overlapStart > 0) {
        const key = [a.id, b.id].sort().join('-');
        if (!seen.has(key)) {
          seen.add(key);
          conflicts.push({ existingEvent: a, newEvent: b, overlapMinutes: overlapEnd - overlapStart });
        }
      }
    }
  }
  return conflicts;
}
