/**
 * AI Study Block Scheduling Logic
 * 
 * Priority order for placement:
 * 1. Gaps between classes (>= 45 min after travel buffers)
 * 2. Post-last-class window (30-90 min)
 * 3. User's peak study hours
 * 4. Any remaining open slot
 * 
 * Constraints:
 * - Min 30 min, max 2 hours per block
 * - Never before 8 AM or after 10 PM
 * - 15 min buffer before next fixed event
 * - Account for travel time between buildings
 */

import { CalEvent } from './data';

export interface StudySlot {
  startHour: number;
  startMin: number;
  endHour: number;
  endMin: number;
  priority: 'between-classes' | 'post-class' | 'peak-hours' | 'open-slot';
  contextNote?: string;
  beforeClass?: string;
  afterClass?: string;
}

const MIN_STUDY_MINUTES = 30;
const MAX_STUDY_MINUTES = 120;
const EARLIEST_HOUR = 8;
const LATEST_HOUR = 22;
const BUFFER_BEFORE_FIXED = 15; // minutes

function toMinutes(h: number, m: number): number {
  return h * 60 + m;
}

function fromMinutes(mins: number): { hour: number; min: number } {
  return { hour: Math.floor(mins / 60), min: mins % 60 };
}

function isFixedEvent(e: CalEvent): boolean {
  return e.type === 'class' && !e.aiGenerated;
}

function isClassEvent(e: CalEvent): boolean {
  return e.type === 'class';
}

/**
 * Find all available study slots in a day's events, prioritized by scheduling rules.
 */
