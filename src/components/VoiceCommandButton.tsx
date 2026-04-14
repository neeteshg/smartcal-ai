import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, Check, X, Sparkles, Loader2 } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';
import { CalEvent } from '@/lib/data';
import { detectConflicts, findAllConflicts } from '@/lib/conflicts';
import { writeEventToGoogle, calEventToGoogleEvent } from '@/lib/googleCalendar';
import { supabase } from '@/integrations/supabase/client';
import ConflictModal from './ConflictModal';
import type { Conflict, Resolution } from '@/lib/conflicts';

// Check browser support
const SpeechRecognitionAPI =
  typeof window !== 'undefined'
    ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    : null;

interface ParsedVoiceEvent {
  title: string;
  date: string;
  dateOffset: number;
  startHour: number;
  startMin: number;
  durationMin: number;
  location?: string;
  type: CalEvent['type'];
  missingTime: boolean;
  missingDate: boolean;
}

function parseVoiceInput(input: string): ParsedVoiceEvent | null {
  const text = input.trim().toLowerCase();
  if (!text || text.length < 2) return null;

  let startHour = 9;
  let startMin = 0;
  let durationMin = 60;
  let dateOffset = 0;
  let dateLabel = 'today';
  let missingTime = true;
  let missingDate = true;
  let location: string | undefined;

  // Parse time
  const timeMatch = text.match(/(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)/i);
  const time24Match = !timeMatch ? text.match(/(\d{1,2}):(\d{2})/) : null;

  if (timeMatch) {
    let h = parseInt(timeMatch[1]);
    const m = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
    const period = timeMatch[3].toLowerCase().replace(/\./g, '');
    if (period === 'pm' && h < 12) h += 12;
    if (period === 'am' && h === 12) h = 0;
    startHour = h;
    startMin = m;
    missingTime = false;
  } else if (time24Match) {
    startHour = parseInt(time24Match[1]);
    startMin = parseInt(time24Match[2]);
    missingTime = false;
  } else if (/\bmorning\b/.test(text)) {
    startHour = 9; missingTime = false;
  } else if (/\bafternoon\b/.test(text)) {
    startHour = 14; missingTime = false;
  } else if (/\bevening\b/.test(text)) {
    startHour = 18; missingTime = false;
  } else if (/\bnight\b/.test(text)) {
    startHour = 20; missingTime = false;
  }

  // Parse duration
  const durMatch = text.match(/(?:for\s+)?(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/i);
  if (durMatch) {
    const val = parseFloat(durMatch[1]);
    const unit = durMatch[2].toLowerCase();
    if (unit.startsWith('h')) durationMin = Math.round(val * 60);
    else durationMin = Math.round(val);
  }

  // Parse date
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  if (/\btomorrow\b/.test(text)) {
    dateOffset = 1; dateLabel = 'tomorrow'; missingDate = false;
  } else if (/\btoday\b/.test(text)) {
    dateOffset = 0; dateLabel = 'today'; missingDate = false;
  } else {
    const inDaysMatch = text.match(/in\s+(\d+)\s+days?/);
    if (inDaysMatch) {
      dateOffset = parseInt(inDaysMatch[1]);
      dateLabel = `in ${dateOffset} day${dateOffset > 1 ? 's' : ''}`;
      missingDate = false;
    } else {
      const nextMatch = text.match(/next\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i);
      const today = new Date().getDay();
      if (nextMatch) {
        const dayIdx = days.indexOf(nextMatch[1].toLowerCase());
        dateOffset = ((dayIdx - today) + 7) % 7 || 7;
        dateLabel = `next ${nextMatch[1].charAt(0).toUpperCase() + nextMatch[1].slice(1)}`;
        missingDate = false;
      } else {
        for (const [i, day] of days.entries()) {
          if (text.includes(day)) {
            dateOffset = ((i - today) + 7) % 7;
            if (dateOffset === 0) dateOffset = 7;
            dateLabel = day.charAt(0).toUpperCase() + day.slice(1);
            missingDate = false;
            break;
          }
        }
      }
    }
  }

  // Parse location — "at <location>" or "in <location>" (only after main content)
  const locMatch = text.match(/(?:at|in)\s+([A-Z][a-zA-Z\s]+?)(?:\s+(?:for|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|morning|afternoon|evening|night|\d)|\s*$)/i)
    || input.trim().match(/(?:at|in)\s+([A-Z][a-zA-Z\s]{2,}?)(?:\s+for\b|\s*$)/);
  if (locMatch) {
    location = locMatch[1].trim();
  }

  // Event type
  let type: CalEvent['type'] = 'class';
  if (/\b(study|review|prep|homework|assignment|reading)\b/.test(text)) type = 'study';
  else if (/\b(lunch|dinner|breakfast|coffee|eat|meal|food)\b/.test(text)) type = 'meal';
  else if (/\b(walk|drive|commute|travel|bus|uber)\b/.test(text)) type = 'travel';
  else if (/\b(break|rest|nap|relax)\b/.test(text)) type = 'break';

  // Extract title
  let title = input.trim()
    .replace(/\b(today|tomorrow|in\s+\d+\s+days?)\b/gi, '')
    .replace(/\b(next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi, '')
    .replace(/\b(morning|afternoon|evening|night)\b/gi, '')
    .replace(/(\d{1,2}(?::\d{2})?\s*(?:am|pm))/gi, '')
    .replace(/\b(?:for\s+)?\d+(?:\.\d+)?\s*(?:hours?|hrs?|h|minutes?|mins?|m)\b/gi, '')
    .replace(/\bat\s+[A-Z][a-zA-Z\s]+$/i, '')
    .replace(/\bin\s+[A-Z][a-zA-Z\s]+$/i, '')
    .replace(/\bat\b/gi, '')
    .replace(/\bon\b/gi, '')
    .replace(/\bfor\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!title) title = 'New Event';
  title = title.charAt(0).toUpperCase() + title.slice(1);

  return { title, date: dateLabel, dateOffset, startHour, startMin, durationMin, location, type, missingTime, missingDate };
}

function formatHour(h: number, m: number): string {
  const period = h >= 12 ? 'PM' : 'AM';
  const display = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return m > 0 ? `${display}:${m.toString().padStart(2, '0')} ${period}` : `${display} ${period}`;
}

type VoiceState = 'idle' | 'listening' | 'processing' | 'preview' | 'success' | 'error';

interface VoiceCommandButtonProps {
  /** If true, hides the built-in trigger button — parent must call the exposed startListening */
  hideButton?: boolean;
  /** Render prop for a custom trigger button */
  renderTrigger?: (props: { onClick: () => void; state: VoiceState; micColor: string }) => React.ReactNode;
}

const VoiceCommandButton: React.FC<VoiceCommandButtonProps> = ({ hideButton, renderTrigger }) => {
  const { addEvent, removeEvent, events, setDateOffset, setShowNewEvent, loadGoogleEvents } = useCalendarStore();
  const [state, setState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const [parsed, setParsed] = useState<ParsedVoiceEvent | null>(null);
  const recognitionRef = useRef<any>(null);
  const silenceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const transcriptRef = useRef('');

  // Keep ref in sync
  useEffect(() => { transcriptRef.current = transcript; }, [transcript]);

  const [showConflict, setShowConflict] = useState(false);
  const [pendingEvent, setPendingEvent] = useState<CalEvent | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);

  const stopAndProcess = useCallback(() => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
    if (silenceTimer.current) clearTimeout(silenceTimer.current);

    const currentTranscript = transcriptRef.current;
    if (!currentTranscript.trim()) {
      setState('error');
      setTimeout(() => setState('idle'), 2000);
      return;
    }

    setState('processing');
    setTimeout(() => {
      const result = parseVoiceInput(currentTranscript);
      if (result) {
        setParsed(result);
        setState('preview');
      } else {
        setState('error');
        setTimeout(() => setState('idle'), 2000);
      }
    }, 500);
  }, []);

  // If browser doesn't support Speech API, don't render
  if (!SpeechRecognitionAPI) return null;

  const startListening = () => {
    setTranscript('');
    transcriptRef.current = '';
    setParsed(null);
    setState('listening');

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = false; // Prevents Android Chrome duplicate result bug
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognitionRef.current = recognition;

    recognition.onresult = (event: any) => {
      let final = '';
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript + ' ';
        } else {
          interim += event.results[i][0].transcript;
        }
      }
      const text = (final + interim).trim();
      setTranscript(text);
      transcriptRef.current = text;


      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      silenceTimer.current = setTimeout(() => {
        recognition.stop();
      }, 3000);
    };

    recognition.onerror = () => {
      setState('error');
      setTimeout(() => setState('idle'), 2000);
    };

    recognition.onend = () => {
      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      // Process after recognition ends
      const currentTranscript = transcriptRef.current;
      if (!currentTranscript.trim()) {
        setState('error');
        setTimeout(() => setState('idle'), 2000);
        return;
      }
      setState('processing');
      setTimeout(() => {
        const result = parseVoiceInput(currentTranscript);
        if (result) {
          setParsed(result);
          setState('preview');
        } else {
          setState('error');
          setTimeout(() => setState('idle'), 2000);
        }
      }, 500);
    };

    recognition.start();

    silenceTimer.current = setTimeout(() => {
      recognition.stop();
    }, 3000);
  };
  const pushToGoogle = async (event: CalEvent) => {
    try {
      let token = (await supabase.auth.getSession()).data.session?.provider_token ?? null;
      if (!token) token = localStorage.getItem('smartcal-google-token');
      if (token) {
        const payload = calEventToGoogleEvent(event);
        await writeEventToGoogle(token, payload);
        removeEvent(event.id); // Wipe local optimistic event before pulling reality
        await loadGoogleEvents();
      }
    } catch (err) {
      console.error('Failed to push voice event to Google:', err);
    }
  };

  const handleAddToCalendar = () => {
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
      id: `voice-${Date.now()}`,
      title: parsed.title,
      startHour: parsed.startHour,
      startMin: parsed.startMin,
      endHour,
      endMin,
      type: parsed.type,
      location: parsed.location,
      startISO: startDate.toISOString(),
      endISO: endDate.toISOString(),
      dayOfWeek,
    };

    // Check for conflicts
    const found = detectConflicts(event, events);
    if (found.length > 0) {
      setPendingEvent(event);
      setConflicts(found);
      setShowConflict(true);
    } else {
      addEvent(event);
      pushToGoogle(event);
      setDateOffset(parsed.dateOffset);
      setState('success');
      setTimeout(() => {
        setState('idle');
        setParsed(null);
        setTranscript('');
      }, 1500);
    }
  };

  const handleResolve = (resolution: Resolution, conflict: Conflict) => {
    if (!pendingEvent || !parsed) return;
    let finalEvent = pendingEvent;
    if (resolution.id === 'reschedule' && resolution.newStartHour != null) {
      finalEvent = {
        ...pendingEvent,
        startHour: resolution.newStartHour,
        startMin: resolution.newStartMin!,
        endHour: resolution.newEndHour!,
        endMin: resolution.newEndMin!,
      };
      addEvent(finalEvent);
    } else if (resolution.id === 'shorten') {
      const shortened: CalEvent = {
        ...conflict.existingEvent,
        endHour: pendingEvent.startHour,
        endMin: pendingEvent.startMin,
      };
      removeEvent(conflict.existingEvent.id);
      addEvent(shortened);
      addEvent(pendingEvent);
    } else {
      addEvent(pendingEvent);
    }
    pushToGoogle(finalEvent);
    setDateOffset(parsed.dateOffset);
    setShowConflict(false);
    setState('success');
    setTimeout(() => {
      setState('idle');
      setParsed(null);
      setTranscript('');
      setPendingEvent(null);
      setConflicts([]);
    }, 1500);
  };

  const handleForceAdd = () => {
    if (pendingEvent && parsed) {
      addEvent(pendingEvent);
      pushToGoogle(pendingEvent);
      setDateOffset(parsed.dateOffset);
    }
    setShowConflict(false);
    setState('success');
    setTimeout(() => {
      setState('idle');
      setParsed(null);
      setTranscript('');
      setPendingEvent(null);
      setConflicts([]);
    }, 1500);
  };

  const handleCancel = () => {
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }
    if (silenceTimer.current) clearTimeout(silenceTimer.current);
    setState('idle');
    setTranscript('');
    setParsed(null);
  };

  const handleEditDetails = () => {
    // Open manual form — close voice overlay
    setState('idle');
    setParsed(null);
    setTranscript('');
    setShowNewEvent(true);
  };

  const durationLabel = parsed
    ? parsed.durationMin >= 60
      ? `${(parsed.durationMin / 60).toFixed(parsed.durationMin % 60 ? 1 : 0)}h`
      : `${parsed.durationMin}min`
    : '';

  const micColor =
    state === 'success' ? 'hsl(var(--accent))' :
    state === 'error' ? '#FF8A00' :
    'hsl(var(--primary))';

  return (
    <>
      {/* Custom trigger from parent */}
      {renderTrigger && renderTrigger({ onClick: startListening, state, micColor })}

      {/* Default Mic FAB button — hidden when parent provides its own */}
      {!hideButton && !renderTrigger && (
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={startListening}
          className="w-11 h-11 rounded-full flex items-center justify-center transition-all"
          style={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
            boxShadow: state === 'listening' ? '0 0 12px rgba(0, 212, 255, 0.4)' : 'none',
          }}
          title="Voice command"
        >
          {state === 'processing' ? (
            <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'hsl(var(--primary))' }} />
          ) : (
            <Mic className="w-5 h-5" style={{ color: micColor }} />
          )}
        </motion.button>
      )}

      {/* Listening / Preview overlay */}
      <AnimatePresence>
        {(state === 'listening' || state === 'processing' || state === 'preview' || state === 'error') && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-50"
              onClick={handleCancel}
            />

            {/* Bottom sheet */}
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 max-w-md mx-auto"
            >
              <div
                className="rounded-t-2xl p-5 pb-8"
                style={{ backgroundColor: '#242836' }}
              >
                {/* Listening state */}
                {(state === 'listening' || state === 'processing') && (
                  <div className="flex flex-col items-center">
                    {/* Pulsing mic */}
                    <div className="relative w-20 h-20 flex items-center justify-center mb-5">
                      {state === 'listening' && (
                        <>
                          <motion.div
                            animate={{ scale: [1, 1.6, 1], opacity: [0.4, 0, 0.4] }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                            className="absolute inset-0 rounded-full"
                            style={{ border: '2px solid hsl(var(--primary))' }}
                          />
                          <motion.div
                            animate={{ scale: [1, 1.3, 1], opacity: [0.6, 0.1, 0.6] }}
                            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut', delay: 0.3 }}
                            className="absolute inset-2 rounded-full"
                            style={{ border: '2px solid hsl(var(--primary))' }}
                          />
                        </>
                      )}
                      <div
                        className="w-14 h-14 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: 'rgba(0, 212, 255, 0.15)' }}
                      >
                        {state === 'processing' ? (
                          <Loader2 className="w-7 h-7 animate-spin" style={{ color: 'hsl(var(--primary))' }} />
                        ) : (
                          <Mic className="w-7 h-7" style={{ color: 'hsl(var(--primary))' }} />
                        )}
                      </div>
                    </div>

                    {/* Transcript or placeholder */}
                    {transcript ? (
                      <p className="text-base text-center font-medium mb-4" style={{ color: 'hsl(var(--foreground))' }}>
                        {transcript}
                      </p>
                    ) : (
                      <p className="text-sm text-center mb-4" style={{ color: 'hsl(var(--muted-foreground))' }}>
                        Try: "Team meeting with Jake tomorrow 3pm at Fertitta Hall for 1 hour"
                      </p>
                    )}

                    {state === 'listening' && (
                      <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>
                        Listening... stops after 3s of silence
                      </p>
                    )}
                    {state === 'processing' && (
                      <p className="text-xs" style={{ color: 'hsl(var(--muted-foreground))' }}>Processing...</p>
                    )}

                    {/* Cancel */}
                    <button
                      onClick={handleCancel}
                      className="mt-4 text-xs font-medium"
                      style={{ color: 'hsl(var(--muted-foreground))' }}
                    >
                      Cancel
                    </button>
                  </div>
                )}

                {/* Error state */}
                {state === 'error' && (
                  <div className="flex flex-col items-center py-4">
                    <Mic className="w-8 h-8 mb-3" style={{ color: 'hsl(var(--cal-orange))' }} />
                    <p className="text-sm text-center font-medium mb-1" style={{ color: 'hsl(var(--cal-orange))' }}>
                      Didn't catch that — try again
                    </p>
                    <p className="text-xs text-center mb-4" style={{ color: 'hsl(var(--muted-foreground))' }}>
                      Tap to try again or use + to add manually
                    </p>
                    <div className="flex gap-3">
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => { setState('idle'); startListening(); }}
                        className="text-xs font-semibold px-4 py-2 rounded-lg"
                        style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                      >
                        Try Again
                      </motion.button>
                      <button
                        onClick={handleCancel}
                        className="text-xs font-medium px-4 py-2"
                        style={{ color: 'hsl(var(--muted-foreground))' }}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Preview state */}
                {state === 'preview' && parsed && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="flex items-center gap-1.5 mb-3">
                      <Sparkles className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
                      <span className="text-xs font-semibold" style={{ color: 'hsl(var(--primary))' }}>
                        AI Parsed Event
                      </span>
                    </div>

                    <div
                      className="rounded-xl p-4 mb-4 space-y-3"
                      style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                    >
                      {/* Event name */}
                      <div>
                        <label className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'hsl(var(--muted-foreground))' }}>Event</label>
                        <p className="text-sm font-medium mt-0.5" style={{ color: 'hsl(var(--foreground))' }}>{parsed.title}</p>
                      </div>

                      {/* Date */}
                      <div style={parsed.missingDate ? { borderLeft: '2px solid #FFE03D', paddingLeft: 8 } : undefined}>
                        <label className="text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                          Date
                          {parsed.missingDate && <Sparkles className="w-2.5 h-2.5" style={{ color: 'hsl(var(--primary))' }} />}
                        </label>
                        <p className="text-sm mt-0.5" style={{ color: 'hsl(var(--foreground))' }}>
                          {parsed.date.charAt(0).toUpperCase() + parsed.date.slice(1)}
                          {parsed.missingDate && <span className="text-[10px] ml-1.5" style={{ color: 'hsl(var(--cal-yellow))' }}>AI filled</span>}
                        </p>
                      </div>

                      {/* Time */}
                      <div style={parsed.missingTime ? { borderLeft: '2px solid #FFE03D', paddingLeft: 8 } : undefined}>
                        <label className="text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                          Time
                          {parsed.missingTime && <Sparkles className="w-2.5 h-2.5" style={{ color: 'hsl(var(--primary))' }} />}
                        </label>
                        <p className="text-sm mt-0.5" style={{ color: 'hsl(var(--foreground))' }}>
                          {formatHour(parsed.startHour, parsed.startMin)} for {durationLabel}
                          {parsed.missingTime && <span className="text-[10px] ml-1.5" style={{ color: 'hsl(var(--cal-yellow))' }}>AI filled</span>}
                        </p>
                      </div>

                      {/* Location */}
                      {parsed.location && (
                        <div>
                          <label className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: 'hsl(var(--muted-foreground))' }}>Location</label>
                          <p className="text-sm mt-0.5" style={{ color: 'hsl(var(--foreground))' }}>{parsed.location}</p>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <motion.button
                      whileTap={{ scale: 0.97 }}
                      onClick={handleAddToCalendar}
                      className="w-full py-3 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 mb-2"
                      style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                    >
                      <Check className="w-4 h-4" />
                      Add to Calendar
                    </motion.button>
                    <button
                      onClick={handleEditDetails}
                      className="w-full text-center text-xs font-medium py-2"
                      style={{ color: 'hsl(var(--muted-foreground))' }}
                    >
                      Edit Details
                    </button>
                  </motion.div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Success overlay (brief flash) */}
      <AnimatePresence>
        {state === 'success' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          >
            <motion.div
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ backgroundColor: 'rgba(0, 255, 148, 0.15)' }}
            >
              <Check className="w-10 h-10" style={{ color: 'hsl(var(--accent))' }} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Conflict modal */}
      <ConflictModal
        open={showConflict}
        conflicts={conflicts}
        pendingEvent={pendingEvent}
        onResolve={handleResolve}
        onForceAdd={handleForceAdd}
        onClose={() => {
          setShowConflict(false);
          setPendingEvent(null);
          setConflicts([]);
          setState('idle');
          setParsed(null);
          setTranscript('');
        }}
      />
    </>
  );
};

export default VoiceCommandButton;
