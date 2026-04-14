import React, { useState, useEffect } from 'react';
import { AnimatePresence, PanInfo, motion } from 'framer-motion';
import { CheckCircle2, Circle, Plus, ChevronUp, ChevronDown, BookOpen, Calendar, Sparkles, Clock, Zap, Trash2, Tag, Flag, Pencil, X } from 'lucide-react';
import { useTaskStore, Task, Priority, TaskCategory } from '@/store/useTaskStore';
import { useStudyStore } from '@/store/useStudyStore';
import { useCalendarStore } from '@/store/useCalendarStore';
import { findNextFreeSlot, formatSlotTime } from '@/lib/scheduling';
import { toast } from 'sonner';

const priorityColor: Record<Priority, string> = {
  High: 'hsl(var(--destructive))',
  Medium: 'hsl(var(--cal-yellow))',
  Low: 'hsl(var(--accent))',
};

const categoryColors: Record<TaskCategory, string> = {
  Academics: 'hsl(var(--primary))',
  Career: 'hsl(var(--cal-purple))',
  Personal: 'hsl(var(--cal-orange))',
  Health: 'hsl(var(--cal-green))',
  Social: 'hsl(var(--cal-yellow))',
  Other: 'hsl(var(--muted-foreground))',
};

const PRIORITIES: Priority[] = ['High', 'Medium', 'Low'];
const CATEGORIES: TaskCategory[] = ['Academics', 'Career', 'Personal', 'Health', 'Social', 'Other'];
const PREVIEW_TASK_COUNT = 4;

interface TaskPanelProps {
  onHighlightEvent?: (eventId: string) => void;
  /** Render as a full-height sidebar instead of a bottom drawer */
  sidebar?: boolean;
  onClose?: () => void;
}

