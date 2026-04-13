import React, { useState, useEffect } from 'react';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import { Car, UtensilsCrossed, BookOpen, Coffee, AlertTriangle, Check, X, Zap, ArrowRight, CheckCheck } from 'lucide-react';
import { AISuggestion, SuggestionCategory, CalEvent } from '@/lib/data';
import { generateSuggestions } from '@/lib/suggestions';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useTaskStore } from '@/store/useTaskStore';
import { findNextFreeSlot, formatSlotTime } from '@/lib/scheduling';
import RebalancePanel from './RebalancePanel';
import FocusModeCard from './FocusModeCard';

const categoryConfig: Record<SuggestionCategory, { icon: React.ElementType; colorVar: string; group: number; groupLabel: string }> = {
  conflict: { icon: AlertTriangle, colorVar: '--destructive', group: 0, groupLabel: 'Conflicts' },
  travel: { icon: Car, colorVar: '--cal-purple', group: 1, groupLabel: 'Time-Sensitive' },
  meal: { icon: UtensilsCrossed, colorVar: '--cal-green', group: 1, groupLabel: 'Time-Sensitive' },
  study: { icon: BookOpen, colorVar: '--cal-orange', group: 2, groupLabel: 'Optimizations' },
  break: { icon: Coffee, colorVar: '--cal-yellow', group: 2, groupLabel: 'Optimizations' },
};

// Simple suggestion row
const SuggestionRow: React.FC<{
  suggestion: AISuggestion;
  onAdd: (s: AISuggestion) => void;
  onDismiss: (id: string) => void;
}> = ({ suggestion, onAdd, onDismiss }) => {
  const config = categoryConfig[suggestion.category];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      transition={{ type: 'spring', damping: 24, stiffness: 300 }}
      className="flex items-center gap-3 p-3 rounded-xl"
      style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
    >
      {/* Icon */}
      <div
        className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
        style={{
          backgroundColor: `hsl(var(${config.colorVar}) / 0.15)`,
          color: `hsl(var(${config.colorVar}))`,
        }}
      >
        <Icon className="w-4 h-4" />
      </div>

      {/* Title + why */}
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm text-foreground truncate">{suggestion.title}</div>
        <div className="text-xs text-muted-foreground truncate">{suggestion.detail}</div>
      </div>

      {/* Accept */}
      <button
        onClick={() => onAdd(suggestion)}
        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors active:scale-95"
        style={{ backgroundColor: 'hsl(var(--accent) / 0.15)', color: 'hsl(var(--accent))' }}
        title="Accept"
      >
        <Check className="w-4 h-4" />
      </button>

      {/* Dismiss */}
      <button
        onClick={() => onDismiss(suggestion.id)}
        className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors active:scale-95"
        style={{ backgroundColor: 'hsl(var(--destructive) / 0.15)', color: 'hsl(var(--destructive))' }}
        title="Dismiss"
      >
        <X className="w-3 h-3" />
      </button>
    </motion.div>
  );
};

interface Props {
  open?: boolean;
  onClose?: () => void;
}

