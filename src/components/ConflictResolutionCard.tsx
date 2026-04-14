import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { Check, X, ChevronDown, AlertTriangle, Clock } from 'lucide-react';
import { Conflict, Resolution, generateResolutions, getAlternativeResolutions } from '@/lib/conflicts';
import { CalEvent, formatTime } from '@/lib/data';
import { updateEventInGoogle } from '@/lib/googleCalendar';
import { useCalendarStore } from '@/store/useCalendarStore';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Props {
  open: boolean;
  conflict: Conflict;
  onClose: () => void;
}

const ConflictResolutionCard: React.FC<Props> = ({ open, conflict, onClose }) => {
  const loadGoogleEvents = useCalendarStore((s) => s.loadGoogleEvents);
  const events = useCalendarStore((s) => s.events);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const [applying, setApplying] = useState(false);

  const primary = generateResolutions(conflict, events);
  const alternatives = getAlternativeResolutions(conflict);
  const movedEvent = conflict.newEvent;

  const handleApplyFix = useCallback(async (resolution: Resolution) => {
    if (resolution.newStartHour == null) return;
    setApplying(true);

    const googleEventId = movedEvent.googleEventId;

    try {
      if (googleEventId) {
        let token = (await supabase.auth.getSession()).data.session?.provider_token ?? null;
        if (!token) token = localStorage.getItem('smartcal-google-token');
        if (!token) {
          toast.error('No Google token available');
          setApplying(false);
          return;
        }

        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const today = new Date();
        const startDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), resolution.newStartHour!, resolution.newStartMin!, 0);
        const endDate = new Date(today.getFullYear(), today.getMonth(), today.getDate(), resolution.newEndHour!, resolution.newEndMin!, 0);

        await updateEventInGoogle(token, googleEventId, {
          start: { dateTime: startDate.toISOString(), timeZone: tz },
          end: { dateTime: endDate.toISOString(), timeZone: tz },
        });

        await loadGoogleEvents();
      } else {
        // Fallback for events that are purely local
        useCalendarStore.getState().updateEvent(movedEvent.id, {
          startHour: resolution.newStartHour,
          startMin: resolution.newStartMin!,
          endHour: resolution.newEndHour!,
          endMin: resolution.newEndMin!
        });
      }

      toast.success('Conflict resolved');
      onClose();
    } catch (err) {
      console.error('Failed to apply fix:', err);
      toast.error('Failed to update event');
    } finally {
      setApplying(false);
    }
  }, [movedEvent, loadGoogleEvents, onClose]);

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.y > 80) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[60]"
            onClick={onClose}
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="fixed bottom-0 left-0 right-0 z-[60] max-w-md mx-auto touch-none"
          >
            <div
              className="rounded-t-2xl p-5 pb-8 shadow-2xl"
              style={{ backgroundColor: 'hsl(var(--card))' }}
            >
              {/* Drag handle */}
              <div className="flex justify-center mb-4">
                <div className="w-10 h-1 rounded-full" style={{ backgroundColor: 'hsl(var(--muted-foreground) / 0.3)' }} />
              </div>

              {/* Conflict info */}
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
                <h3 className="text-sm font-bold text-foreground">Conflict Detected</h3>
              </div>

              <div
                className="rounded-xl p-3 mb-4 text-xs text-foreground"
                style={{
                  backgroundColor: 'hsl(var(--destructive) / 0.08)',
                  border: '1px solid hsl(var(--destructive) / 0.15)',
                }}
              >
                <p>
                  <span className="font-semibold">{conflict.existingEvent.title}</span>
                  {' '}({formatTime(conflict.existingEvent.startHour, conflict.existingEvent.startMin)} – {formatTime(conflict.existingEvent.endHour, conflict.existingEvent.endMin)})
                </p>
                <p className="mt-1">
                  <span className="font-semibold">{conflict.newEvent.title}</span>
                  {' '}({formatTime(conflict.newEvent.startHour, conflict.newEvent.startMin)} – {formatTime(conflict.newEvent.endHour, conflict.newEvent.endMin)})
                </p>
                <div className="flex items-center gap-1 mt-1.5 text-destructive font-medium">
                  <Clock className="w-3 h-3" />
                  {conflict.overlapMinutes}-min overlap
                </div>
              </div>

              {/* Primary resolution */}
              <div className="mb-3">
                <p className="text-xs text-muted-foreground mb-2">Recommended fix</p>
                <p className="text-sm font-semibold text-foreground mb-3">{primary.description}</p>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  disabled={applying}
                  onClick={() => handleApplyFix(primary)}
                  className="w-full py-3 rounded-xl font-semibold text-sm transition-transform active:scale-95 flex items-center justify-center gap-2"
                  style={{
                    backgroundColor: 'hsl(191 100% 50%)',
                    color: 'hsl(var(--primary-foreground))',
                  }}
                >
                  {applying ? (
                    <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }}>
                      <Clock className="w-4 h-4" />
                    </motion.div>
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  Apply Fix
                </motion.button>
              </div>

              {/* Other options link */}
              <button
                onClick={() => setShowAlternatives(!showAlternatives)}
                className="flex items-center gap-1 text-xs font-medium mx-auto"
                style={{ color: 'hsl(var(--muted-foreground))' }}
              >
                Other options
                <ChevronDown className={`w-3 h-3 transition-transform ${showAlternatives ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {showAlternatives && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden mt-2 space-y-2"
                  >
                    {alternatives.map((alt) => (
                      <button
                        key={alt.id}
                        disabled={applying}
                        onClick={() => {
                          if (alt.id === 'keep') {
                            toast.info('Keeping both events as-is');
                            onClose();
                          } else if (alt.newStartHour != null) {
                            handleApplyFix(alt);
                          }
                        }}
                        className="w-full text-left rounded-xl p-3 text-xs transition-colors"
                        style={{
                          backgroundColor: 'hsl(var(--muted))',
                          border: '1px solid hsl(var(--border) / 0.4)',
                        }}
                      >
                        <span className="font-semibold text-foreground">{alt.label}</span>
                        <p className="text-muted-foreground mt-0.5">{alt.impact}</p>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ConflictResolutionCard;
