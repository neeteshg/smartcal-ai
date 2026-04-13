import React, { useState } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { X, AlertTriangle, Check, ArrowRight, Clock, ChevronDown } from 'lucide-react';
import { CalEvent, formatTime, eventDurationMinutes } from '@/lib/data';
import { Conflict, Resolution, generateResolutions, getAlternativeResolutions } from '@/lib/conflicts';
import { useCalendarStore } from '@/store/useCalendarStore';

interface Props {
  open: boolean;
  conflicts: Conflict[];
  pendingEvent: CalEvent | null;
  onResolve: (resolution: Resolution, conflict: Conflict) => void;
  onForceAdd: () => void;
  onClose: () => void;
}

const MINI_HOUR_H = 28;

// Mini timeline for a single resolution option
const ResolutionTimeline: React.FC<{
  existingEvent: CalEvent;
  newEvent: CalEvent;
  resolution: Resolution;
}> = ({ existingEvent, newEvent, resolution }) => {
  const resolvedEvent: CalEvent = resolution.newStartHour != null
    ? { ...newEvent, startHour: resolution.newStartHour, startMin: resolution.newStartMin!, endHour: resolution.newEndHour!, endMin: resolution.newEndMin! }
    : newEvent;

  const allEvts = [existingEvent, resolvedEvent];
  const minH = Math.min(...allEvts.map((e) => e.startHour));
  const maxH = Math.max(...allEvts.map((e) => e.endHour)) + 1;
  const totalH = maxH - minH;

  const getLeft = (e: CalEvent) => {
    const start = (e.startHour - minH) * 60 + e.startMin;
    const total = totalH * 60;
    return `${(start / total) * 100}%`;
  };
  const getWidth = (e: CalEvent) => {
    const dur = eventDurationMinutes(e);
    const total = totalH * 60;
    return `${(dur / total) * 100}%`;
  };

  return (
    <div className="relative h-5 rounded-md overflow-hidden mt-2" style={{ backgroundColor: 'hsl(var(--muted))' }}>
      <div
        className="absolute top-1 bottom-1 rounded"
        style={{
          left: getLeft(existingEvent),
          width: getWidth(existingEvent),
          backgroundColor: 'hsl(var(--cal-blue) / 0.4)',
        }}
      />
      <div
        className="absolute top-1 bottom-1 rounded"
        style={{
          left: getLeft(resolvedEvent),
          width: getWidth(resolvedEvent),
          backgroundColor: resolution.id === 'keep'
            ? 'hsl(var(--destructive) / 0.4)'
            : 'hsl(var(--accent) / 0.4)',
          
        }}
      />
    </div>
  );
};

const ResolutionCard: React.FC<{
  resolution: Resolution;
  existingEvent: CalEvent;
  newEvent: CalEvent;
  index: number;
  selected: boolean;
  onSelect: () => void;
  onAccept: () => void;
}> = ({ resolution: r, existingEvent, newEvent, index, selected, onSelect, onAccept }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay: 0.15 + index * 0.1, type: 'spring', damping: 22 }}
      onClick={onSelect}
      className="rounded-xl overflow-hidden cursor-pointer transition-all"
      style={{
        backgroundColor: 'hsl(var(--card))',
        border: selected
          ? r.recommended
            ? '1px solid hsl(var(--primary) / 0.6)'
            : r.warning
            ? '1px solid hsl(var(--destructive) / 0.5)'
            : '1px solid hsl(var(--border))'
          : '1px solid hsl(var(--border) / 0.4)',
      }}
    >
      <div className="p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
              {r.recommended && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: 'spring' }}
                  className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded flex items-center gap-0.5"
                  style={{
                    backgroundColor: 'hsl(var(--primary) / 0.15)',
                    color: 'hsl(var(--primary))',
                  }}
                >
                  AI Recommended
                </motion.span>
              )}
              {r.warning && (
                <span
                  className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded flex items-center gap-0.5"
                  style={{
                    backgroundColor: 'hsl(var(--destructive) / 0.15)',
                    color: 'hsl(var(--destructive))',
                  }}
                >
                  <AlertTriangle className="w-2.5 h-2.5" /> Warning
                </span>
              )}
            </div>
            <div className="font-semibold text-sm text-foreground">{r.label}</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">{r.description}</div>
          </div>
          {/* Selection indicator */}
          <div
            className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-1 border transition-colors"
            style={{
              borderColor: selected ? 'hsl(var(--primary))' : 'hsl(var(--border))',
              backgroundColor: selected ? 'hsl(var(--primary) / 0.2)' : 'transparent',
            }}
          >
            {selected && <Check className="w-3 h-3 text-primary" />}
          </div>
        </div>

        {/* Mini timeline preview */}
        <ResolutionTimeline
          existingEvent={existingEvent}
          newEvent={newEvent}
          resolution={r}
        />

        <div
          className="text-[10px] text-muted-foreground flex items-center gap-1 rounded-lg px-2 py-1.5 mt-2"
          style={{ backgroundColor: 'hsl(var(--muted))' }}
        >
          <ArrowRight className="w-2.5 h-2.5 shrink-0" />
          <span>Impact: {r.impact}</span>
        </div>
      </div>
    </motion.div>
  );
};

