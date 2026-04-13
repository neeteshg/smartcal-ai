import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Check, Pencil, X } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';
import { CalEvent } from '@/lib/data';
import { findAllConflicts } from '@/lib/conflicts';
import { writeEventToGoogle, calEventToGoogleEvent } from '@/lib/googleCalendar';
import { supabase } from '@/integrations/supabase/client';

interface ParsedEvent {
  title: string;
  date: string;
  dateOffset: number;
  startHour: number;
  startMin: number;
  durationMin: number;
  type: CalEvent['type'];
}

function parseNaturalLanguage(input: string): ParsedEvent | null {
  const text = input.trim().toLowerCase();
  if (!text) return null;

  let startHour = 9;
  let startMin = 0;
  let durationMin = 60;
  let dateOffset = 0;
  let dateLabel = 'today';

  // Parse time — "2pm", "2:30pm", "14:00"
  const timeMatch = text.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i);
  const time24Match = !timeMatch ? text.match(/(\d{1,2}):(\d{2})/) : null;

  if (timeMatch) {
    let h = parseInt(timeMatch[1]);
    const m = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
    const period = timeMatch[3].toLowerCase();
    if (period === 'pm' && h < 12) h += 12;
    if (period === 'am' && h === 12) h = 0;
    startHour = h;
    startMin = m;
  } else if (time24Match) {
    startHour = parseInt(time24Match[1]);
    startMin = parseInt(time24Match[2]);
  } else if (/\bmorning\b/.test(text)) {
    startHour = 9; startMin = 0;
  } else if (/\bafternoon\b/.test(text)) {
    startHour = 14; startMin = 0;
  } else if (/\bevening\b/.test(text)) {
    startHour = 18; startMin = 0;
  } else if (/\bnight\b/.test(text)) {
    startHour = 20; startMin = 0;
  }

  // Parse duration — "for 1 hour", "for 30 min", "for 1.5 hours", "for 2h"
  const durMatch = text.match(/for\s+(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)/i);
  if (durMatch) {
    const val = parseFloat(durMatch[1]);
    const unit = durMatch[2].toLowerCase();
    if (unit.startsWith('h')) durationMin = Math.round(val * 60);
    else durationMin = Math.round(val);
  }

  // Parse date
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  if (/\btomorrow\b/.test(text)) {
    dateOffset = 1;
    dateLabel = 'tomorrow';
  } else if (/\btoday\b/.test(text)) {
    dateOffset = 0;
    dateLabel = 'today';
  } else {
    const inDaysMatch = text.match(/in\s+(\d+)\s+days?/);
    if (inDaysMatch) {
      dateOffset = parseInt(inDaysMatch[1]);
      dateLabel = `in ${dateOffset} day${dateOffset > 1 ? 's' : ''}`;
    } else {
      const today = new Date().getDay();
      for (const [i, day] of days.entries()) {
        if (text.includes(day)) {
          dateOffset = ((i - today) + 7) % 7;
          if (dateOffset === 0) dateOffset = 7;
          dateLabel = day.charAt(0).toUpperCase() + day.slice(1);
          break;
        }
      }
    }
  }

  // Detect event type
  let type: CalEvent['type'] = 'class';
  if (/\b(study|review|prep|homework|assignment|reading)\b/.test(text)) type = 'study';
  else if (/\b(lunch|dinner|breakfast|coffee|eat|meal|food)\b/.test(text)) type = 'meal';
  else if (/\b(walk|drive|commute|travel|bus|uber)\b/.test(text)) type = 'travel';
  else if (/\b(break|rest|nap|relax)\b/.test(text)) type = 'break';

  // Extract title: remove parsed keywords
  let title = input.trim()
    .replace(/\b(today|tomorrow|in\s+\d+\s+days?)\b/gi, '')
    .replace(/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi, '')
    .replace(/\b(morning|afternoon|evening|night)\b/gi, '')
    .replace(/(\d{1,2}(?::\d{2})?\s*(?:am|pm))/gi, '')
    .replace(/\bfor\s+\d+(?:\.\d+)?\s*(?:hours?|hrs?|h|minutes?|mins?|m)\b/gi, '')
    .replace(/\bat\b/gi, '')
    .replace(/\bon\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!title) title = 'New Event';
  title = title.charAt(0).toUpperCase() + title.slice(1);

  return { title, date: dateLabel, dateOffset, startHour, startMin, durationMin, type };
}

function formatHour(h: number, m: number): string {
  const period = h >= 12 ? 'PM' : 'AM';
  const display = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return m > 0 ? `${display}:${m.toString().padStart(2, '0')} ${period}` : `${display} ${period}`;
}

