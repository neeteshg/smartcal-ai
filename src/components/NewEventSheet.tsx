import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Sparkles, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCalendarStore } from '@/store/useCalendarStore';
import { CalEvent, formatTime } from '@/lib/data';
import { detectConflicts, Conflict, Resolution } from '@/lib/conflicts';
import { writeEventToGoogle, calEventToGoogleEvent } from '@/lib/googleCalendar';
import { supabase } from '@/integrations/supabase/client';
import ConflictModal from './ConflictModal';

interface Props {
  open: boolean;
  onClose: () => void;
}

const NewEventSheet: React.FC<Props> = ({ open, onClose }) => {
  const { addEvent, events, removeEvent, dateOffset } = useCalendarStore();
  const [name, setName] = useState('');
  const [startHour, setStartHour] = useState('2');
  const [startMin, setStartMin] = useState('00');
  const [startPeriod, setStartPeriod] = useState<'AM' | 'PM'>('PM');
  const [endHour, setEndHour] = useState('3');
  const [endMin, setEndMin] = useState('00');
  const [endPeriod, setEndPeriod] = useState<'AM' | 'PM'>('PM');
  const [location, setLocation] = useState('');
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);

  const [showConflict, setShowConflict] = useState(false);
  const [pendingEvent, setPendingEvent] = useState<CalEvent | null>(null);
  const [conflicts, setConflicts] = useState<Conflict[]>([]);

  const buildEvent = (): CalEvent => {
    // Build the target date from the current dateOffset
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + dateOffset);

    let sH = parseInt(startHour) || 12;
    if (sH === 12) sH = startPeriod === 'AM' ? 0 : 12;
    else if (startPeriod === 'PM') sH += 12;

    let eH = parseInt(endHour) || 12;
    if (eH === 12) eH = endPeriod === 'AM' ? 0 : 12;
    else if (endPeriod === 'PM') eH += 12;

    const sM = parseInt(startMin) || 0;
    const eM = parseInt(endMin) || 0;

    const startDate = new Date(targetDate);
    startDate.setHours(sH, sM, 0, 0);
    const endDate = new Date(targetDate);
    endDate.setHours(eH, eM, 0, 0);

    return {
      id: Date.now().toString(),
      title: name || 'Untitled Event',
      startHour: sH,
      startMin: sM,
      endHour: eH,
      endMin: eM,
      type: 'class',
      location: location || undefined,
      calendar: 'Personal',
      startISO: startDate.toISOString(),
      endISO: endDate.toISOString(),
      dayOfWeek: (targetDate.getDay() + 6) % 7, // Monday=0
    };
  };

  // Live conflict preview (safe against partial input)
  let previewEvent: CalEvent | null = null;
  let liveConflicts: Conflict[] = [];
  try {
    previewEvent = buildEvent();
    liveConflicts = detectConflicts(previewEvent, events);
  } catch {
    // Ignore errors from incomplete time input
  }

  // Push event to Google Calendar if authenticated
  const syncToGoogle = async (event: CalEvent) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.provider_token ?? localStorage.getItem('smartcal-google-token');
      if (token) {
        const payload = calEventToGoogleEvent(event);
        await writeEventToGoogle(token, payload);
        console.log('Event synced to Google Calendar:', event.title);
        // Replace optimistic local event with the authenticated Google event
        removeEvent(event.id);
        await loadGoogleEvents();
      }
    } catch (err) {
      console.warn('Failed to sync event to Google Calendar:', err);
    }
  };

  const handleCreate = () => {
    const event = buildEvent();
    const found = detectConflicts(event, events);
    if (found.length > 0) {
      setPendingEvent(event);
      setConflicts(found);
      setShowConflict(true);
    } else {
      addEvent(event);
      syncToGoogle(event);
      resetAndClose();
    }
  };

  const handleResolve = (resolution: Resolution, conflict: Conflict) => {
    if (!pendingEvent) return;
    if (resolution.id === 'reschedule' && resolution.newStartHour != null) {
      addEvent({
        ...pendingEvent,
        startHour: resolution.newStartHour,
        startMin: resolution.newStartMin!,
        endHour: resolution.newEndHour!,
        endMin: resolution.newEndMin!,
      });
    } else if (resolution.id === 'shorten') {
      // Shorten existing event, add new as-is
      const shortened: CalEvent = {
        ...conflict.existingEvent,
        endHour: pendingEvent.startHour,
        endMin: pendingEvent.startMin,
      };
      removeEvent(conflict.existingEvent.id);
      addEvent(shortened);
      addEvent(pendingEvent);
    } else {
      // keep both
      addEvent(pendingEvent);
    }
    setShowConflict(false);
    resetAndClose();
  };

  const handleForceAdd = () => {
    if (pendingEvent) addEvent(pendingEvent);
    setShowConflict(false);
    resetAndClose();
  };

  const resetAndClose = () => {
    setName('');
    setLocation('');
    setStartHour('2');
    setStartMin('00');
    setStartPeriod('PM');
    setEndHour('3');
    setEndMin('00');
    setEndPeriod('PM');
    setPendingEvent(null);
    setConflicts([]);
    onClose();
  };

  return (
    <>
      <AnimatePresence>
        {open && !showConflict && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-[4px] z-50"
              onClick={onClose}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 max-w-md mx-auto"
            >
              <div className="bg-popover rounded-t-2xl p-5 pb-8 shadow-xl max-h-[85vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-5">
                  <h2 className="text-lg font-bold">New Event</h2>
                  <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Event Name</Label>
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Study Group" className="mt-1 rounded-xl h-11" />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label className="text-xs text-muted-foreground">Start Time</Label>
                      <div className="flex gap-1 mt-1">
                        <Input type="number" value={startHour} onChange={(e) => setStartHour(e.target.value)} min={1} max={12} className="rounded-xl h-11 px-1 text-center" />
                        <span className="self-center text-muted-foreground">:</span>
                        <Input type="number" value={startMin} onChange={(e) => setStartMin(e.target.value)} min={0} max={59} step={5} className="rounded-xl h-11 px-1 text-center" />
                        <select 
                          value={startPeriod} 
                          onChange={(e) => setStartPeriod(e.target.value as 'AM'|'PM')}
                          className="rounded-xl h-11 px-1 border bg-background text-xs font-medium focus:ring-2 focus:ring-ring outline-none"
                        >
                          <option value="AM">AM</option>
                          <option value="PM">PM</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">End Time</Label>
                      <div className="flex gap-1 mt-1">
                        <Input type="number" value={endHour} onChange={(e) => setEndHour(e.target.value)} min={1} max={12} className="rounded-xl h-11 px-1 text-center" />
                        <span className="self-center text-muted-foreground">:</span>
                        <Input type="number" value={endMin} onChange={(e) => setEndMin(e.target.value)} min={0} max={59} step={5} className="rounded-xl h-11 px-1 text-center" />
                        <select 
                          value={endPeriod} 
                          onChange={(e) => setEndPeriod(e.target.value as 'AM'|'PM')}
                          className="rounded-xl h-11 px-1 border bg-background text-xs font-medium focus:ring-2 focus:ring-ring outline-none"
                        >
                          <option value="AM">AM</option>
                          <option value="PM">PM</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <Label className="text-xs text-muted-foreground">Location</Label>
                    <Input
                      value={location}
                      onChange={(e) => {
                        setLocation(e.target.value);
                        setShowLocationDropdown(true);
                      }}
                      onFocus={() => setShowLocationDropdown(true)}
                      onBlur={() => setTimeout(() => setShowLocationDropdown(false), 150)}
                      placeholder="Search location..."
                      className="mt-1 rounded-xl h-11"
                    />
                    {showLocationDropdown && location.length > 0 && (() => {
                      const campusLocations = [
                        'JKP Hall 110', 'HOH 421', 'Fertitta Hall 212', 'Leavey Library',
                        'Doheny Library', 'Science Building', 'Main Library', 'Student Union',
                        'USC Village', 'Viterbi School', 'Marshall School', 'Annenberg Hall',
                        'Lyon Center', 'Tommy Trojan', 'Bovard Auditorium', 'Campus Coffee Shop',
                      ];
                      const filtered = campusLocations.filter(l =>
                        l.toLowerCase().includes(location.toLowerCase())
                      );
                      if (filtered.length === 0) return null;
                      return (
                        <div
                          className="absolute z-10 mt-1 w-full rounded-xl border shadow-lg overflow-hidden max-h-36 overflow-y-auto"
                          style={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))' }}
                        >
                          {filtered.slice(0, 5).map((l) => (
                            <button
                              key={l}
                              onMouseDown={() => {
                                setLocation(l);
                                setShowLocationDropdown(false);
                              }}
                              className="w-full text-left px-3 py-2.5 text-sm hover:bg-muted transition-colors text-foreground"
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                      );
                    })()}
                  </div>

                  {/* Live conflict warning */}
                  {liveConflicts.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="rounded-xl p-3"
                      style={{
                        backgroundColor: 'hsl(var(--destructive) / 0.08)',
                        borderLeft: '3px solid hsl(var(--destructive))',
                      }}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive mb-1">
                        <AlertTriangle className="w-3.5 h-3.5" /> Conflict Detected
                      </div>
                      <p className="text-xs text-muted-foreground">
                        This overlaps with <span className="font-medium text-foreground">{liveConflicts[0].existingEvent.title}</span> ({formatTime(liveConflicts[0].existingEvent.startHour, liveConflicts[0].existingEvent.startMin)} – {formatTime(liveConflicts[0].existingEvent.endHour, liveConflicts[0].existingEvent.endMin)}) by {liveConflicts[0].overlapMinutes} min.
                        Save anyway or adjust?
                      </p>
                    </motion.div>
                  )}

                  {/* AI Preview */}
                  {liveConflicts.length === 0 && (
                    <div className="ios-card p-3 bg-primary/5">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-primary mb-2">
                        <Sparkles className="w-3.5 h-3.5" /> AI Preview
                      </div>
                      <div className="space-y-1.5 text-xs text-muted-foreground">
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-cal-purple" />
                          Will add 10-min travel buffer before event
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-cal-yellow" />
                          Will suggest a break after if session &gt; 1h
                        </div>
                      </div>
                    </div>
                  )}

                  <Button onClick={handleCreate} className={`w-full h-12 rounded-xl text-base font-semibold ${liveConflicts.length > 0 ? 'bg-destructive hover:bg-destructive/90' : ''}`}>
                    {liveConflicts.length > 0 ? (
                      <>
                        <AlertTriangle className="w-4 h-4 mr-2" /> Create & Resolve Conflict
                      </>
                    ) : (
                      'Create Event'
                    )}
                  </Button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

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
        }}
      />
    </>
  );
};

export default NewEventSheet;