export function findStudySlots(
  dayEvents: CalEvent[],
  peakHours: 'Morning' | 'Afternoon' | 'Evening' | 'Night' = 'Afternoon',
  requestedMinutes: number = 90
): StudySlot[] {
  const slots: StudySlot[] = [];
  const duration = Math.min(Math.max(requestedMinutes, MIN_STUDY_MINUTES), MAX_STUDY_MINUTES);

  // Sort events by start time
  const sorted = [...dayEvents].sort(
    (a, b) => toMinutes(a.startHour, a.startMin) - toMinutes(b.startHour, b.startMin)
  );

  // Get only class/fixed events for gap detection
  const classEvents = sorted.filter(isClassEvent);
  // Get all events for conflict detection
  const allOccupied = sorted.map((e) => ({
    start: toMinutes(e.startHour, e.startMin),
    end: toMinutes(e.endHour, e.endMin),
    event: e,
  }));

  const isSlotFree = (start: number, end: number): boolean => {
    return !allOccupied.some(
      (o) => start < o.end && end > o.start
    );
  };

  // PRIORITY 1: Gaps between classes (>= 45 min)
  for (let i = 0; i < classEvents.length - 1; i++) {
    const current = classEvents[i];
    const next = classEvents[i + 1];

    let gapStart = toMinutes(current.endHour, current.endMin);
    const gapEnd = toMinutes(next.startHour, next.startMin);

    // Account for travel buffers already in the schedule
    const travelAfter = sorted.find(
      (e) =>
        e.type === 'travel' &&
        toMinutes(e.startHour, e.startMin) >= gapStart &&
        toMinutes(e.endHour, e.endMin) <= gapEnd
    );
    if (travelAfter) {
      gapStart = toMinutes(travelAfter.endHour, travelAfter.endMin);
    }

    // Leave 15 min buffer before next fixed event
    const usableEnd = gapEnd - BUFFER_BEFORE_FIXED;
    const availableMinutes = usableEnd - gapStart;

    if (availableMinutes >= MIN_STUDY_MINUTES) {
      const studyDuration = Math.min(availableMinutes, duration);
      const end = fromMinutes(gapStart + studyDuration);
      const start = fromMinutes(gapStart);

      if (start.hour >= EARLIEST_HOUR && end.hour < LATEST_HOUR && isSlotFree(gapStart, gapStart + studyDuration)) {
        slots.push({
          startHour: start.hour,
          startMin: start.min,
          endHour: end.hour,
          endMin: end.min,
          priority: 'between-classes',
          afterClass: current.title,
          beforeClass: next.title,
          contextNote: `Scheduled between ${current.title.split(' - ').pop() || current.title} and ${next.title.split(' - ').pop() || next.title} — your peak campus time`,
        });
      }
    }
  }

  // PRIORITY 2: Post-last-class window
  if (classEvents.length > 0) {
    const lastClass = classEvents[classEvents.length - 1];
    let postStart = toMinutes(lastClass.endHour, lastClass.endMin);

    // Account for travel after last class
    const travelAfterLast = sorted.find(
      (e) =>
        e.type === 'travel' &&
        toMinutes(e.startHour, e.startMin) >= postStart &&
        toMinutes(e.startHour, e.startMin) <= postStart + 15
    );
    if (travelAfterLast) {
      postStart = toMinutes(travelAfterLast.endHour, travelAfterLast.endMin);
    }

    const postEnd = Math.min(postStart + duration, toMinutes(LATEST_HOUR, 0));
    const postDuration = postEnd - postStart;

    if (postDuration >= MIN_STUDY_MINUTES && isSlotFree(postStart, postEnd)) {
      const start = fromMinutes(postStart);
      const end = fromMinutes(postEnd);
      slots.push({
        startHour: start.hour,
        startMin: start.min,
        endHour: end.hour,
        endMin: end.min,
        priority: 'post-class',
        contextNote: `Right after your last class — stay in campus mode`,
      });
    }
  }

  // PRIORITY 3: User's peak study hours
  const peakRanges: Record<string, [number, number]> = {
    Morning: [toMinutes(8, 0), toMinutes(12, 0)],
    Afternoon: [toMinutes(13, 0), toMinutes(17, 0)],
    Evening: [toMinutes(17, 0), toMinutes(21, 0)],
    Night: [toMinutes(20, 0), toMinutes(22, 0)],
  };

  const [peakStart, peakEnd] = peakRanges[peakHours] || peakRanges.Afternoon;

  // Scan through peak range for open slots
  for (let t = peakStart; t + MIN_STUDY_MINUTES <= peakEnd; t += 15) {
    const slotEnd = Math.min(t + duration, peakEnd);
    if (slotEnd - t >= MIN_STUDY_MINUTES && isSlotFree(t, slotEnd)) {
      // Check 15 min buffer before next fixed event
      const nextFixed = allOccupied.find((o) => isFixedEvent(o.event) && o.start > t && o.start < slotEnd + BUFFER_BEFORE_FIXED);
      if (!nextFixed) {
        const start = fromMinutes(t);
        const end = fromMinutes(slotEnd);
        slots.push({
          startHour: start.hour,
          startMin: start.min,
          endHour: end.hour,
          endMin: end.min,
          priority: 'peak-hours',
          contextNote: `Your preferred ${peakHours.toLowerCase()} study window`,
        });
        break; // Only suggest one peak-hours slot
      }
    }
  }

  // PRIORITY 4: Any remaining open slot (8 AM - 10 PM)
  for (let t = toMinutes(EARLIEST_HOUR, 0); t + MIN_STUDY_MINUTES <= toMinutes(LATEST_HOUR, 0); t += 15) {
    const slotEnd = Math.min(t + duration, toMinutes(LATEST_HOUR, 0));
    if (slotEnd - t >= MIN_STUDY_MINUTES && isSlotFree(t, slotEnd)) {
      const nextFixed = allOccupied.find((o) => isFixedEvent(o.event) && o.start > t && o.start < slotEnd + BUFFER_BEFORE_FIXED);
      if (!nextFixed) {
        // Don't duplicate already-found slots
        const alreadyFound = slots.some(
          (s) => toMinutes(s.startHour, s.startMin) === t
        );
        if (!alreadyFound) {
          const start = fromMinutes(t);
          const end = fromMinutes(slotEnd);
          slots.push({
            startHour: start.hour,
            startMin: start.min,
            endHour: end.hour,
            endMin: end.min,
            priority: 'open-slot',
          });
          break; // Only suggest one fallback slot
        }
      }
    }
  }

  return slots;
}

/**
 * Determine the context note for an existing study event based on surrounding classes.
 */
export function getStudyContextNote(
  studyEvent: CalEvent,
  allEvents: CalEvent[]
): string | undefined {
  if (studyEvent.type !== 'study' || !studyEvent.aiGenerated) return undefined;

  const studyStart = toMinutes(studyEvent.startHour, studyEvent.startMin);
  const studyEnd = toMinutes(studyEvent.endHour, studyEvent.endMin);

  const classes = allEvents
    .filter((e) => e.type === 'class' && !e.aiGenerated)
    .sort((a, b) => toMinutes(a.startHour, a.startMin) - toMinutes(b.startHour, b.startMin));

  // Check if this study block is between two classes
  const classBefore = classes.find(
    (c) => toMinutes(c.endHour, c.endMin) <= studyStart + 30 && toMinutes(c.endHour, c.endMin) >= studyStart - 30
  );
  const classAfter = classes.find(
    (c) => toMinutes(c.startHour, c.startMin) >= studyEnd - 15 && toMinutes(c.startHour, c.startMin) <= studyEnd + 30
  );

  if (classBefore && classAfter) {
    const beforeName = classBefore.title.split(' - ').pop() || classBefore.title;
    const afterName = classAfter.title.split(' - ').pop() || classAfter.title;
    return `Scheduled between ${beforeName} and ${afterName} — your peak campus time`;
  }

  if (classBefore) {
    return `Right after your last class — stay in campus mode`;
  }

  return undefined;
}
