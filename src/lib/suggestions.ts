import { CalEvent } from '@/lib/data';

function toMin(h: number, m: number): number {
  return h * 60 + m;
}

function fromMin(total: number): { hour: number; min: number } {
  return { hour: Math.floor(total / 60), min: total % 60 };
}

export function generateSuggestions(events: CalEvent[]): CalEvent[] {
  const suggestions: CalEvent[] = [];
  if (events.length === 0) return suggestions;

  const sorted = [...events].sort((a, b) => toMin(a.startHour, a.startMin) - toMin(b.startHour, b.startMin));

  // (1) Study blocks & (2) Travel buffers
  for (let i = 0; i < sorted.length - 1; i++) {
    const curr = sorted[i];
    const next = sorted[i + 1];
    const gapStart = toMin(curr.endHour, curr.endMin);
    const gapEnd = toMin(next.startHour, next.startMin);
    const gap = gapEnd - gapStart;

    // Travel buffer
    if (curr.location && next.location && curr.location !== next.location && gap < 15) {
      const start = fromMin(gapStart);
      const end = fromMin(gapStart + 15);
      suggestions.push({
        id: `sugg-travel-${start.hour}${String(start.min).padStart(2, '0')}`,
        title: `Travel: ${curr.location} → ${next.location}`,
        startHour: start.hour,
        startMin: start.min,
        endHour: end.hour,
        endMin: end.min,
        type: 'travel',
        aiGenerated: true,
        aiAccepted: false,
      });
    }

    // Study block
    if (gap > 30) {
      const buffer = 15;
      const studyStart = fromMin(gapStart);
      const studyEnd = fromMin(gapEnd - buffer);
      suggestions.push({
        id: `sugg-study-${studyStart.hour}${String(studyStart.min).padStart(2, '0')}`,
        title: 'Study block',
        startHour: studyStart.hour,
        startMin: studyStart.min,
        endHour: studyEnd.hour,
        endMin: studyEnd.min,
        type: 'study',
        aiGenerated: true,
        aiAccepted: false,
      });
    }
  }

  // (3) Meal reminder
  const lunchStart = toMin(11, 30);
  const lunchEnd = toMin(13, 30);
  const hasLunch = sorted.some(e => {
    const t = e.title.toLowerCase();
    const eStart = toMin(e.startHour, e.startMin);
    const eEnd = toMin(e.endHour, e.endMin);
    return (t.includes('lunch') || t.includes('meal')) && eEnd > lunchStart && eStart < lunchEnd;
  });

  if (!hasLunch) {
    suggestions.push({
      id: 'sugg-meal-1200',
      title: 'Lunch break',
      startHour: 12,
      startMin: 0,
      endHour: 12,
      endMin: 30,
      type: 'meal',
      aiGenerated: true,
      aiAccepted: false,
    });
  }

  return suggestions;
}
