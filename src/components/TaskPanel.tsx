import React, { useState, useEffect } from 'react';
import { AnimatePresence, PanInfo, motion } from 'framer-motion';
import { CheckCircle2, Circle, Plus, ChevronUp, ChevronDown, BookOpen, Calendar, Sparkles, Clock, Zap } from 'lucide-react';
import { useTaskStore, Task, Priority } from '@/store/useTaskStore';
import { useStudyStore } from '@/store/useStudyStore';
import { useCalendarStore } from '@/store/useCalendarStore';
import { findNextFreeSlot, formatSlotTime } from '@/lib/scheduling';
import { toast } from 'sonner';

const priorityColor: Record<Priority, string> = {
  High: 'hsl(var(--destructive))',
  Medium: 'hsl(var(--cal-yellow))',
  Low: 'hsl(var(--accent))',
};

const DEMO_TODAY = 'Mon';
const PREVIEW_TASK_COUNT = 4;

interface TaskPanelProps {
  onHighlightEvent?: (eventId: string) => void;
}

const TaskPanel: React.FC<TaskPanelProps> = ({ onHighlightEvent }) => {
  const { tasks, addTask, toggleTask, clearCompleted, scheduleTask, unscheduleTask } = useTaskStore();
  const { assignments } = useStudyStore();
  const { events, addEvent } = useCalendarStore();
  const [expanded, setExpanded] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [addedNotification, setAddedNotification] = useState<string | null>(null);
  const [removedNotification, setRemovedNotification] = useState<string | null>(null);

  const studyTasks = assignments.map((a) => {
    const sessionsCompleted = a.sessions.filter((s) => s.completed).length;
    return {
      id: `study-task-${a.id}`,
      title: `${a.courseName}: ${a.assignmentName}`,
      sessionsCompleted,
      totalSessions: a.sessionCount,
      progress: (sessionsCompleted / a.sessionCount) * 100,
      isStudy: true,
    };
  });

  const remaining = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);
  const unscheduledTasks = remaining.filter((t) => !t.scheduled);
  const schedulableTasks = unscheduledTasks.filter((t) => t.estimatedMinutes);

  const doScheduleTask = (task: Task, slot: { startHour: number; startMin: number; endHour: number; endMin: number }) => {
    const eventId = `task-${task.id}-${Date.now()}`;
    addEvent({
      id: eventId,
      title: task.title,
      startHour: slot.startHour,
      startMin: slot.startMin,
      endHour: slot.endHour,
      endMin: slot.endMin,
      type: 'study',
      aiGenerated: true,
      aiNote: 'Scheduled from your to-do list',
      dayOfWeek: 0,
    });
    scheduleTask(task.id, eventId);
  };

  const handleScheduleAll = () => {
    let scheduled = 0;
    for (const task of schedulableTasks) {
      const duration = task.estimatedMinutes || 60;
      const slot = findNextFreeSlot(events, duration);
      if (slot) {
        doScheduleTask(task, slot);
        scheduled++;
      }
    }
    if (scheduled > 0) {
      toast.success(`${scheduled} task${scheduled > 1 ? 's' : ''} added to your calendar`);
    }
  };

  const handleAdd = () => {
    if (!newTaskTitle.trim()) return;
    const taskId = `t-${Date.now()}`;
    const newTask: Task = {
      id: taskId,
      title: newTaskTitle.trim(),
      priority: 'Medium',
      completed: false,
      scheduled: false,
    };
    addTask(newTask);

    // Auto-schedule always
    const slot = findNextFreeSlot(events, 60);
    if (slot) {
      doScheduleTask({ ...newTask }, slot);
      setAddedNotification(`Added to calendar: ${newTask.title} at ${formatSlotTime(slot)}`);
      setTimeout(() => setAddedNotification(null), 3000);
    }

    setNewTaskTitle('');
  };

  const handleTaskTap = (task: Task) => {
    if (task.scheduled && task.scheduledEventId && onHighlightEvent) {
      onHighlightEvent(task.scheduledEventId);
    }
  };

  useEffect(() => {
    const scheduledTasks = tasks.filter((t) => t.scheduled && t.scheduledEventId);
    for (const task of scheduledTasks) {
      const eventExists = events.some((e) => e.id === task.scheduledEventId);
      if (!eventExists) {
        unscheduleTask(task.id);
        setRemovedNotification(task.id);
        setTimeout(() => setRemovedNotification(null), 2000);
      }
    }
  }, [events, tasks, unscheduleTask]);

  const handleDrag = (_: any, info: PanInfo) => {
    if (info.offset.y < -40) setExpanded(true);
    if (info.offset.y > 40) setExpanded(false);
  };

  const visibleTasks = expanded ? [...remaining, ...done] : remaining.slice(0, PREVIEW_TASK_COUNT);
  const hiddenCount = remaining.length + done.length - visibleTasks.length;

  const renderTask = (task: Task) => {
    const isOverdue = !task.completed && task.dueDate && !task.dueDate.toLowerCase().includes('today') && !task.dueDate.toLowerCase().includes(DEMO_TODAY.toLowerCase());
    return (
      <div
        key={task.id}
        className="flex items-center gap-2.5 py-2 group"
        style={isOverdue ? { opacity: 0.5 } : undefined}
        onClick={() => handleTaskTap(task)}
      >
        <button onClick={(e) => { e.stopPropagation(); toggleTask(task.id); }} className="shrink-0">
          {task.completed ? (
            <CheckCircle2 className="w-[18px] h-[18px]" style={{ color: 'hsl(var(--cal-green))' }} />
          ) : isOverdue ? (
            <Clock className="w-[18px] h-[18px]" style={{ color: 'hsl(var(--muted-foreground))' }} />
          ) : (
            <Circle className="w-[18px] h-[18px] text-muted-foreground/40 group-hover:text-primary transition-colors" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p
              className={`text-sm font-medium truncate ${
                task.completed ? 'text-muted-foreground' : isOverdue ? 'text-muted-foreground' : 'text-foreground'
              }`}
              style={
                task.completed
                  ? { textDecoration: 'line-through', textDecorationColor: 'hsl(var(--cal-green))' }
                  : isOverdue
                  ? { textDecoration: 'line-through', textDecorationColor: 'hsl(var(--muted-foreground))' }
                  : undefined
              }
            >
              {task.title}
            </p>
            {task.scheduled && !task.completed && (
              <Calendar className="w-3 h-3 shrink-0 text-primary" />
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5">
            {task.dueDate && (
              <span className="text-[10px] text-muted-foreground">Due {task.dueDate}</span>
            )}
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: priorityColor[task.priority],
                opacity: task.completed ? 0.5 : 1,
              }}
            />
            <span className="text-[10px] text-muted-foreground">{task.priority}</span>
            {task.scheduled && !task.completed && (
              <span className="text-[10px] font-medium" style={{ color: 'hsl(var(--cal-green))' }}>Scheduled ✓</span>
            )}
            {isOverdue && !task.completed && (
              <span className="text-[10px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>Past due</span>
            )}
            {removedNotification === task.id && (
              <span className="text-[10px] text-muted-foreground">Removed from calendar</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Added notification */}
      <AnimatePresence>
        {addedNotification && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-36 left-4 right-4 z-50 max-w-md mx-auto px-4 py-2 rounded-xl text-xs font-medium"
            style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', color: 'hsl(var(--cal-green))' }}
          >
            {addedNotification}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        data-tour="task-panel"
        className="fixed bottom-[4.5rem] left-0 right-0 z-30 max-w-md mx-auto"
        animate={{ height: expanded ? '55vh' : 'auto' }}
        transition={{ type: 'spring', damping: 28, stiffness: 320 }}
      >
        <div
          className="h-full rounded-t-2xl shadow-[0_-4px_24px_rgba(0,0,0,0.4)] flex flex-col overflow-hidden"
          style={{
            backgroundColor: 'hsl(var(--card))',
            borderTop: '1px solid hsl(var(--border) / 0.6)',
          }}
        >
          {/* Header bar */}
          <motion.button
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDrag}
            onClick={() => setExpanded(!expanded)}
            className="flex items-center justify-between px-4 py-3 shrink-0 cursor-grab active:cursor-grabbing"
          >
            <div className="flex items-center gap-2">
              <div className="w-8 h-1 rounded-full bg-muted" />
            </div>
            <span className="text-xs font-semibold text-muted-foreground">
              {remaining.length} task{remaining.length !== 1 ? 's' : ''} remaining
            </span>
            {expanded ? (
              <ChevronDown className="w-4 h-4 text-muted-foreground" />
            ) : (
              <ChevronUp className="w-4 h-4 text-muted-foreground" />
            )}
          </motion.button>

          {/* Always-visible preview tasks */}
          <div className={`px-4 pb-2 space-y-0.5 ${expanded ? 'flex-1 overflow-y-auto pb-3' : ''}`}>
            {/* AI auto-suggest banner */}
            {schedulableTasks.length >= 3 && (
              <div
                className="flex items-center justify-between px-3 py-2 rounded-xl mb-2"
                style={{ backgroundColor: 'hsl(var(--primary) / 0.08)', border: '1px solid hsl(var(--primary) / 0.2)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Zap className="w-3.5 h-3.5 shrink-0 text-primary" />
                  <span className="text-[11px] font-medium text-foreground truncate">
                    SmartCal can schedule {schedulableTasks.length} tasks for you
                  </span>
                </div>
                <button
                  onClick={handleScheduleAll}
                  className="shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold ml-2"
                  style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                >
                  Schedule All
                </button>
              </div>
            )}

            {/* Add task form (visible when expanded) */}
            {expanded && (
              <div className="flex items-center gap-2 mb-2">
                <input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
                  placeholder="Add a task..."
                  className="flex-1 text-xs px-3 py-2 rounded-lg bg-background text-foreground border border-border placeholder:text-muted-foreground outline-none focus:border-primary"
                />
                <button
                  onClick={handleAdd}
                  disabled={!newTaskTitle.trim()}
                  className="shrink-0 px-3 py-2 rounded-lg text-xs font-semibold disabled:opacity-40"
                  style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                >
                  Add & Schedule
                </button>
              </div>
            )}

            {/* Study progress (when expanded) */}
            {expanded && studyTasks.filter((st) => st.progress < 100).map((st) => (
              <div
                key={st.id}
                className="flex items-center gap-2.5 py-2.5 px-2 rounded-xl bg-background"
              >
                <div
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: 'hsl(var(--cal-orange) / 0.15)' }}
                >
                  <BookOpen className="w-3.5 h-3.5" style={{ color: 'hsl(var(--cal-orange))' }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{st.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 rounded-full overflow-hidden bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${st.progress}%`,
                          backgroundColor: 'hsl(var(--cal-orange))',
                        }}
                      />
                    </div>
                    <span className="text-[9px] text-muted-foreground shrink-0">
                      {st.sessionsCompleted}/{st.totalSessions}
                    </span>
                  </div>
                </div>
              </div>
            ))}

            {/* Task list */}
            {visibleTasks.map(renderTask)}

            {/* See all link (when collapsed with hidden tasks) */}
            {!expanded && hiddenCount > 0 && (
              <button
                onClick={() => setExpanded(true)}
                className="text-[11px] font-medium py-1.5 px-1 text-primary"
              >
                See all {remaining.length + done.length} tasks →
              </button>
            )}

            {/* Clear completed (when expanded) */}
            {expanded && done.length > 0 && (
              <button
                onClick={clearCompleted}
                className="text-[11px] font-medium py-2 text-muted-foreground"
              >
                Clear completed
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </>
  );
};

export default TaskPanel;