const AISuggestionsSheet: React.FC<Props> = () => {
  const { addEvent, events } = useCalendarStore();
  const { tasks, scheduleTask } = useTaskStore();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [showRebalance, setShowRebalance] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [hasNewDot, setHasNewDot] = useState(true);
  const [acceptedAll, setAcceptedAll] = useState(false);

  // Dynamically generate AI suggestions from current events + unscheduled tasks
  const dynamicSuggestions: AISuggestion[] = React.useMemo(() => {
    const suggestedEvents = generateSuggestions(events);
    const eventSuggestions = suggestedEvents.map((e, i) => {
      const categoryMap: Record<string, SuggestionCategory> = {
        travel: 'travel', meal: 'meal', study: 'study', break: 'break',
      };
      const category = categoryMap[e.type] || 'study';
      return {
        id: e.id,
        category,
        title: e.title,
        subtitle: `${e.startHour > 12 ? e.startHour - 12 : e.startHour}:${String(e.startMin).padStart(2, '0')} ${e.startHour >= 12 ? 'PM' : 'AM'}`,
        detail: e.aiNote || (category === 'study' ? 'Fill gap between classes with focused study' : category === 'travel' ? 'Travel buffer between locations' : category === 'meal' ? 'Don\'t forget to eat!' : 'Take a break'),
        priority: category === 'travel' ? 3 : category === 'meal' ? 2 : 1,
        startHour: e.startHour,
        startMin: e.startMin,
        endHour: e.endHour,
        endMin: e.endMin,
      };
    });

    // Add suggestions from unscheduled tasks with estimatedMinutes
    const unscheduledTasks = tasks.filter((t) => !t.completed && !t.scheduled && t.estimatedMinutes);
    const taskSuggestions: AISuggestion[] = unscheduledTasks.map((task) => {
      const slot = findNextFreeSlot(events, task.estimatedMinutes || 60);
      return {
        id: `task-suggest-${task.id}`,
        category: 'study' as SuggestionCategory,
        title: task.title,
        subtitle: slot ? formatSlotTime(slot) : 'No slot found',
        detail: `From your to-do list${task.dueDate ? ` · Due ${task.dueDate}` : ''}`,
        priority: task.priority === 'High' ? 3 : task.priority === 'Medium' ? 2 : 1,
        startHour: slot?.startHour,
        startMin: slot?.startMin,
        endHour: slot?.endHour,
        endMin: slot?.endMin,
        _taskId: task.id,
      } as AISuggestion & { _taskId?: string };
    }).filter((s) => s.startHour != null);

    return [...eventSuggestions, ...taskSuggestions];
  }, [events, tasks]);

  const longStudyBlocks = events.filter(
    (e) => e.type === 'study' && (e.endHour * 60 + e.endMin) - (e.startHour * 60 + e.startMin) >= 120
  );

  useEffect(() => {
    if (expanded && hasNewDot) setHasNewDot(false);
  }, [expanded, hasNewDot]);

  const handleAdd = (s: AISuggestion & { _taskId?: string }) => {
    const typeMap: Record<SuggestionCategory, CalEvent['type']> = {
      travel: 'travel', meal: 'meal', study: 'study', break: 'break', conflict: 'class',
    };
    const eventId = `ai-${Date.now()}-${s.id}`;
    const event: CalEvent = {
      id: eventId,
      title: s.title,
      startHour: s.startHour ?? 16,
      startMin: s.startMin ?? 0,
      endHour: s.endHour ?? 17,
      endMin: s.endMin ?? 0,
      type: typeMap[s.category],
      aiGenerated: true,
      aiNote: s.detail,
    };
    addEvent(event);
    // If this suggestion came from a task, mark the task as scheduled
    if (s._taskId) {
      scheduleTask(s._taskId, eventId);
    }
    setDismissed((d) => new Set(d).add(s.id));
    setHasNewDot(true);
  };

  const handleDismiss = (id: string) => {
    setDismissed((d) => new Set(d).add(id));
  };

  const visible = dynamicSuggestions
    .filter((s) => !dismissed.has(s.id))
    .sort((a, b) => b.priority - a.priority);

  // Group by urgency
  const grouped = visible.reduce<Record<string, AISuggestion[]>>((acc, s) => {
    const label = categoryConfig[s.category].groupLabel;
    if (!acc[label]) acc[label] = [];
    acc[label].push(s);
    return acc;
  }, {});

  const groupOrder = ['Conflicts', 'Time-Sensitive', 'Optimizations'];
  const orderedGroups = groupOrder.filter((g) => grouped[g]?.length);

  const handleAcceptAll = () => {
    visible.forEach((s) => handleAdd(s));
    setAcceptedAll(true);
    setTimeout(() => {
      setExpanded(false);
      setAcceptedAll(false);
    }, 1200);
  };

  const handleDrag = (_: any, info: PanInfo) => {
    if (info.offset.y < -40) setExpanded(true);
    if (info.offset.y > 40) setExpanded(false);
  };

  return (
    <>
      <motion.div
        className="fixed bottom-[4.5rem] left-0 right-0 z-40 max-w-md mx-auto"
        animate={{ height: expanded ? '50vh' : 48 }}
        transition={{ type: 'spring', damping: 26, stiffness: 300 }}
      >
        <div
          className="h-full rounded-t-2xl shadow-[0_-4px_24px_rgba(0,0,0,0.4)] flex flex-col overflow-hidden"
          style={{ backgroundColor: 'hsl(var(--card))', borderTop: '1px solid hsl(var(--border))' }}
        >
          {/* Handle bar */}
          <motion.button
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDrag}
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-between px-4 py-3 shrink-0 cursor-grab active:cursor-grabbing"
          >
            <div className="w-10 h-1 rounded-full bg-border" />
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {visible.length} AI suggestion{visible.length !== 1 ? 's' : ''}
              </span>
              {hasNewDot && (
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: 'hsl(var(--accent))' }} />
              )}
            </div>
            <motion.svg
              animate={{ rotate: expanded ? 180 : 0 }}
              className="w-4 h-4 text-muted-foreground"
              viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round"
            >
              <path d="M18 15l-6-6-6 6" />
            </motion.svg>
          </motion.button>

          {/* Expanded content */}
          {expanded && (
            <div className="flex-1 overflow-y-auto px-4 pb-4 flex flex-col gap-3">
              {/* Value header */}
              <div className="pt-1 pb-2">
                <div className="text-sm font-semibold text-foreground">
                  SmartCal found {visible.length} way{visible.length !== 1 ? 's' : ''} to improve your day
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Based on your classes, location, and study patterns
                </div>
              </div>

              {/* Rebalance My Day */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowRebalance(true)}
                className="w-full p-3 rounded-xl text-foreground font-semibold text-sm flex items-center justify-center gap-2 relative overflow-hidden"
                style={{ background: 'hsl(var(--background))', border: '1px solid transparent', backgroundClip: 'padding-box' }}
              >
                <div
                  className="absolute inset-0 rounded-xl pointer-events-none"
                  style={{
                    padding: '1px',
                    background: 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)))',
                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude',
                    borderRadius: '12px',
                  }}
                />
                <Zap className="w-4 h-4 text-primary" />
                Rebalance My Day
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </motion.button>

              {/* Focus Mode */}
              {longStudyBlocks.length > 0 && <FocusModeCard studyBlock={longStudyBlocks[0]} />}

              {/* Grouped suggestion cards */}
              {acceptedAll ? (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center py-8"
                >
                  <div className="w-14 h-14 rounded-full mx-auto flex items-center justify-center mb-3" style={{ backgroundColor: 'hsl(var(--accent) / 0.15)' }}>
                    <CheckCheck className="w-7 h-7" style={{ color: 'hsl(var(--accent))' }} />
                  </div>
                  <p className="text-sm font-medium text-foreground">All suggestions added!</p>
                  <p className="text-xs text-muted-foreground mt-1">Your calendar has been updated</p>
                </motion.div>
              ) : visible.length === 0 ? (
                <div className="text-center py-6">
                  <div className="text-3xl mb-2">✨</div>
                  <p className="text-sm text-muted-foreground">All caught up!</p>
                </div>
              ) : (
                <>
                  {orderedGroups.map((groupLabel) => (
                    <div key={groupLabel}>
                      <div className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground mb-2 px-1">
                        {groupLabel}
                      </div>
                      <div className="space-y-2">
                        <AnimatePresence mode="popLayout">
                          {grouped[groupLabel].map((s) => (
                            <SuggestionRow key={s.id} suggestion={s} onAdd={handleAdd} onDismiss={handleDismiss} />
                          ))}
                        </AnimatePresence>
                      </div>
                    </div>
                  ))}

                  {/* Accept all */}
                  <button
                    onClick={handleAcceptAll}
                    className="w-full py-3 rounded-xl text-sm font-semibold transition-colors active:scale-[0.98] mt-1"
                    style={{ backgroundColor: 'hsl(var(--card))', color: 'hsl(var(--accent))', border: '1px solid hsl(var(--border))' }}
                  >
                    <span className="flex items-center justify-center gap-2">
                      <CheckCheck className="w-4 h-4" />
                      Accept all suggestions
                    </span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </motion.div>

      <RebalancePanel open={showRebalance} onClose={() => setShowRebalance(false)} />
    </>
  );
};

export default AISuggestionsSheet;