const ConflictModal: React.FC<Props> = ({ open, conflicts, pendingEvent, onResolve, onForceAdd, onClose }) => {
  const events = useCalendarStore((s) => s.events);
  const conflict = conflicts[0];
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [resolved, setResolved] = useState(false);

  const resolutions = React.useMemo(() => {
    if (!conflict) return [];
    const primary = generateResolutions(conflict);
    const alternatives = getAlternativeResolutions(conflict);
    return [primary, ...alternatives];
  }, [conflict]);

  // Auto-select recommended
  React.useEffect(() => {
    const rec = resolutions.find((r) => r.recommended);
    if (rec) setSelectedId(rec.id);
  }, [resolutions]);

  if (!conflict || !pendingEvent) return null;

  const allEvts = [conflict.existingEvent, pendingEvent];
  const minH = Math.min(...allEvts.map((e) => e.startHour));
  const maxH = Math.max(...allEvts.map((e) => e.endHour)) + 1;

  const getTop = (h: number, m: number) => ((h - minH) * 60 + m) / 60 * MINI_HOUR_H;
  const getHeight = (e: CalEvent) => (eventDurationMinutes(e) / 60) * MINI_HOUR_H;

  const handleAcceptSelected = () => {
    const r = resolutions.find((res) => res.id === selectedId);
    if (r) {
      setResolved(true);
      setTimeout(() => {
        onResolve(r, conflict);
        setResolved(false);
        setSelectedId(null);
      }, 600);
    }
  };

  const handleLetAIDecide = () => {
    const rec = resolutions.find((r) => r.recommended) || resolutions[0];
    setSelectedId(rec.id);
    setResolved(true);
    setTimeout(() => {
      onResolve(rec, conflict);
      setResolved(false);
      setSelectedId(null);
    }, 600);
  };

  const handleDragEnd = (_: any, info: PanInfo) => {
    if (info.offset.y > 100) onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-[4px] z-[60]"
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
            className="fixed bottom-0 left-0 right-0 z-[60] max-w-md mx-auto touch-none"
          >
            <div
              className="rounded-t-3xl p-5 pb-8 shadow-2xl max-h-[92vh] overflow-y-auto"
              style={{ backgroundColor: 'hsl(var(--card))' }}
            >
              {/* Drag handle */}
              <div className="flex justify-center mb-3">
                <div className="w-10 h-1 rounded-full" style={{ backgroundColor: 'hsl(var(--muted-foreground))' }} />
              </div>

              {/* Header */}
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center"
                    style={{
                      backgroundColor: 'hsl(var(--destructive) / 0.15)',
                    }}
                  >
                    <AlertTriangle className="w-4.5 h-4.5 text-destructive" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-foreground">Schedule Conflict Detected</h2>
                    <p className="text-[11px] text-muted-foreground">SmartCal AI has found solutions</p>
                  </div>
                </div>
                <button onClick={onClose} className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Conflict description card */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="rounded-xl p-3.5 mb-4"
                style={{
                  backgroundColor: 'hsl(var(--destructive) / 0.08)',
                  border: '1px solid hsl(var(--destructive) / 0.2)',
                }}
              >
                <p className="text-sm text-foreground leading-relaxed">
                  "<span className="font-semibold">{pendingEvent.title}</span>" at{' '}
                  <span className="font-semibold">{formatTime(pendingEvent.startHour, pendingEvent.startMin)}</span> conflicts with{' '}
                  <span className="font-semibold">{conflict.existingEvent.title}</span> (
                  {formatTime(conflict.existingEvent.startHour, conflict.existingEvent.startMin)} –{' '}
                  {formatTime(conflict.existingEvent.endHour, conflict.existingEvent.endMin)})
                </p>
                <div className="flex items-center gap-1.5 mt-2 text-xs text-destructive font-medium">
                  <Clock className="w-3 h-3" />
                  {conflict.overlapMinutes}-minute overlap
                </div>
              </motion.div>

              {/* Visual overlap timeline */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="mb-5"
              >
                <div className="text-xs font-semibold text-muted-foreground mb-2">Overlap Timeline</div>
                <div
                  className="relative rounded-2xl p-3 pl-14"
                  style={{
                    backgroundColor: 'hsl(var(--card))',
                    height: (maxH - minH) * MINI_HOUR_H + 20,
                  }}
                >
                  {/* Hour labels and lines */}
                  {Array.from({ length: maxH - minH + 1 }, (_, i) => (
                    <React.Fragment key={i}>
                      <div className="absolute left-2 text-[9px] text-muted-foreground font-medium" style={{ top: i * MINI_HOUR_H + 10 }}>
                        {formatTime(minH + i, 0)}
                      </div>
                      <div
                        className="absolute left-14 right-3 h-px"
                        style={{ top: i * MINI_HOUR_H + 14, backgroundColor: 'hsl(var(--border) / 0.5)' }}
                      />
                    </React.Fragment>
                  ))}

                  {/* Existing event */}
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 }}
                    className="absolute left-14 right-[52%] rounded-lg px-2 py-1 text-[10px] font-semibold truncate"
                    style={{
                      top: getTop(conflict.existingEvent.startHour, conflict.existingEvent.startMin) + 10,
                      height: Math.max(getHeight(conflict.existingEvent), 22),
                      backgroundColor: 'hsl(var(--cal-blue) / 0.15)',
                      borderLeft: '3px solid hsl(var(--cal-blue))',
                      color: 'hsl(var(--cal-blue))',
                    }}
                  >
                    {conflict.existingEvent.title}
                  </motion.div>

                  {/* Pending event */}
                  <motion.div
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 }}
                    className="absolute left-[52%] right-3 rounded-lg px-2 py-1 text-[10px] font-semibold truncate"
                    style={{
                      top: getTop(pendingEvent.startHour, pendingEvent.startMin) + 10,
                      height: Math.max(getHeight(pendingEvent), 22),
                      backgroundColor: 'hsl(var(--destructive) / 0.15)',
                      border: '2px dashed hsl(var(--destructive) / 0.5)',
                      color: 'hsl(var(--destructive))',
                    }}
                  >
                    {pendingEvent.title}
                  </motion.div>

                  {/* Red glow overlap zone */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5, duration: 0.5 }}
                    className="absolute left-14 right-3 rounded-lg"
                    style={{
                      top: getTop(
                        Math.max(conflict.existingEvent.startHour, pendingEvent.startHour),
                        Math.max(conflict.existingEvent.startMin, pendingEvent.startMin)
                      ) + 10,
                      height: Math.max((conflict.overlapMinutes / 60) * MINI_HOUR_H, 8),
                      backgroundColor: 'hsl(var(--destructive) / 0.1)',
                      border: '1px dashed hsl(var(--destructive) / 0.4)',
                    }}
                  />
                </div>
              </motion.div>

              {/* Resolution options */}
              <div className="mb-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.25 }}
                  className="flex items-center gap-1.5 text-xs font-semibold text-primary mb-3"
                >
                  AI Resolution Options
                </motion.div>
                <div className="space-y-2.5">
                  {resolutions.map((r, idx) => (
                    <ResolutionCard
                      key={r.id}
                      resolution={r}
                      existingEvent={conflict.existingEvent}
                      newEvent={pendingEvent}
                      index={idx}
                      selected={selectedId === r.id}
                      onSelect={() => setSelectedId(r.id)}
                      onAccept={handleAcceptSelected}
                    />
                  ))}
                </div>
              </div>

              {/* Resolved overlay */}
              <AnimatePresence>
                {resolved && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 rounded-t-3xl flex items-center justify-center z-10 backdrop-blur-sm"
                    style={{ backgroundColor: 'hsl(var(--muted))' }}
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: [0, 1.2, 1] }}
                      className="w-16 h-16 rounded-full bg-accent text-accent-foreground flex items-center justify-center"
                      style={{ boxShadow: '0 0 24px hsl(var(--accent) / 0.5)' }}
                    >
                      <Check className="w-8 h-8" strokeWidth={3} />
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Action buttons */}
              <div className="space-y-2">
                {selectedId && (
                  <motion.button
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={handleAcceptSelected}
                    className="w-full py-3 rounded-xl font-semibold text-sm bg-primary text-primary-foreground neon-btn active:scale-95 transition-transform"
                  >
                    <Check className="w-4 h-4 inline mr-1.5" />
                    Apply Selected Resolution
                  </motion.button>
                )}

                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={handleLetAIDecide}
                  className="w-full py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform"
                  style={{
                    backgroundColor: 'hsl(var(--primary) / 0.1)',
                    color: 'hsl(var(--primary))',
                    border: '1px solid hsl(var(--primary) / 0.3)',
                  }}
                >
                  Let AI Decide
                </motion.button>

                <button
                  onClick={onClose}
                  className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors py-2.5 rounded-xl"
                >
                  I'll handle this myself
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default ConflictModal;
