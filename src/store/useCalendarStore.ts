import { create } from 'zustand';
import { CalEvent, defaultEvents, EventType } from '@/lib/data';
import { supabase } from '@/integrations/supabase/client';
import { fetchCalendarEvents, GoogleCalendarEvent, writeEventToGoogle, calEventToGoogleEvent } from '@/lib/googleCalendar';

export type ViewMode = 'auto' | 'mobile' | 'desktop';

function mapGoogleEventType(summary: string): EventType {
  const s = summary.toLowerCase();
  if (s.includes('lunch') || s.includes('dinner') || s.includes('breakfast') || s.includes('meal')) return 'meal';
  if (s.includes('walk') || s.includes('commute') || s.includes('travel') || s.includes('drive')) return 'travel';
  if (s.includes('study') || s.includes('review') || s.includes('homework')) return 'study';
  if (s.includes('break') || s.includes('rest')) return 'break';
  return 'class';
}

function mapGoogleToCalEvent(ge: GoogleCalendarEvent): CalEvent | null {
  // Skip all-day events (no dateTime, only date)
  if (!ge.start.dateTime || !ge.end.dateTime) return null;

  const start = new Date(ge.start.dateTime);
  const end = new Date(ge.end.dateTime);

  const dayOfWeek = (start.getDay() + 6) % 7;

  return {
    id: `google-${ge.id}`,
    title: ge.summary ?? '(No title)',
    startHour: start.getHours(),
    startMin: start.getMinutes(),
    endHour: end.getHours(),
    endMin: end.getMinutes(),
    type: mapGoogleEventType(ge.summary ?? ''),
    location: ge.location,
    calendar: 'Google',
    dayOfWeek,
    startISO: ge.start.dateTime,
    endISO: ge.end.dateTime,
    googleEventId: ge.id,
  };
}

interface CalendarState {
  events: CalEvent[];
  addEvent: (event: CalEvent) => void;
  removeEvent: (id: string) => void;
  acceptAiEvent: (id: string) => void;
  dismissAiEvent: (id: string) => void;
  onboarded: boolean;
  aiRevealed: boolean;
  setOnboarded: (v: boolean) => void;
  setAiRevealed: (v: boolean) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  dateOffset: number;
  setDateOffset: (offset: number | ((prev: number) => number)) => void;
  showNewEvent: boolean;
  setShowNewEvent: (v: boolean) => void;
  loadGoogleEvents: () => Promise<void>;
  acceptSuggestion: (eventId: string) => Promise<void>;
  icsImported: boolean;
  setIcsImported: (v: boolean) => void;
}

// Persist onboarding state across reloads
const wasOnboarded = typeof window !== 'undefined' && localStorage.getItem('smartcal-onboarded') === 'true';

export const useCalendarStore = create<CalendarState>((set) => ({
  events: defaultEvents,
  addEvent: (event) => set((s) => ({ events: [...s.events, event] })),
  removeEvent: (id) => set((s) => ({ events: s.events.filter((e) => e.id !== id) })),
  acceptAiEvent: (id) => set((s) => ({
    events: s.events.map((e) => e.id === id ? { ...e, aiGenerated: false, aiAccepted: true } : e),
  })),
  dismissAiEvent: (id) => set((s) => ({
    events: s.events.filter((e) => e.id !== id),
  })),
  onboarded: wasOnboarded,
  aiRevealed: wasOnboarded,
  setOnboarded: (v) => {
    if (v) localStorage.setItem('smartcal-onboarded', 'true');
    set({ onboarded: v });
  },
  setAiRevealed: (v) => set({ aiRevealed: v }),
  activeTab: 'day',
  setActiveTab: (tab) => set({ activeTab: tab }),
  viewMode: 'auto',
  setViewMode: (mode) => set({ viewMode: mode }),
  dateOffset: 0,
  setDateOffset: (offset) => set((s) => ({
    dateOffset: typeof offset === 'function' ? offset(s.dateOffset) : offset,
  })),
  showNewEvent: false,
  setShowNewEvent: (v) => set({ showNewEvent: v }),
  icsImported: false,
  setIcsImported: (v) => set({ icsImported: v }),
  loadGoogleEvents: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      let token = session?.provider_token ?? null;

      if (token) {
        localStorage.setItem('smartcal-google-token', token);
        localStorage.setItem('smartcal-google-token-saved-at', Date.now().toString());
      } else {
        token = localStorage.getItem('smartcal-google-token');
        if (token) {
          const savedAt = Number(localStorage.getItem('smartcal-google-token-saved-at') ?? '0');
          if (Date.now() - savedAt > 55 * 60 * 1000) {
            console.warn('Cached Google token is older than 55 minutes – attempting session refresh');
            const { data: refreshData } = await supabase.auth.refreshSession();
            if (refreshData.session?.provider_token) {
              token = refreshData.session.provider_token;
              localStorage.setItem('smartcal-google-token', token);
              localStorage.setItem('smartcal-google-token-saved-at', Date.now().toString());
            }
          }
        }
      }

      if (!token) {
        console.warn('No Google provider_token available – using default events');
        const currentEvents = useCalendarStore.getState().events;
        if (currentEvents.length === 0) {
          set({ events: defaultEvents });
        }
        return;
      }

      const googleEvents = await fetchCalendarEvents(token);
      const mapped = googleEvents
        .map(mapGoogleToCalEvent)
        .filter((e): e is CalEvent => e !== null);
      console.log('Mapped Google Calendar events:', mapped);
      // Merge Google events with any locally-added events (NL input, study planner, etc.)
      const currentEvents = useCalendarStore.getState().events;
      const localOnlyEvents = currentEvents.filter(e => !e.id.startsWith('google-'));
      const mergedEvents = [...mapped, ...localOnlyEvents];
      set({ events: mergedEvents.length > 0 ? mergedEvents : defaultEvents });
    } catch (err) {
      console.error('Failed to load Google Calendar events:', err);
      // On error, ensure we at least show default events
      const currentEvents = useCalendarStore.getState().events;
      if (currentEvents.length === 0) {
        set({ events: defaultEvents });
      }
    }
  },
  acceptSuggestion: async (eventId: string) => {
    const state = useCalendarStore.getState();
    const event = state.events.find((e) => e.id === eventId);
    if (!event) return;

    let token = (await supabase.auth.getSession()).data.session?.provider_token ?? null;
    if (!token) token = localStorage.getItem('smartcal-google-token');
    if (!token) {
      console.warn('No Google token – cannot push suggestion to Google Calendar');
      // Still accept locally
      state.acceptAiEvent(eventId);
      return;
    }

    try {
      const payload = calEventToGoogleEvent(event);
      await writeEventToGoogle(token, payload);
      await state.loadGoogleEvents();
    } catch (err) {
      console.error('Failed to write suggestion to Google Calendar:', err);
      state.acceptAiEvent(eventId);
    }
  },
}));
