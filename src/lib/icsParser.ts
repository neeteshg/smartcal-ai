import type { CalEvent } from '@/lib/data';

function parseIcsDt(val: string): Date | null {
  // Handles YYYYMMDDTHHMMSSZ and YYYYMMDDTHHMMSS
  const m = val.match(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/);
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${val.endsWith('Z') ? 'Z' : ''}`;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

function extractProp(block: string, prop: string): string {
  // Match prop with possible params (e.g. DTSTART;TZID=...)
  const re = new RegExp(`^${prop}[^:]*:(.+)$`, 'm');
  const m = block.match(re);
  return m ? m[1].trim() : '';
}

export function parseIcsFile(text: string): CalEvent[] {
  const events: CalEvent[] = [];
  const blocks = text.split('BEGIN:VEVENT');

  for (let i = 1; i < blocks.length; i++) {
    const block = blocks[i].split('END:VEVENT')[0];
    const summary = extractProp(block, 'SUMMARY') || '(No title)';
    const dtStartRaw = extractProp(block, 'DTSTART');
    const dtEndRaw = extractProp(block, 'DTEND');
    const location = extractProp(block, 'LOCATION') || undefined;

    const start = parseIcsDt(dtStartRaw);
    const end = parseIcsDt(dtEndRaw);
    if (!start || !end) continue;

    const dayOfWeek = (start.getDay() + 6) % 7;

    events.push({
      id: `ics-${i}-${start.getTime()}`,
      title: summary,
      startHour: start.getHours(),
      startMin: start.getMinutes(),
      endHour: end.getHours(),
      endMin: end.getMinutes(),
      type: 'class',
      location,
      calendar: 'Imported',
      dayOfWeek,
      startISO: start.toISOString(),
      endISO: end.toISOString(),
      importedFromIcs: true,
    });
  }

  return events;
}
