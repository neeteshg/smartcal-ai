import { create } from 'zustand';

export type Priority = 'High' | 'Medium' | 'Low';

export interface Task {
  id: string;
  title: string;
  dueDate?: string;
  priority: Priority;
  completed: boolean;
  estimatedMinutes?: number;
  scheduled: boolean;
  scheduledEventId?: string;
}

interface TaskState {
  tasks: Task[];
  addTask: (task: Task) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  clearCompleted: () => void;
  scheduleTask: (id: string, eventId: string) => void;
  unscheduleTask: (id: string) => void;
}

const defaultTasks: Task[] = [
  { id: 't1', title: 'Netflix Case Write-Up (MOR 531)', dueDate: 'Wednesday', priority: 'High', completed: false, estimatedMinutes: 180, scheduled: false },
  { id: 't2', title: 'FBE 529 Financial Model – DCF Valuation', dueDate: 'Friday', priority: 'High', completed: false, estimatedMinutes: 240, scheduled: false },
  { id: 't3', title: 'Read HBR: "Blue Ocean Strategy" (MKT 525)', dueDate: 'Thursday', priority: 'Medium', completed: false, estimatedMinutes: 60, scheduled: false },
  { id: 't4', title: 'GSBA 510 Reflection Essay – Ethical Leadership', dueDate: 'Friday', priority: 'Medium', completed: false, estimatedMinutes: 90, scheduled: false },
  { id: 't5', title: 'Email recruiter – summer internship follow-up', priority: 'Low', completed: false, scheduled: false },
  { id: 't6', title: 'Book study room for group project', dueDate: 'Tomorrow', priority: 'High', completed: false, estimatedMinutes: 10, scheduled: false },
  { id: 't7', title: 'Update LinkedIn profile', priority: 'Low', completed: false, scheduled: false },
];

export const useTaskStore = create<TaskState>((set) => ({
  tasks: defaultTasks,
  addTask: (task) => set((s) => ({ tasks: [...s.tasks, task] })),
  toggleTask: (id) =>
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    })),
  removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
  clearCompleted: () => set((s) => ({ tasks: s.tasks.filter((t) => !t.completed) })),
  scheduleTask: (id, eventId) =>
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === id ? { ...t, scheduled: true, scheduledEventId: eventId } : t
      ),
    })),
  unscheduleTask: (id) =>
    set((s) => ({
      tasks: s.tasks.map((t) =>
        t.id === id ? { ...t, scheduled: false, scheduledEventId: undefined } : t
      ),
    })),
}));
