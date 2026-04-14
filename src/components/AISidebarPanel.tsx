import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Calendar, AlertTriangle, Clock, Check, X, ChevronRight, Zap, BookOpen } from 'lucide-react';
import { useTaskStore, Task, Priority } from '@/store/useTaskStore';
import { useCalendarStore } from '@/store/useCalendarStore';
import { findNextFreeSlot, formatSlotTime } from '@/lib/scheduling';
import { toast } from 'sonner';

const priorityOrder: Record<Priority, number> = { High: 3, Medium: 2, Low: 1 };

interface Suggestion {
  id: string;
  type: 'task' | 'gap' | 'alert';
  title: string;
  subtitle: string;
  reason: string;
  priority: number;
  icon: React.ElementType;
  iconColor: string;
  iconBg: string;
  action?: () => void;
  actionLabel?: string;
  taskId?: string;
  slot?: { startHour: number; startMin: number; endHour: number; endMin: number };
}

interface AISidebarPanelProps {
  sidebar?: boolean;
  onClose?: () => void;
}

const AISidebarPanel: React.FC<AISidebarPanelProps> = ({ sidebar = true, onClose }) => {
  const { tasks } = useTaskStore();
  const { events, addEvent, dateOffset } = useCalendarStore();
  const { scheduleTask } = useTaskStore();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const suggestions = useMemo(() => {
    const result: Suggestion[] = [];

    // ── 1. TASK-BASED SUGGESTIONS (from to-do list) ──
    const unscheduled = tasks.filter((t) => !t.completed && !t.scheduled);
    const withTime = unscheduled.filter((t) => t.estimatedMinutes);

    // Sort by priority (High first), then by due date (soonest first)
    const sorted = [...withTime].sort((a, b) => {
      const pDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (pDiff !== 0) return pDiff;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    });

    const selectedDate = new Date();
    selectedDate.setDate(selectedDate.getDate() + dateOffset);
    const selectedDayOfWeek = (selectedDate.getDay() + 6) % 7; // Monday=0
    const selectedYear = selectedDate.getFullYear();
    const selectedMonth = selectedDate.getMonth();
    const selectedDay = selectedDate.getDate();

    const dayFilteredEvents = events.filter((event) => {
      if (event.startISO) {
        const eventDate = new Date(event.startISO);
        return (
          eventDate.getFullYear() === selectedYear &&
          eventDate.getMonth() === selectedMonth &&
          eventDate.getDate() === selectedDay
        );
      }
      if (event.dayOfWeek !== undefined) return event.dayOfWeek === selectedDayOfWeek;
      return dateOffset === 0;
    });

    for (const task of sorted) {
      const slot = findNextFreeSlot(dayFilteredEvents, task.estimatedMinutes || 60);
      if (!slot) continue;

      const daysUntilDue = task.dueDate
        ? Math.ceil((new Date(task.dueDate + 'T23:59:59').getTime() - Date.now()) / 86400000)
        : null;

      let reason = '';
      if (daysUntilDue !== null && daysUntilDue <= 0) {
        reason = '⚠️ Overdue — schedule now';
      } else if (daysUntilDue !== null && daysUntilDue <= 2) {
        reason = `Due in ${daysUntilDue} day${daysUntilDue !== 1 ? 's' : ''} — only ${countFreeSlots(dayFilteredEvents, task.estimatedMinutes || 60)} slots left`;
      } else if (task.priority === 'High') {
        reason = 'High priority — best to tackle early';
      } else {
        reason = `${task.estimatedMinutes}min task · free slot available`;
      }

      result.push({
        id: `task-${task.id}`,
        type: 'task',
        title: `Schedule "${task.title}"`,
        subtitle: formatSlotTime(slot),
        reason,
        priority: priorityOrder[task.priority] + (daysUntilDue !== null && daysUntilDue <= 2 ? 5 : 0),
        icon: BookOpen,
        iconColor: task.priority === 'High' ? 'hsl(var(--destructive))' : 'hsl(var(--primary))',
        iconBg: task.priority === 'High' ? 'hsl(var(--destructive) / 0.1)' : 'hsl(var(--primary) / 0.1)',
        taskId: task.id,
        slot,
        actionLabel: 'Add to Calendar',
      });
    }

    // Tasks without time estimates — nudge to add them
    const noEstimate = unscheduled.filter((t) => !t.estimatedMinutes);
    if (noEstimate.length > 0) {
      result.push({
        id: 'alert-no-estimate',
        type: 'alert',
        title: `${noEstimate.length} task${noEstimate.length > 1 ? 's' : ''} missing time estimates`,
        subtitle: noEstimate.slice(0, 3).map((t) => t.title).join(', '),
        reason: 'Add estimated minutes to auto-schedule',
        priority: 1,
        icon: AlertTriangle,
        iconColor: 'hsl(var(--cal-yellow))',
        iconBg: 'hsl(var(--cal-yellow) / 0.1)',
      });
    }

    // ── 2. CALENDAR GAP SUGGESTIONS ──
    const realEvents = dayFilteredEvents.filter((e) => !e.aiGenerated);
    if (realEvents.length >= 2) {
      const sortedEvents = [...realEvents].sort(
        (a, b) => (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin)
      );
      for (let i = 0; i < sortedEvents.length - 1; i++) {
        const curr = sortedEvents[i];
        const next = sortedEvents[i + 1];
        const gapStart = curr.endHour * 60 + curr.endMin;
        const gapEnd = next.startHour * 60 + next.startMin;
        const gap = gapEnd - gapStart;

        if (gap >= 90 && withTime.length === 0) {
          const h = Math.floor(gapStart / 60);
          const m = gapStart % 60;
          const endH = Math.floor(gapEnd / 60);
          const endM = gapEnd % 60;
          
          // Helper for 12hr am/pm format
          const format12H = (hour: number, min: number) => {
            const isPM = hour >= 12;
            const h12 = hour % 12 || 12;
            return `${h12}:${String(min).padStart(2, '0')} ${isPM ? 'PM' : 'AM'}`;
          };
          
          result.push({
            id: `gap-${gapStart}`,
            type: 'gap',
            title: `${Math.floor(gap / 60)}h ${gap % 60}m free block`,
            subtitle: `${format12H(h, m)} — ${format12H(endH, endM)}`,
            reason: `Gap between "${curr.title}" and "${next.title}"`,
            priority: 0,
            icon: Clock,
            iconColor: 'hsl(var(--muted-foreground))',
            iconBg: 'hsl(var(--muted) / 0.5)',
          });
        }
      }
    }

    // ── 3. SMART ALERTS ──
    const overdueTasks = tasks.filter((t) => {
      if (t.completed || !t.dueDate) return false;
      return new Date(t.dueDate + 'T23:59:59').getTime() < Date.now();
    });
    if (overdueTasks.length > 0) {
      result.push({
        id: 'alert-overdue',
        type: 'alert',
        title: `${overdueTasks.length} overdue task${overdueTasks.length > 1 ? 's' : ''}`,
        subtitle: overdueTasks.map((t) => t.title).join(', '),
        reason: 'These tasks are past their due date',
        priority: 10,
        icon: AlertTriangle,
        iconColor: 'hsl(var(--destructive))',
        iconBg: 'hsl(var(--destructive) / 0.1)',
      });
    }

    // Sort by priority descending
    return result.sort((a, b) => b.priority - a.priority);
  }, [tasks, events, dateOffset]);

  const visible = suggestions.filter((s) => !dismissed.has(s.id));

  const handleAccept = (s: Suggestion) => {
    if (s.taskId && s.slot) {
      const eventId = `ai-task-${s.taskId}-${Date.now()}`;
      addEvent({
        id: eventId,
        title: tasks.find((t) => t.id === s.taskId)?.title || s.title,
        startHour: s.slot.startHour,
        startMin: s.slot.startMin,
        endHour: s.slot.endHour,
        endMin: s.slot.endMin,
        type: 'study',
        aiGenerated: true,
        aiAccepted: true,
        aiNote: s.reason,
      });
      scheduleTask(s.taskId, eventId);
      toast.success('Added to your calendar');
    }
    setDismissed((d) => new Set(d).add(s.id));
  };

  const handleDismiss = (s: Suggestion) => {
    setDismissed((d) => new Set(d).add(s.id));
  };

  if (!sidebar) return null;

  return (
    <div className="h-full flex flex-col" style={{ backgroundColor: 'hsl(var(--card))' }}>
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-border/40 relative">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-3 right-3 p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <div className="flex items-center gap-2 mb-1">
          <Sparkles className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold text-foreground tracking-tight">AI Suggestions</h2>
        </div>
        <p className="text-[11px] text-muted-foreground mr-6">
          {visible.length > 0
            ? `${visible.length} way${visible.length !== 1 ? 's' : ''} to optimize your day`
            : 'Add tasks with due dates to get smart suggestions'}
        </p>
      </div>

      {/* Suggestions list */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {visible.length === 0 && (
          <div className="text-center py-12 px-4">
            <div className="text-3xl mb-3">✨</div>
            <p className="text-sm font-medium text-foreground mb-1">All caught up!</p>
            <p className="text-xs text-muted-foreground">
              Add tasks with time estimates and due dates — SmartCal will suggest the best times to work on them.
            </p>
          </div>
        )}

        <AnimatePresence>
          {visible.map((s) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: 100 }}
              className="rounded-xl p-3 group"
              style={{
                backgroundColor: 'hsl(var(--background))',
                border: '1px solid hsl(var(--border) / 0.6)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                  style={{ backgroundColor: s.iconBg }}
                >
                  <s.icon className="w-4 h-4" style={{ color: s.iconColor }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-foreground leading-snug">{s.title}</p>
                  {s.subtitle && (
                    <p className="text-[11px] text-muted-foreground mt-0.5">{s.subtitle}</p>
                  )}
                  <p className="text-[10px] mt-1 leading-relaxed" style={{ color: s.type === 'alert' ? s.iconColor : 'hsl(var(--muted-foreground))' }}>
                    {s.reason}
                  </p>
                </div>
              </div>
              {s.taskId && s.slot && (
                <div className="flex items-center gap-2 mt-2.5 pl-10">
                  <button
                    onClick={() => handleAccept(s)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-colors"
                    style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                  >
                    <Check className="w-3 h-3" />
                    {s.actionLabel || 'Accept'}
                  </button>
                  <button
                    onClick={() => handleDismiss(s)}
                    className="px-3 py-1.5 rounded-lg text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                    style={{ border: '1px solid hsl(var(--border))' }}
                  >
                    Later
                  </button>
                </div>
              )}
              {s.type === 'alert' && (
                <div className="flex items-center gap-2 mt-2 pl-10">
                  <button
                    onClick={() => handleDismiss(s)}
                    className="text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};

function countFreeSlots(events: any[], durationMin: number): number {
  let count = 0;
  const sorted = [...events].sort((a, b) => (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin));
  for (let i = 0; i < sorted.length - 1; i++) {
    const gapStart = sorted[i].endHour * 60 + sorted[i].endMin;
    const gapEnd = sorted[i + 1].startHour * 60 + sorted[i + 1].startMin;
    if (gapEnd - gapStart >= durationMin) count++;
  }
  // Also count before first event and after last
  if (sorted.length > 0) {
    const firstStart = sorted[0].startHour * 60 + sorted[0].startMin;
    if (firstStart >= durationMin + 8 * 60) count++; // before first event (after 8am)
    const lastEnd = sorted[sorted.length - 1].endHour * 60 + sorted[sorted.length - 1].endMin;
    if (22 * 60 - lastEnd >= durationMin) count++; // after last event (before 10pm)
  }
  return count;
}

export default AISidebarPanel;
