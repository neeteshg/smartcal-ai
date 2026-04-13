import { create } from 'zustand';

export type AcademicYear = 'Freshman' | 'Sophomore' | 'Junior' | 'Senior' | 'Graduate';
export type PeakHours = 'Morning' | 'Afternoon' | 'Evening' | 'Night';
export type SessionLength = '30min' | '1hr' | '2hr' | '3hr';
export type BreakFrequency = '30min' | '1hr' | '2hr';
export type WalkingSpeed = 'Slow' | 'Normal' | 'Fast';
export type AppTheme = 'Light' | 'Dark' | 'Auto';

export interface SavedLocation {
  id: string;
  name: string;
  icon: string;
  isHome: boolean;
  isFavorite: boolean;
}

export interface ScheduleTemplate {
  id: string;
  name: string;
  createdAt: Date;
  eventCount: number;
}

export interface UserProfile {
  name: string;
  email: string;
  avatarEmoji: string;
  university: string;
  academicYear: AcademicYear;
  major: string;
}

export interface UserPreferences {
  peakStudyHours: PeakHours;
  sessionLength: SessionLength;
  breakFrequency: BreakFrequency;
  walkingSpeed: WalkingSpeed;
  defaultCalendar: string;
  appTheme: AppTheme;
  homeAddress?: string;
}

interface ProfileState {
  profile: UserProfile;
  preferences: UserPreferences;
  locations: SavedLocation[];
  templates: ScheduleTemplate[];
  updateProfile: (p: Partial<UserProfile>) => void;
  updatePreferences: (p: Partial<UserPreferences>) => void;
  addLocation: (loc: Omit<SavedLocation, 'id'>) => void;
  removeLocation: (id: string) => void;
  updateLocation: (id: string, patch: Partial<SavedLocation>) => void;
  toggleFavorite: (id: string) => void;
  setHome: (id: string) => void;
  saveTemplate: (name: string, eventCount: number) => void;
  removeTemplate: (id: string) => void;
  resetPreferences: () => void;
  clearAllData: () => void;
}

let _locId = 0;
const genLocId = () => `loc-${++_locId}-${Date.now()}`;
let _tplId = 0;
const genTplId = () => `tpl-${++_tplId}-${Date.now()}`;

const defaultPreferences: UserPreferences = {
  peakStudyHours: 'Morning',
  sessionLength: '1hr',
  breakFrequency: '1hr',
  walkingSpeed: 'Normal',
  defaultCalendar: 'Personal',
  appTheme: 'Auto',
};

const defaultLocations: SavedLocation[] = [
  { id: 'loc-1', name: 'Science Building', icon: '🔬', isHome: false, isFavorite: true },
  { id: 'loc-2', name: 'Main Library', icon: '📚', isHome: false, isFavorite: true },
  { id: 'loc-3', name: 'Student Union', icon: '🏛️', isHome: false, isFavorite: false },
  { id: 'loc-4', name: 'Dorm Room 214', icon: '🏠', isHome: true, isFavorite: false },
  { id: 'loc-5', name: 'Athletic Center', icon: '🏃', isHome: false, isFavorite: false },
];

const defaultTemplates: ScheduleTemplate[] = [
  { id: 'tpl-1', name: 'Spring 2025 MWF', createdAt: new Date(2025, 0, 15), eventCount: 12 },
  { id: 'tpl-2', name: 'Finals Week', createdAt: new Date(2025, 4, 1), eventCount: 8 },
];

export const useProfileStore = create<ProfileState>((set) => ({
  profile: {
    name: 'Alex Johnson',
    email: 'alex.johnson@marshall.usc.edu',
    avatarEmoji: '🎓',
    university: 'USC Marshall School of Business',
    academicYear: 'Graduate',
    major: 'MBA – Strategy & Finance',
  },
  preferences: { ...defaultPreferences },
  locations: defaultLocations,
  templates: defaultTemplates,

  updateProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
  updatePreferences: (p) => set((s) => ({ preferences: { ...s.preferences, ...p } })),

  addLocation: (loc) =>
    set((s) => ({
      locations: [...s.locations, { ...loc, id: genLocId() }],
    })),
  removeLocation: (id) =>
    set((s) => ({ locations: s.locations.filter((l) => l.id !== id) })),
  updateLocation: (id, patch) =>
    set((s) => ({
      locations: s.locations.map((l) => (l.id === id ? { ...l, ...patch } : l)),
    })),
  toggleFavorite: (id) =>
    set((s) => ({
      locations: s.locations.map((l) =>
        l.id === id ? { ...l, isFavorite: !l.isFavorite } : l
      ),
    })),
  setHome: (id) =>
    set((s) => ({
      locations: s.locations.map((l) => ({
        ...l,
        isHome: l.id === id,
      })),
    })),

  saveTemplate: (name, eventCount) =>
    set((s) => ({
      templates: [
        ...s.templates,
        { id: genTplId(), name, createdAt: new Date(), eventCount },
      ],
    })),
  removeTemplate: (id) =>
    set((s) => ({ templates: s.templates.filter((t) => t.id !== id) })),

  resetPreferences: () => set({ preferences: { ...defaultPreferences } }),
  clearAllData: () =>
    set({
      preferences: { ...defaultPreferences },
      locations: defaultLocations,
      templates: defaultTemplates,
    }),
}));
