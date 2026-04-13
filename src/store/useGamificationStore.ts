import { create } from 'zustand';

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: Date;
}

interface GamificationState {
  streak: number;
  bestStreak: number;
  streakFreezeAvailable: boolean;
  lastActiveDate: string; // ISO date string
  badges: Badge[];
  celebratingMilestone: number | null;
  incrementStreak: () => void;
  useStreakFreeze: () => void;
  setCelebrating: (milestone: number | null) => void;
  unlockBadge: (id: string) => void;
}

const defaultBadges: Badge[] = [
  { id: 'first-week', name: 'First Week', description: 'Used SmartCal for 7 consecutive days', icon: '🗓️', unlocked: true, unlockedAt: new Date(2026, 1, 14) },
  { id: 'study-master', name: 'Study Master', description: 'Completed 20+ study blocks', icon: '📚', unlocked: true, unlockedAt: new Date(2026, 1, 16) },
  { id: 'balance-pro', name: 'Balance Pro', description: 'Maintained a health score of 8+ for a week', icon: '⚖️', unlocked: false },
  { id: 'ai-believer', name: 'AI Believer', description: 'Accepted 50 AI suggestions', icon: '🤖', unlocked: false },
  { id: 'early-bird', name: 'Early Bird', description: 'Started studying before 8 AM five times', icon: '🌅', unlocked: true, unlockedAt: new Date(2026, 1, 12) },
  { id: 'streak-warrior', name: 'Streak Warrior', description: 'Reached a 14-day streak', icon: '🔥', unlocked: false },
];

const MILESTONES = [3, 7, 14, 30, 60, 100];

export const useGamificationStore = create<GamificationState>((set, get) => ({
  streak: 7,
  bestStreak: 12,
  streakFreezeAvailable: true,
  lastActiveDate: new Date().toISOString().split('T')[0],
  badges: defaultBadges,
  celebratingMilestone: null,

  incrementStreak: () =>
    set((s) => {
      const newStreak = s.streak + 1;
      const isMilestone = MILESTONES.includes(newStreak);
      return {
        streak: newStreak,
        bestStreak: Math.max(s.bestStreak, newStreak),
        lastActiveDate: new Date().toISOString().split('T')[0],
        celebratingMilestone: isMilestone ? newStreak : null,
      };
    }),

  useStreakFreeze: () => set({ streakFreezeAvailable: false }),

  setCelebrating: (milestone) => set({ celebratingMilestone: milestone }),

  unlockBadge: (id) =>
    set((s) => ({
      badges: s.badges.map((b) =>
        b.id === id ? { ...b, unlocked: true, unlockedAt: new Date() } : b
      ),
    })),
}));

export { MILESTONES };
