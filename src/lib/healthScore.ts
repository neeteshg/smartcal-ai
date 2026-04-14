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

  // Breaks (0–2.5): ideal is 15+ min gap every 90-120 min
  // Find longest back-to-back stretch (no gap >= 15 min)
  let maxBackToBack = 0;
  let currentStretchStart = toMin(sorted[0].startHour, sorted[0].startMin);
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = toMin(sorted[i - 1].endHour, sorted[i - 1].endMin);
    const currStart = toMin(sorted[i].startHour, sorted[i].startMin);
    const gap = currStart - prevEnd;
    
    // Explicit break events count as a break even if they don't leave a calendar gap
    const isBreakEvent = sorted[i - 1].type === 'break' || sorted[i - 1].type === 'meal';
    
    if (gap >= 15 || isBreakEvent) {
      const stretchLen = prevEnd - currentStretchStart;
      maxBackToBack = Math.max(maxBackToBack, stretchLen);
      currentStretchStart = currStart; // reset stretch
    }
  }
  const lastEnd = toMin(sorted[sorted.length - 1].endHour, sorted[sorted.length - 1].endMin);
  maxBackToBack = Math.max(maxBackToBack, lastEnd - currentStretchStart);

  const goodBreaks = gaps.filter(g => g >= 15).length + sorted.filter(e => e.type === 'break').length;
  let breaks: number;
  if (maxBackToBack >= 240) {
    breaks = 0; // Working 4+ hours straight is highly penalised
  } else if (goodBreaks >= 3 || maxBackToBack <= 120) {
    breaks = 2.5; // Frequent breaks or no stretch longer than 2h
  } else if (goodBreaks >= 2) {
    breaks = 2.0;
  } else if (goodBreaks >= 1 || maxBackToBack <= 180) {
    breaks = 1.25;
  } else {
    breaks = 0.5;
  }

  // Focus Time (0–2.5): based on dedicated work blocks (Study, Class, Meeting)
  // We want to reward structured blocks of deep work (>= 45 mins), instead of rewarding empty gaps.
  let focusMins = 0;
  for (const e of sorted) {
    if (['study', 'class', 'meeting'].includes(e.type) || /study|class|work|focus|meeting/.test(e.title.toLowerCase())) {
      const dur = toMin(e.endHour, e.endMin) - toMin(e.startHour, e.startMin);
      if (dur >= 30) {
        focusMins += dur;
      }
    }
  }

  let focusTime: number;
  if (focusMins >= 180) {
    focusTime = 2.5; // 3+ hours of dedicated focus is ideal for a day
  } else if (focusMins >= 120) {
    focusTime = 2.0; 
  } else if (focusMins >= 60) {
    focusTime = 1.25;
  } else if (focusMins > 0) {
    focusTime = 0.5;
  } else {
    focusTime = 0;
  }

  // Recovery (0–2.5): Personal time (Meals, Fitness, deliberately scheduled Breaks) OR long >60 min unstructured gaps.
  const allGaps = [...gaps];
  const dayStart = Math.min(toMin(sorted[0].startHour, sorted[0].startMin), 480); // baseline 8am
  const dayEnd = Math.max(lastEnd, 1320); // baseline 10pm
  const beforeFirst = toMin(sorted[0].startHour, sorted[0].startMin) - dayStart;
  if (beforeFirst > 0) allGaps.push(beforeFirst);
  const afterLast = dayEnd - lastEnd;
  if (afterLast > 0) allGaps.push(afterLast);

  const hasMeal = categories.has('meal');
  const hasFitness = categories.has('fitness');
  const hasLongGap = allGaps.some(g => g >= 60);
  
  let recovery: number;
  if (hasMeal && (hasLongGap || hasFitness)) {
    recovery = 2.5;
  } else if (hasMeal || hasLongGap || hasFitness) {
    recovery = 1.5;
  } else {
    recovery = 0;
  }

  const rawScore = balance + breaks + focusTime + recovery;
  const score = Math.round(rawScore * 10) / 10;

  return { score, balance, breaks, focusTime, recovery };
}
