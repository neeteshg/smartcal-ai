import { CalEvent } from '@/lib/data';

interface HealthScoreResult {
  score: number;
  balance: number;
  breaks: number;
  focusTime: number;
  recovery: number;
}

function toMin(h: number, m: number): number {
  return h * 60 + m;
}

function detectCategories(events: CalEvent[]): Set<string> {
  const cats = new Set<string>();
  for (const e of events) {
    const t = e.title.toLowerCase();
    if (e.type === 'meal' || /lunch|dinner|breakfast|meal/.test(t)) cats.add('meal');
    else if (e.type === 'study' || /study|review|homework/.test(t)) cats.add('study');
    else if (e.type === 'class' || /class|lecture|exam|lab/.test(t)) cats.add('class');
    else if (/meeting/.test(t)) cats.add('meeting');
    else if (/gym|workout|exercise/.test(t)) cats.add('fitness');
    else if (e.type === 'travel') cats.add('travel');
    else if (e.type === 'break') cats.add('break');
    else cats.add(e.type);
  }
  return cats;
}

export function calculateHealthScore(events: CalEvent[]): HealthScoreResult {
  if (events.length === 0) {
    return { score: 0, balance: 0, breaks: 0, focusTime: 0, recovery: 0 };
  }

  // Sort by start time
  const sorted = [...events].sort((a, b) => toMin(a.startHour, a.startMin) - toMin(b.startHour, b.startMin));

  // Balance (0–2.5): based on category diversity
  const categories = detectCategories(sorted);
  const catCount = categories.size;
  const balance = catCount >= 5 ? 2.5 : catCount >= 3 ? 2.0 : catCount >= 2 ? 1.0 : 0.5;

  // Compute gaps between consecutive events
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = toMin(sorted[i - 1].endHour, sorted[i - 1].endMin);
    const currStart = toMin(sorted[i].startHour, sorted[i].startMin);
    const gap = currStart - prevEnd;
    if (gap > 0) gaps.push(gap);
  }

  // Breaks (0–2.5): ideal is 15+ min gap every 90 min
  // Find longest back-to-back stretch (no gap >= 15 min)
  let maxBackToBack = 0;
  let currentStretchStart = toMin(sorted[0].startHour, sorted[0].startMin);
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = toMin(sorted[i - 1].endHour, sorted[i - 1].endMin);
    const currStart = toMin(sorted[i].startHour, sorted[i].startMin);
    const gap = currStart - prevEnd;
    if (gap >= 15) {
      const stretchLen = prevEnd - currentStretchStart;
      maxBackToBack = Math.max(maxBackToBack, stretchLen);
      currentStretchStart = currStart;
    }
  }
  const lastEnd = toMin(sorted[sorted.length - 1].endHour, sorted[sorted.length - 1].endMin);
  maxBackToBack = Math.max(maxBackToBack, lastEnd - currentStretchStart);

  const goodBreaks = gaps.filter(g => g >= 15).length;
  let breaks: number;
  if (maxBackToBack >= 240) {
    breaks = 0;
  } else if (goodBreaks >= 3) {
    breaks = 2.5;
  } else if (goodBreaks >= 2) {
    breaks = 2.0;
  } else if (goodBreaks >= 1) {
    breaks = 1.25;
  } else {
    breaks = 0.5;
  }

  // Focus Time (0–2.5): based on longest uninterrupted free block
  // Compute free blocks between first event start and last event end
  const allGaps = [...gaps];
  // Also consider time before first event and after last event within a reasonable day (8am-10pm)
  const dayStart = Math.min(toMin(sorted[0].startHour, sorted[0].startMin), 480);
  const dayEnd = Math.max(lastEnd, 1320);
  const beforeFirst = toMin(sorted[0].startHour, sorted[0].startMin) - dayStart;
  if (beforeFirst > 0) allGaps.push(beforeFirst);
  const afterLast = dayEnd - lastEnd;
  if (afterLast > 0) allGaps.push(afterLast);

  const longestGap = allGaps.length > 0 ? Math.max(...allGaps) : 0;
  let focusTime: number;
  if (longestGap >= 60) {
    focusTime = 2.5;
  } else if (longestGap >= 45) {
    focusTime = 1.25;
  } else {
    focusTime = 0;
  }

  // Recovery (0–2.5): personal time (meals or gaps > 60 min)
  const hasMeal = sorted.some(e => e.type === 'meal' || /lunch|dinner|breakfast|meal/.test(e.title.toLowerCase()));
  const hasLongGap = allGaps.some(g => g >= 60);
  let recovery: number;
  if (hasMeal && hasLongGap) {
    recovery = 2.5;
  } else if (hasMeal || hasLongGap) {
    recovery = 1.5;
  } else {
    recovery = 0;
  }

  const rawScore = balance + breaks + focusTime + recovery;
  const score = Math.round(rawScore * 10) / 10;

  return { score, balance, breaks, focusTime, recovery };
}
