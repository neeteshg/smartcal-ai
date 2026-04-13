import React from 'react';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import { X, MapPin, Clock, Trash2, Pencil, AlertTriangle, Check, ListTodo } from 'lucide-react';
import { CalEvent, formatTime } from '@/lib/data';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useTaskStore } from '@/store/useTaskStore';
import { findAllConflicts } from '@/lib/conflicts';
import { deleteEventFromGoogle } from '@/lib/googleCalendar';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

interface Props {
  event: CalEvent | null;
  onClose: () => void;
}

const eventTypeLabel: Record<string, { label: string; color: string }> = {
  class: { label: 'Class', color: 'bg-cal-blue/10 text-cal-blue' },
  travel: { label: 'Travel', color: 'bg-cal-purple/10 text-cal-purple' },
  meal: { label: 'Meal', color: 'bg-cal-green/10 text-cal-green' },
  study: { label: 'Study', color: 'bg-cal-orange/10 text-cal-orange' },
  break: { label: 'Break', color: 'bg-cal-yellow/10 text-cal-yellow' },
};

const EventDetailModal: React.FC<Props> = ({ event, onClose }) => {
  const { removeEvent, events, loadGoogleEvents } = useCalendarStore();
  const { tasks } = useTaskStore();
  const [deleting, setDeleting] = React.useState(false);

  const linkedTask = event ? tasks.find((t) => t.scheduledEventId === event.id) : null;

  const handleDelete = async () => {
    if (!event) return;
    setDeleting(true);

    // If the event is synced with Google Calendar, delete it there too
    if (event.googleEventId) {
      try {
        let token = (await supabase.auth.getSession()).data.session?.provider_token ?? null;
        if (!token) token = localStorage.getItem('smartcal-google-token');
        if (token) {
          await deleteEventFromGoogle(token, event.googleEventId);
          toast.success('Deleted from Google Calendar');
        }
      } catch (err) {
        console.error('Failed to delete from Google Calendar:', err);
        toast.error('Deleted locally but failed to remove from Google Calendar');
      }
    }

    removeEvent(event.id);
    await loadGoogleEvents();
    setDeleting(false);
    onClose();
  };

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.y > 80) onClose();
  };

  const eventConflicts = event
    ? findAllConflicts(events).filter(
        (c) => c.existingEvent.id === event.id || c.newEvent.id === event.id
      )
    : [];

  const typeInfo = event ? eventTypeLabel[event.type] || eventTypeLabel.class : eventTypeLabel.class;

  return (
    <AnimatePresence>
      {event && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-[4px] z-50"
            onClick={onClose}
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="fixed bottom-0 left-0 right-0 z-50 max-w-md mx-auto touch-none"
          >
            <motion.div
              className="bg-popover rounded-t-3xl p-5 pb-8 shadow-xl"
              animate={deleting ? { scale: 0.95, opacity: 0 } : { scale: 1, opacity: 1 }}
            >
              {/* Drag handle */}
              <div className="flex justify-center mb-4">
                <div className="w-10 h-1 rounded-full bg-[hsl(var(--border))]" />
              </div>

              <div className="flex justify-between items-start mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', delay: 0.1 }}
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${typeInfo.color}`}
                    >
                      {typeInfo.label}
                    </motion.span>
                    {event.aiGenerated && (
                      <span className="text-[10px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                        AI
                      </span>
                    )}
                  </div>
                  <motion.h2
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                    className="text-lg font-bold"
                  >
                    {event.title}
                  </motion.h2>
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="flex items-center gap-1.5 text-sm text-muted-foreground mt-1"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {formatTime(event.startHour, event.startMin)} – {formatTime(event.endHour, event.endMin)}
                  </motion.div>
                </div>
                <button onClick={onClose} className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {event.location && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.12 }}
                  className="flex items-center gap-2 text-sm text-muted-foreground mb-3 bg-muted/50 rounded-xl px-3 py-2"
                >
                  <MapPin className="w-4 h-4 shrink-0" />
                  {event.location}
                </motion.div>
              )}

              {event.calendar && (
                <div className="text-xs text-muted-foreground mb-3">
                  Calendar: <span className="font-medium text-foreground">{event.calendar}</span>
                </div>
              )}

              {/* Conflict warning */}
              {eventConflicts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="ios-card p-3 mb-3 bg-destructive/5 border-destructive/20 conflict-highlight"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive mb-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Conflict Detected
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Overlaps with{' '}
                    {eventConflicts.map((c) => {
                      const other = c.existingEvent.id === event.id ? c.newEvent : c.existingEvent;
                      return other.title;
                    }).join(', ')}
                  </p>
                </motion.div>
              )}

              {event.aiGenerated && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 }}
                  className="ios-card p-3 mb-4 bg-primary/5"
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary mb-1">
                    AI Enhancement
                  </div>
                  <p className="text-xs text-muted-foreground">{event.aiNote}</p>
                </motion.div>
              )}

              {linkedTask && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.18 }}
                  className="flex items-center gap-2 text-xs text-muted-foreground mb-4 px-3 py-2 rounded-xl bg-muted/50"
                >
                  <ListTodo className="w-3.5 h-3.5 shrink-0 text-primary" />
                  <span>From task: <span className="font-medium text-foreground">{linkedTask.title}</span></span>
                </motion.div>
              )}

              <div className="flex gap-2.5">
                <motion.div whileTap={{ scale: 0.95 }} className="flex-1">
                  <Button variant="outline" className="w-full rounded-xl h-12 font-medium" onClick={onClose}>
                    <Pencil className="w-4 h-4 mr-1.5" /> Edit Event
                  </Button>
                </motion.div>
                <motion.div whileTap={{ scale: 0.9 }}>
                  <Button
                    variant="outline"
                    className="rounded-xl h-12 px-4 text-destructive border-destructive/20 hover:bg-destructive hover:text-destructive-foreground transition-colors"
                    onClick={handleDelete}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default EventDetailModal;