const NaturalLanguageInput: React.FC = () => {
  const { addEvent, setDateOffset, events, loadGoogleEvents } = useCalendarStore();
  const [value, setValue] = useState('');
  const [parsed, setParsed] = useState<ParsedEvent | null>(null);
  const [error, setError] = useState(false);
  const [added, setAdded] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed) return;

    const result = parseNaturalLanguage(trimmed);
    if (!result) {
      setError(true);
      setTimeout(() => setError(false), 3000);
      return;
    }
    setParsed(result);
  };

  const handleAdd = async () => {
    if (!parsed) return;
    const endTotalMin = parsed.startHour * 60 + parsed.startMin + parsed.durationMin;
    const endHour = Math.floor(endTotalMin / 60);
    const endMin = endTotalMin % 60;

    // Compute the actual target date for this event
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + parsed.dateOffset);
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth();
    const day = targetDate.getDate();

    const startDate = new Date(year, month, day, parsed.startHour, parsed.startMin);
    const endDate = new Date(year, month, day, endHour, endMin);
    const dayOfWeek = (targetDate.getDay() + 6) % 7; // Monday=0

    const event: CalEvent = {
      id: `nl-${Date.now()}`,
      title: parsed.title,
      startHour: parsed.startHour,
      startMin: parsed.startMin,
      endHour,
      endMin,
      type: parsed.type,
      startISO: startDate.toISOString(),
      endISO: endDate.toISOString(),
      dayOfWeek,
    };

    addEvent(event);
    setDateOffset(parsed.dateOffset);

    // Push to Google Calendar
    try {
      let token = (await supabase.auth.getSession()).data.session?.provider_token ?? null;
      if (!token) token = localStorage.getItem('smartcal-google-token');
      if (token) {
        const payload = calEventToGoogleEvent(event);
        await writeEventToGoogle(token, payload);
        await loadGoogleEvents();
      }
    } catch (err) {
      console.error('Failed to push NL event to Google:', err);
    }

    setAdded(true);
    setTimeout(() => {
      setParsed(null);
      setValue('');
      setAdded(false);
    }, 500);
  };

  const handleClear = () => {
    setParsed(null);
    setValue('');
    setError(false);
  };

  const durationLabel = parsed
    ? parsed.durationMin >= 60
      ? `${(parsed.durationMin / 60).toFixed(parsed.durationMin % 60 ? 1 : 0)}h`
      : `${parsed.durationMin}min`
    : '';

  return (
    <div className="px-4 py-2 shrink-0">
      {/* Input bar */}
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (parsed) setParsed(null);
            if (error) setError(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmit();
          }}
          placeholder="Try: 'Study session tomorrow 2pm' or 'Coffee with Jake Friday afternoon'"
          className="w-full h-11 text-sm rounded-lg pl-3.5 pr-10 outline-none transition-colors"
          style={{
            backgroundColor: 'hsl(var(--background))',
            color: 'hsl(var(--foreground))',
            border: '1px solid hsl(var(--border))',
          }}
        />
        <button
          onClick={handleSubmit}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition-colors hover:bg-white/5"
        >
          <Sparkles className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
        </button>
      </div>

      {/* Error message */}
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="text-xs mt-2 px-1"
            style={{ color: 'hsl(var(--cal-orange))' }}
          >
            I didn't catch that. Try something like "Study at 3pm tomorrow"
          </motion.p>
        )}
      </AnimatePresence>

      {/* Preview card */}
      <AnimatePresence>
        {parsed && !added && (
          <motion.div
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 24, stiffness: 300 }}
            className="mt-2 rounded-xl overflow-hidden"
            style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
          >
            <div className="p-3.5">
              <p className="text-sm text-foreground font-medium mb-1">
                {parsed.title}
              </p>
              <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>
                {parsed.date.charAt(0).toUpperCase() + parsed.date.slice(1)} at{' '}
                {formatHour(parsed.startHour, parsed.startMin)} for {durationLabel}
              </p>

              <div className="flex items-center gap-2 mt-3">
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={handleAdd}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2 rounded-lg transition-colors"
                  style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                >
                  <Check className="w-3.5 h-3.5" />
                  Add to Calendar
                </motion.button>
                <button
                  onClick={() => setParsed(null)}
                  className="text-xs font-medium px-3 py-2 rounded-lg transition-colors hover:bg-white/5"
                  style={{ color: 'hsl(var(--muted-foreground))' }}
                >
                  Edit
                </button>
                <button
                  onClick={handleClear}
                  className="p-2 rounded-lg transition-colors hover:bg-white/5"
                >
                  <X className="w-3.5 h-3.5" style={{ color: 'hsl(var(--muted-foreground))' }} />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Added confirmation */}
      <AnimatePresence>
        {added && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="mt-2 flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg"
            style={{ backgroundColor: 'rgba(0, 255, 148, 0.1)', color: 'hsl(var(--accent))' }}
          >
            <Check className="w-3.5 h-3.5" />
            Added to calendar!
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NaturalLanguageInput;