const TaskPanel: React.FC<TaskPanelProps> = ({ onHighlightEvent, sidebar = false, onClose }) => {
  const { tasks, addTask, updateTask, toggleTask, removeTask, clearCompleted, scheduleTask, unscheduleTask } = useTaskStore();
  const { assignments } = useStudyStore();
  const { events, addEvent } = useCalendarStore();
  const [expanded, setExpanded] = useState(sidebar); // sidebar is always expanded
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newPriority, setNewPriority] = useState<Priority>('Medium');
  const [newCategory, setNewCategory] = useState<TaskCategory>('Academics');
  const [newDueDate, setNewDueDate] = useState('');
  const [newEstimate, setNewEstimate] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [filterCategory, setFilterCategory] = useState<TaskCategory | 'All'>('All');
  const [addedNotification, setAddedNotification] = useState<string | null>(null);
  const [removedNotification, setRemovedNotification] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPriority, setEditPriority] = useState<Priority>('Medium');
  const [editCategory, setEditCategory] = useState<TaskCategory>('Academics');
  const [editDueDate, setEditDueDate] = useState('');
  const [editEstimate, setEditEstimate] = useState('');

  const startEditing = (task: Task) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditPriority(task.priority);
    setEditCategory(task.category || 'Academics');
    setEditDueDate(task.dueDate || '');
    setEditEstimate(task.estimatedMinutes ? String(task.estimatedMinutes) : '');
  };

  const saveEdit = () => {
    if (!editingTaskId || !editTitle.trim()) return;
    updateTask(editingTaskId, {
      title: editTitle.trim(),
      priority: editPriority,
      category: editCategory,
      dueDate: editDueDate || undefined,
      estimatedMinutes: editEstimate ? parseInt(editEstimate) : undefined,
    });
    setEditingTaskId(null);
  };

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

  // Apply category filter
  const filteredRemaining = filterCategory === 'All' ? remaining : remaining.filter((t) => t.category === filterCategory);
  const filteredDone = filterCategory === 'All' ? done : done.filter((t) => t.category === filterCategory);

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
    const est = newEstimate ? parseInt(newEstimate) : undefined;
    const newTask: Task = {
      id: taskId,
      title: newTaskTitle.trim(),
      priority: newPriority,
      category: newCategory,
      dueDate: newDueDate || undefined,
      estimatedMinutes: est,
      completed: false,
      scheduled: false,
    };
    addTask(newTask);

    // Auto-schedule if time estimate is provided
    if (est) {
      const slot = findNextFreeSlot(events, est);
      if (slot) {
        doScheduleTask({ ...newTask }, slot);
        setAddedNotification(`Added to calendar: ${newTask.title} at ${formatSlotTime(slot)}`);
        setTimeout(() => setAddedNotification(null), 3000);
      }
    }

    setNewTaskTitle('');
    setNewDueDate('');
    setNewEstimate('');
    setShowAddForm(false);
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
    if (sidebar) return;
    if (info.offset.y < -40) setExpanded(true);
    if (info.offset.y > 40) setExpanded(false);
  };

  const isExpanded = sidebar || expanded;
  const visibleTasks = isExpanded ? [...filteredRemaining, ...filteredDone] : filteredRemaining.slice(0, PREVIEW_TASK_COUNT);
  const hiddenCount = filteredRemaining.length + filteredDone.length - visibleTasks.length;

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const editFormInline = (task: Task) => (
    <div className="space-y-2 p-3 rounded-xl my-1" style={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--primary) / 0.3)' }}>
      <input
        value={editTitle}
        onChange={(e) => setEditTitle(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
        className="w-full text-sm px-3 py-2 rounded-lg bg-card text-foreground border border-border placeholder:text-muted-foreground outline-none focus:border-primary"
        autoFocus
      />
      <div className="flex items-center gap-1">
        <Flag className="w-3 h-3 text-muted-foreground" />
        {PRIORITIES.map((p) => (
          <button
            key={p}
            onClick={() => setEditPriority(p)}
            className={`text-[10px] font-semibold px-2 py-1 rounded-md transition-colors ${editPriority === p ? '' : 'text-muted-foreground hover:text-foreground'}`}
            style={editPriority === p ? { backgroundColor: `${priorityColor[p]}20`, color: priorityColor[p] } : undefined}
          >
            {p}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1 flex-wrap">
        <Tag className="w-3 h-3 text-muted-foreground shrink-0" />
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setEditCategory(c)}
            className={`text-[10px] font-medium px-2 py-1 rounded-md transition-colors ${editCategory === c ? '' : 'text-muted-foreground hover:text-foreground'}`}
            style={editCategory === c ? { backgroundColor: `${categoryColors[c]}20`, color: categoryColors[c] } : undefined}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={editDueDate}
          onChange={(e) => setEditDueDate(e.target.value)}
          className="flex-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-card text-foreground border border-border outline-none focus:border-primary"
        />
        <input
          value={editEstimate}
          onChange={(e) => setEditEstimate(e.target.value.replace(/\D/g, ''))}
          placeholder="Est. min"
          className="w-20 text-[11px] px-2.5 py-1.5 rounded-lg bg-card text-foreground border border-border placeholder:text-muted-foreground outline-none focus:border-primary"
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={saveEdit}
          disabled={!editTitle.trim()}
          className="flex-1 px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
          style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
        >
          Save
        </button>
        <button
          onClick={() => setEditingTaskId(null)}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground"
          style={{ border: '1px solid hsl(var(--border))' }}
        >
          Cancel
        </button>
      </div>
    </div>
  );

  const renderTask = (task: Task) => {
    if (editingTaskId === task.id) {
      return <div key={task.id}>{editFormInline(task)}</div>;
    }
    return (
      <div
        key={task.id}
        className="flex items-center gap-2.5 py-2.5 px-2 group rounded-lg hover:bg-muted/30 transition-colors"
        onClick={() => handleTaskTap(task)}
      >
        <button onClick={(e) => { e.stopPropagation(); toggleTask(task.id); }} className="shrink-0">
          {task.completed ? (
            <CheckCircle2 className="w-[18px] h-[18px]" style={{ color: 'hsl(var(--cal-green))' }} />
          ) : (
            <Circle className="w-[18px] h-[18px] text-muted-foreground/40 group-hover:text-primary transition-colors" />
          )}
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p
              className={`text-sm font-medium truncate ${
                task.completed ? 'text-muted-foreground' : 'text-foreground'
              }`}
              style={
                task.completed
                  ? { textDecoration: 'line-through', textDecorationColor: 'hsl(var(--cal-green))' }
                  : undefined
              }
            >
              {task.title}
            </p>
            {task.scheduled && !task.completed && (
              <Calendar className="w-3 h-3 shrink-0 text-primary" />
            )}
          </div>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            {task.category && (
              <span
                className="text-[9px] font-semibold px-1.5 py-0.5 rounded"
                style={{
                  backgroundColor: `${categoryColors[task.category]}15`,
                  color: categoryColors[task.category],
                }}
              >
                {task.category}
              </span>
            )}
            {task.dueDate && (
              <span className="text-[10px] text-muted-foreground">Due {formatDateDisplay(task.dueDate)}</span>
            )}
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{
                backgroundColor: priorityColor[task.priority],
                opacity: task.completed ? 0.5 : 1,
              }}
            />
            <span className="text-[10px] text-muted-foreground">{task.priority}</span>
            {task.estimatedMinutes && (
              <span className="text-[10px] text-muted-foreground">{task.estimatedMinutes}m</span>
            )}
            {task.scheduled && !task.completed && (
              <span className="text-[10px] font-medium" style={{ color: 'hsl(var(--cal-green))' }}>Scheduled ✓</span>
            )}
            {removedNotification === task.id && (
              <span className="text-[10px] text-muted-foreground">Removed from calendar</span>
            )}
          </div>
        </div>
        {/* Edit + Delete buttons */}
        <div className="shrink-0 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); startEditing(task); }}
            className="p-1 rounded hover:bg-primary/10"
            title="Edit task"
          >
            <Pencil className="w-3.5 h-3.5 text-muted-foreground hover:text-primary transition-colors" />
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); removeTask(task.id); }}
            className="p-1 rounded hover:bg-destructive/10"
            title="Delete task"
          >
            <Trash2 className="w-3.5 h-3.5 text-muted-foreground hover:text-destructive transition-colors" />
          </button>
        </div>
      </div>
    );
  };

  const addFormContent = (
    <div className="space-y-2.5 p-3 rounded-xl" style={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))' }}>
      <input
        value={newTaskTitle}
        onChange={(e) => setNewTaskTitle(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        placeholder="What needs to be done?"
        className="w-full text-sm px-3 py-2 rounded-lg bg-card text-foreground border border-border placeholder:text-muted-foreground outline-none focus:border-primary"
        autoFocus
      />
      <div className="flex items-center gap-2 flex-wrap">
        {/* Priority */}
        <div className="flex items-center gap-1">
          <Flag className="w-3 h-3 text-muted-foreground" />
          {PRIORITIES.map((p) => (
            <button
              key={p}
              onClick={() => setNewPriority(p)}
              className={`text-[10px] font-semibold px-2 py-1 rounded-md transition-colors ${
                newPriority === p ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
              style={newPriority === p ? { backgroundColor: `${priorityColor[p]}20`, color: priorityColor[p] } : undefined}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {/* Category */}
        <div className="flex items-center gap-1 flex-wrap">
          <Tag className="w-3 h-3 text-muted-foreground shrink-0" />
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setNewCategory(c)}
              className={`text-[10px] font-medium px-2 py-1 rounded-md transition-colors ${
                newCategory === c ? '' : 'text-muted-foreground hover:text-foreground'
              }`}
              style={newCategory === c ? { backgroundColor: `${categoryColors[c]}20`, color: categoryColors[c] } : undefined}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="date"
          value={newDueDate}
          onChange={(e) => setNewDueDate(e.target.value)}
          className="flex-1 text-[11px] px-2.5 py-1.5 rounded-lg bg-card text-foreground border border-border outline-none focus:border-primary"
        />
        <input
          value={newEstimate}
          onChange={(e) => setNewEstimate(e.target.value.replace(/\D/g, ''))}
          placeholder="Est. min"
          className="w-20 text-[11px] px-2.5 py-1.5 rounded-lg bg-card text-foreground border border-border placeholder:text-muted-foreground outline-none focus:border-primary"
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={handleAdd}
          disabled={!newTaskTitle.trim()}
          className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold disabled:opacity-40 transition-colors"
          style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
        >
          {newEstimate ? 'Add & Schedule' : 'Add Task'}
        </button>
        <button
          onClick={() => setShowAddForm(false)}
          className="px-3 py-2 rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          style={{ border: '1px solid hsl(var(--border))' }}
        >
          Cancel
        </button>
      </div>
    </div>
  );

  // ─── SIDEBAR MODE ──────────────────────────────────
  if (sidebar) {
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
          <div className="flex items-center justify-between mb-3 mr-6">
            <h2 className="text-sm font-bold text-foreground tracking-tight">To-Do List</h2>
            <span className="text-[11px] font-medium text-muted-foreground">
              {remaining.length} remaining
            </span>
          </div>

          {/* Category filter — only show when tasks exist and only categories with tasks */}
          {tasks.length > 0 && (() => {
            const usedCategories = CATEGORIES.filter((c) =>
              tasks.some((t) => t.category === c)
            );
            if (usedCategories.length <= 1) return null;
            return (
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  onClick={() => setFilterCategory('All')}
                  className={`text-[10px] font-medium px-2 py-1 rounded-md transition-colors ${
                    filterCategory === 'All' ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  All
                </button>
                {usedCategories.map((c) => {
                  const count = remaining.filter((t) => t.category === c).length;
                  return (
                    <button
                      key={c}
                      onClick={() => setFilterCategory(c)}
                      className={`text-[10px] font-medium px-2 py-1 rounded-md transition-colors ${
                        filterCategory === c ? '' : 'text-muted-foreground hover:text-foreground'
                      }`}
                      style={filterCategory === c ? { backgroundColor: `${categoryColors[c]}20`, color: categoryColors[c] } : undefined}
                    >
                      {c} ({count})
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>

        {/* Schedule All banner */}
        {schedulableTasks.length >= 2 && (
          <div
            className="flex items-center justify-between px-4 py-2.5 border-b border-border/40"
            style={{ backgroundColor: 'hsl(var(--primary) / 0.05)' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Zap className="w-3.5 h-3.5 shrink-0 text-primary" />
              <span className="text-[11px] font-medium text-foreground truncate">
                Schedule {schedulableTasks.length} tasks
              </span>
            </div>
            <button
              onClick={handleScheduleAll}
              className="shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold"
              style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
            >
              Schedule All
            </button>
          </div>
        )}

        {/* Add button / form */}
        <div className="px-4 pt-3 pb-1">
          {showAddForm ? addFormContent : (
            <button
              onClick={() => setShowAddForm(true)}
              className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors"
              style={{ border: '1px dashed hsl(var(--border))' }}
            >
              <Plus className="w-4 h-4" />
              Add a task
            </button>
          )}
        </div>

        {/* Task list */}
        <div className="flex-1 overflow-y-auto px-2 pb-4">
          {/* Study progress */}
          {studyTasks.filter((st) => st.progress < 100).map((st) => (
            <div
              key={st.id}
              className="flex items-center gap-2.5 py-2.5 px-2 rounded-xl mx-2 mt-2"
              style={{ backgroundColor: 'hsl(var(--background))' }}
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

          {/* Empty state */}
          {tasks.length === 0 && (
            <div className="text-center py-12 px-4">
              <div className="text-3xl mb-3">📝</div>
              <p className="text-sm font-medium text-foreground mb-1">No tasks yet</p>
              <p className="text-xs text-muted-foreground">Add a task above to get started. SmartCal will find the best time to schedule it.</p>
            </div>
          )}

          {/* Tasks */}
          {visibleTasks.map(renderTask)}

          {/* Clear completed */}
          {filteredDone.length > 0 && (
            <button
              onClick={clearCompleted}
              className="text-[11px] font-medium py-2 px-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              Clear {filteredDone.length} completed
            </button>
          )}
        </div>
      </div>
    );
  }

  // ─── DRAWER MODE (mobile) ──────────────────────────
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
              showAddForm ? (
                <div className="mb-3">{addFormContent}</div>
              ) : (
                <button
                  onClick={() => setShowAddForm(true)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-xl mb-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
                  style={{ border: '1px dashed hsl(var(--border))' }}
                >
                  <Plus className="w-4 h-4" />
                  Add a task
                </button>
              )
            )}

            {/* Empty state */}
            {tasks.length === 0 && expanded && (
              <div className="text-center py-8">
                <div className="text-2xl mb-2">📝</div>
                <p className="text-xs text-muted-foreground">Add your first task to get started</p>
              </div>
            )}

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
