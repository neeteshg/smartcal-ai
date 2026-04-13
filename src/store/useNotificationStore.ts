import { create } from 'zustand';

export type NotificationCategory = 'departure' | 'study' | 'meal' | 'conflict';

export interface AppNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  emoji: string;
  read: boolean;
  timestamp: Date;
  /** Tab to navigate to when tapped */
  targetTab?: string;
}

export interface NotificationSettings {
  departure: boolean;
  study: boolean;
  meal: boolean;
  conflict: boolean;
  minutesBefore: number;
  quietStart: number; // hour 0-23
  quietEnd: number;   // hour 0-23
}

interface NotificationState {
  notifications: AppNotification[];
  settings: NotificationSettings;
  addNotification: (n: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearAll: () => void;
  removeNotification: (id: string) => void;
  updateSettings: (s: Partial<NotificationSettings>) => void;
  unreadCount: () => number;
}

let _id = 0;
const genId = () => `notif-${++_id}-${Date.now()}`;

const seedNotifications: AppNotification[] = [
  {
    id: 'seed-1',
    category: 'departure',
    emoji: '⏰',
    title: 'Time to leave for Physics Lecture',
    body: 'Leave now to arrive by 8:00 AM (15 min walk)',
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 12),
    targetTab: 'day',
  },
  {
    id: 'seed-2',
    category: 'study',
    emoji: '📚',
    title: 'Study block starting in 15 minutes',
    body: 'Chemistry Lab Report (2 hours scheduled)',
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 30),
    targetTab: 'insights',
  },
  {
    id: 'seed-3',
    category: 'conflict',
    emoji: '⚠️',
    title: 'Schedule conflict tomorrow',
    body: 'Two events overlap at 2:00 PM. Tap to resolve.',
    read: false,
    timestamp: new Date(Date.now() - 1000 * 60 * 60),
    targetTab: 'day',
  },
  {
    id: 'seed-4',
    category: 'meal',
    emoji: '🍴',
    title: 'Time for lunch!',
    body: 'Suggested: Student Union (5 min walk)',
    read: true,
    timestamp: new Date(Date.now() - 1000 * 60 * 120),
    targetTab: 'insights',
  },
];

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: seedNotifications,
  settings: {
    departure: true,
    study: true,
    meal: true,
    conflict: true,
    minutesBefore: 15,
    quietStart: 23,
    quietEnd: 7,
  },
  addNotification: (n) =>
    set((s) => ({
      notifications: [
        { ...n, id: genId(), timestamp: new Date(), read: false },
        ...s.notifications,
      ],
    })),
  markRead: (id) =>
    set((s) => ({
      notifications: s.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    })),
  markAllRead: () =>
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    })),
  clearAll: () => set({ notifications: [] }),
  removeNotification: (id) =>
    set((s) => ({
      notifications: s.notifications.filter((n) => n.id !== id),
    })),
  updateSettings: (patch) =>
    set((s) => ({ settings: { ...s.settings, ...patch } })),
  unreadCount: () => get().notifications.filter((n) => !n.read).length,
}));
