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

export function detectConflicts(newEvent: CalEvent, events: CalEvent[]): Conflict[] {
  const nStart = toMin(newEvent.startHour, newEvent.startMin);
  const nEnd = toMin(newEvent.endHour, newEvent.endMin);

  return events
    .filter((e) => e.id !== newEvent.id)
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

/** Primary resolution: move the later event to 15 min after the earlier one ends (rounded to nearest 5 min) */
export function generateResolutions(conflict: Conflict): Resolution {
  const { existingEvent, newEvent } = conflict;
  const existingEnd = toMin(existingEvent.endHour, existingEvent.endMin);
  const duration = toMin(newEvent.endHour, newEvent.endMin) - toMin(newEvent.startHour, newEvent.startMin);

  const rescheduleStart = roundUpTo5(existingEnd + 15);
  const rescheduleEnd = rescheduleStart + duration;
  const rsH = Math.floor(rescheduleStart / 60);
  const rsM = rescheduleStart % 60;
  const reH = Math.floor(rescheduleEnd / 60);
  const reM = rescheduleEnd % 60;

  return {
    id: 'reschedule',
    label: `Reschedule to ${formatTime(rsH, rsM)}`,
    description: `Move "${newEvent.title}" to ${formatTime(rsH, rsM)} – ${formatTime(reH, reM)}`,
    impact: 'Travel buffer included. No other events affected.',
    recommended: true,
    newStartHour: rsH,
    newStartMin: rsM,
    newEndHour: reH,
    newEndMin: reM,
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
