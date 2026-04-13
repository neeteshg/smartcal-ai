import React, { useState, useEffect } from 'react';
import { CalendarDays, Plus, CheckCircle2, Circle, BookOpen, Calendar as CalendarIcon, Sparkles, CheckSquare } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useTaskStore, Task, Priority } from '@/store/useTaskStore';
import { useStudyStore } from '@/store/useStudyStore';
import { findNextFreeSlot, formatSlotTime } from '@/lib/scheduling';


const navItems = [
  { id: 'day', label: 'Day View', icon: CalendarDays },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
];

const priorityColor: Record<Priority, string> = {
  High: 'hsl(var(--destructive))',
  Medium: 'hsl(var(--cal-yellow))',
  Low: 'hsl(var(--accent))',
};

const DesktopLeftPanel: React.FC = () => {
  const { activeTab, setActiveTab, setShowNewEvent, events, addEvent } = useCalendarStore();
  const { tasks, addTask, toggleTask, clearCompleted, scheduleTask, unscheduleTask } = useTaskStore();
  const { assignments } = useStudyStore();

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [addedNotification, setAddedNotification] = useState<string | null>(null);
  const [removedTaskId, setRemovedTaskId] = useState<string | null>(null);

  const remaining = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);

  const studyTasks = assignments.map((a) => {
    const completed = a.sessions.filter((s) => s.completed).length;
    return {
      id: `study-${a.id}`,
      title: `${a.courseName}: ${a.assignmentName}`,
      done: completed,
      total: a.sessionCount,
      progress: (completed / a.sessionCount) * 100,
    };
  });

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

  useEffect(() => {
    const scheduledTasks = tasks.filter((t) => t.scheduled && t.scheduledEventId);
    for (const task of scheduledTasks) {
      const eventExists = events.some((e) => e.id === task.scheduledEventId);
      if (!eventExists) {
        unscheduleTask(task.id);
        setRemovedTaskId(task.id);
        setTimeout(() => setRemovedTaskId(null), 2000);
      }
    }
  }, [events, tasks, unscheduleTask]);

  return (
    <div
      className="w-[300px] shrink-0 flex flex-col border-r border-border/40 h-full overflow-hidden"
      style={{ backgroundColor: 'hsl(var(--card))' }}
    >
      {/* Navigation */}
      <nav className="px-3 pt-4 pb-2 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
              style={
                active
                  ? {
                      backgroundColor: 'hsl(191 100% 50% / 0.08)',
                      boxShadow: 'inset 0 0 0 1px hsl(191 100% 50% / 0.2)',
                    }
                  : undefined
              }
            >
              <Icon className="w-4.5 h-4.5" strokeWidth={active ? 2.2 : 1.5} />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Quick Add Event */}
      <div className="px-3 py-2">
        <button
          onClick={() => setShowNewEvent(true)}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground bg-primary"
        >
          <Plus className="w-4 h-4" />
          New Event
        </button>
      </div>

      <div className="mx-3 border-t border-border/30 my-2" />

      {/* Task section */}
      <div className="flex-1 overflow-y-auto px-3 pb-3">
        <h3 className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
          Tasks ({remaining.length})
        </h3>

        {/* Add task form */}
        <div className="mb-3 space-y-2">
          <div className="flex items-center gap-1.5">
            <input
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              placeholder="Add a task..."
              className="flex-1 text-[11px] px-2.5 py-2 rounded-lg bg-background text-foreground border border-border placeholder:text-muted-foreground outline-none focus:border-primary"
            />
            <button
              onClick={handleAdd}
              disabled={!newTaskTitle.trim()}
              className="shrink-0 px-2.5 py-2 rounded-lg text-[11px] font-semibold disabled:opacity-40 bg-primary text-primary-foreground"
            >
              Add & Schedule
            </button>
          </div>
        </div>

        {addedNotification && (
          <div className="text-[10px] font-medium px-2 py-1.5 rounded-lg mb-2 bg-background border border-border" style={{ color: 'hsl(var(--cal-green))' }}>
            {addedNotification}
          </div>
        )}


        {studyTasks.filter((st) => st.progress < 100).map((st) => (
          <div key={st.id} className="flex items-center gap-2 py-2 px-2 rounded-lg mb-1 bg-background">
            <div className="w-6 h-6 rounded-md flex items-center justify-center shrink-0" style={{ backgroundColor: 'hsl(var(--cal-orange) / 0.15)' }}>
              <BookOpen className="w-3 h-3" style={{ color: 'hsl(var(--cal-orange))' }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-medium truncate">{st.title}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="flex-1 h-1 rounded-full overflow-hidden bg-muted">
                  <div className="h-full rounded-full" style={{ width: `${st.progress}%`, backgroundColor: 'hsl(var(--cal-orange))' }} />
                </div>
                <span className="text-[9px] text-muted-foreground">{st.done}/{st.total}</span>
              </div>
            </div>
          </div>
        ))}

        {[...remaining, ...done].map((task) => (
          <div key={task.id} className="flex items-center gap-2 py-1.5 px-1 group">
            <button onClick={() => toggleTask(task.id)} className="shrink-0">
              {task.completed ? (
                <CheckCircle2 className="w-4 h-4" style={{ color: 'hsl(var(--cal-green))' }} />
              ) : (
                <Circle className="w-4 h-4 text-muted-foreground/50 group-hover:text-primary transition-colors" />
              )}
            </button>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1">
                <p className={`text-[11px] font-medium truncate ${task.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                  {task.title}
                </p>
                {task.scheduled && !task.completed && (
                  <CalendarIcon className="w-3 h-3 shrink-0 text-primary" />
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: priorityColor[task.priority], opacity: task.completed ? 0.5 : 1 }} />
                <span className="text-[9px] text-muted-foreground">{task.priority}</span>
                {task.scheduled && !task.completed && (
                  <span className="text-[9px] font-medium" style={{ color: 'hsl(var(--cal-green))' }}>Scheduled ✓</span>
                )}
                {removedTaskId === task.id && (
                  <span className="text-[9px] text-muted-foreground">Removed from calendar</span>
                )}
              </div>
            </div>
          </div>
        ))}

        {done.length > 0 && (
          <button onClick={clearCompleted} className="text-[9px] font-medium py-1.5 px-1 text-muted-foreground">
            Clear completed
          </button>
        )}
      </div>
    </div>
  );
};

export default DesktopLeftPanel;
