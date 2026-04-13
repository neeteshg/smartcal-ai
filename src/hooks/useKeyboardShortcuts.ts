import { useEffect } from 'react';
import { useCalendarStore } from '@/store/useCalendarStore';

export function useKeyboardShortcuts() {
  const { setShowNewEvent, setDateOffset, setActiveTab, viewMode } = useCalendarStore();

  useEffect(() => {
    if (viewMode !== 'desktop') return;

    const handler = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      switch (e.key.toLowerCase()) {
        case 'n':
          e.preventDefault();
          setShowNewEvent(true);
          break;
        case 't':
          e.preventDefault();
          setDateOffset(0);
          break;
        case 'arrowleft':
          e.preventDefault();
          setDateOffset((d: number) => d - 1);
          break;
        case 'arrowright':
          e.preventDefault();
          setDateOffset((d: number) => d + 1);
          break;
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [viewMode, setShowNewEvent, setDateOffset, setActiveTab]);
}
