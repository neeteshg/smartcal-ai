import { create } from 'zustand';

export type Priority = 'High' | 'Medium' | 'Low';
export type TaskCategory = 'Academics' | 'Career' | 'Personal' | 'Health' | 'Social' | 'Other';

export interface Task {
  id: string;
  title: string;
  dueDate?: string;
  priority: Priority;
  category?: TaskCategory;
  completed: boolean;
  estimatedMinutes?: number;
  scheduled: boolean;
  scheduledEventId?: string;
}

interface TaskState {
  tasks: Task[];
  addTask: (task: Task) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  clearCompleted: () => void;
  scheduleTask: (id: string, eventId: string) => void;
  unscheduleTask: (id: string) => void;
}

export const useTaskStore = create<TaskState>((set) => ({
  tasks: [],
  addTask: (task) => set((s) => ({ tasks: [...s.tasks, task] })),
  updateTask: (id, updates) =>
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...updates } : t)),
    })),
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
