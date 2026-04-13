import React, { useState } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';
import { CalEvent, formatTime } from '@/lib/data';
import { findAllConflicts } from '@/lib/conflicts';
import EventDetailModal from './EventDetailModal';
import ViewToggle from './ViewToggle';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const pillBg: Record<string, string> = {
  class: 'bg-[rgba(0,212,255,0.20)]',
  travel: '',
  meal: '',
  study: '',
  break: '',
};

const pillText: Record<string, string> = {
  class: 'text-[hsl(var(--primary))]',
  travel: 'text-[#BF5FFF]',
  meal: 'text-[hsl(var(--accent))]',
  study: 'text-[#FF8A00]',
  break: 'text-[#FFE03D]',
};

const pillBorder: Record<string, string> = {
  class: '4px solid hsl(var(--primary))',
  travel: '3px solid rgba(191,95,255,0.7)',
  meal: '3px solid rgba(0,255,148,0.7)',
  study: '3px solid rgba(255,138,0,0.7)',
  break: '3px solid rgba(255,224,61,0.7)',
};

const pillBorderAi: Record<string, string> = {
  class: '3px dashed rgba(0,212,255,0.5)',
  travel: '3px dashed rgba(191,95,255,0.5)',
  meal: '3px dashed rgba(0,255,148,0.5)',
  study: '3px dashed rgba(255,138,0,0.5)',
  break: '3px dashed rgba(255,224,61,0.5)',
};

const WeekView: React.FC = () => {
  const { events, setActiveTab } = useCalendarStore();
  const [selectedEvent, setSelectedEvent] = useState<CalEvent | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const [popupEvent, setPopupEvent] = useState<CalEvent | null>(null);

  const todayDow = (new Date().getDay() + 6) % 7;

  const now = new Date();
  const mondayOffset = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - mondayOffset + weekOffset * 7);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const weekLabel = `${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  const weekDates = DAYS.map((_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.getDate();
  });

  // Filter store events to only those that fall within the displayed week
  const allWeekEvents: CalEvent[] = events.filter((e) => {
    if (e.startISO) {
      const eventDate = new Date(e.startISO);
      return eventDate >= monday && eventDate <= sunday;
    }
    // Demo/local events with dayOfWeek — show on current week only
    return weekOffset === 0;
  }).map((e) => {
    // Assign correct dayOfWeek from startISO if available
    if (e.startISO) {
      const eventDate = new Date(e.startISO);
      return { ...e, dayOfWeek: (eventDate.getDay() + 6) % 7 };
    }
    return { ...e, dayOfWeek: e.dayOfWeek ?? todayDow };
  });

  const conflicts = findAllConflicts(allWeekEvents);
  const conflictingIds = new Set(conflicts.flatMap((c) => [c.existingEvent.id, c.newEvent.id]));

  const handleSwipe = (_: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 60) {
      setWeekOffset((w) => w + (info.offset.x < 0 ? 1 : -1));
    }
  };

  const handleDayTap = (_dayIndex: number) => {
    setActiveTab('day');
  };

  const isCurrentWeek = weekOffset === 0;

  // Group events by day
  const eventsByDay: Record<number, CalEvent[]> = {};
  for (let i = 0; i < 7; i++) eventsByDay[i] = [];
  allWeekEvents.forEach((e) => {
    const dow = e.dayOfWeek ?? 0;
    if (dow >= 0 && dow < 7) eventsByDay[dow].push(e);
  });
  Object.values(eventsByDay).forEach((arr) =>
    arr.sort((a, b) => a.startHour * 60 + a.startMin - (b.startHour * 60 + b.startMin))
  );

  return (
    <div className="h-[100dvh] max-w-md lg:max-w-none mx-auto bg-background flex flex-col">
      {/* Header */}
      <header className="px-4 pt-safe-top pb-3 bg-card/90 backdrop-blur-xl sticky top-0 z-30 border-b border-border/40">
        <div className="pt-12 flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold tracking-tight text-foreground">Week</h1>
          <ViewToggle />
        </div>

        {/* Week navigation */}
        <div className="flex items-center justify-between">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => setWeekOffset((w) => w - 1)}
            className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground active:text-primary"
          >
            <ChevronLeft className="w-4 h-4" />
          </motion.button>
          <motion.span
            key={weekOffset}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm text-muted-foreground font-medium"
          >
            {weekLabel}
          </motion.span>
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => setWeekOffset((w) => w + 1)}
            className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground active:text-primary"
          >
            <ChevronRight className="w-4 h-4" />
          </motion.button>
        </div>
      </header>

      {/* Week grid */}
      <motion.div
        className="flex-1 overflow-y-auto pb-28 overscroll-contain"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        onDragEnd={handleSwipe}
        style={{ willChange: 'transform' }}
      >
        {/* Day column headers */}
        <div className="grid grid-cols-7 gap-px px-2 pt-3 pb-2 sticky top-0 bg-background/95 backdrop-blur-sm z-10">
          {DAYS.map((day, i) => {
            const isToday = isCurrentWeek && i === todayDow;
            const dayEventCount = eventsByDay[i]?.length ?? 0;
            return (
              <button
                key={day}
                onClick={() => handleDayTap(i)}
                className="flex flex-col items-center gap-0.5 py-1"
              >
                <span className={`text-[9px] font-semibold uppercase tracking-wider ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>
                  {day}
                </span>
                <span
                  className={`text-xs font-bold w-6 h-6 flex items-center justify-center rounded-full transition-colors ${
                    isToday ? 'bg-primary text-primary-foreground' : 'text-foreground'
                  }`}
                >
                  {weekDates[i]}
                </span>
                {dayEventCount > 0 && (
                  <span className="text-[7px] font-medium" style={{ color: isToday ? 'hsl(var(--primary))' : 'hsl(var(--muted-foreground) / 0.6)' }}>
                    {dayEventCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Subtle grid divider */}
        <div className="mx-2 h-px bg-border/30" />

        {/* Condensed event columns */}
        <div className="grid grid-cols-7 gap-px px-2 min-h-[60vh] pt-1">
          {DAYS.map((_, dayIdx) => {
            const isToday = isCurrentWeek && dayIdx === todayDow;
            const dayEvents = eventsByDay[dayIdx];

            // Group events by time period
            const morningEvents = dayEvents.filter((e) => e.startHour < 12);
            const afternoonEvents = dayEvents.filter((e) => e.startHour >= 12 && e.startHour < 17);
            const eveningEvents = dayEvents.filter((e) => e.startHour >= 17);

            const renderPill = (event: CalEvent) => {
              const hasConflict = conflictingIds.has(event.id);
              const isAiSuggested = event.aiGenerated && !event.aiAccepted;
              const isTier1 = event.type === 'class' && !isAiSuggested;
              const timeLabel = `${event.startHour > 12 ? event.startHour - 12 : event.startHour}${event.startMin ? ':' + String(event.startMin).padStart(2, '0') : ''}${event.startHour >= 12 ? 'p' : 'a'}`;

              const pillBgMap: Record<string, string> = {
                class: 'rgba(0,212,255,0.10)',
                travel: 'rgba(191,95,255,0.10)',
                meal: 'rgba(0,255,148,0.10)',
                study: 'rgba(255,138,0,0.10)',
                break: 'rgba(255,224,61,0.10)',
              };

              return (
                <button
                  key={event.id}
                  onClick={() => setPopupEvent(event)}
                  className={`w-full rounded-md px-1 py-1.5 text-left overflow-hidden relative ${
                    hasConflict ? 'ring-1 ring-destructive/50' : ''
                  }`}
                  style={{
                    backgroundColor: isAiSuggested ? 'transparent' : (pillBgMap[event.type] || 'transparent'),
                    borderLeft: isAiSuggested ? pillBorderAi[event.type] : pillBorder[event.type],
                    border: isAiSuggested ? undefined : undefined,
                    borderRight: 'none',
                    borderTop: 'none',
                    borderBottom: 'none',
                  }}
                >
                  <div className={`text-[8px] font-semibold leading-tight ${pillText[event.type] || ''}`}
                    style={{ opacity: 0.7 }}
                  >
                    {timeLabel}
                  </div>
                  <div className={`text-[9px] ${isTier1 ? 'font-bold' : 'font-medium'} leading-tight truncate ${isAiSuggested ? '' : (pillText[event.type] || '')}`}
                    style={isAiSuggested ? { color: 'hsl(var(--muted-foreground))' } : undefined}
                  >
                    {event.title}
                  </div>
                  {isAiSuggested && (
                    <div className="flex items-center gap-0.5">
                      <span className="text-[6px]" style={{ color: 'hsl(var(--muted-foreground))' }}>AI</span>
                    </div>
                  )}
                </button>
              );
            };

            const renderSection = (label: string, sectionEvents: CalEvent[]) => {
              if (sectionEvents.length === 0) return null;
              return (
                <div key={label}>
                  <div className="text-[7px] uppercase tracking-wider font-semibold px-0.5 mt-1 mb-0.5"
                    style={{ color: 'hsl(var(--muted-foreground) / 0.5)' }}
                  >
                    {label}
                  </div>
                  <div className="space-y-0.5">
                    {sectionEvents.map(renderPill)}
                  </div>
                </div>
              );
            };

            return (
              <div
                key={dayIdx}
                className={`rounded-lg px-0.5 py-1 min-w-0 min-h-[120px] transition-colors ${
                  isToday ? 'border-l-[3px] border-primary bg-primary/[0.03]' : ''
                }`}
              >
                {dayEvents.length === 0 ? (
                  <div className="flex items-center justify-center h-full min-h-[80px]">
                    <span className="text-[8px] text-muted-foreground/40">—</span>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {renderSection('am', morningEvents)}
                    {renderSection('pm', afternoonEvents)}
                    {renderSection('eve', eveningEvents)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Quick popup for tapped event */}
      <AnimatePresence>
        {popupEvent && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPopupEvent(null)}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-[4px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 350 }}
              className="fixed bottom-28 left-4 right-4 z-50 max-w-sm mx-auto rounded-2xl shadow-xl border border-border p-4"
              style={{ backgroundColor: 'hsl(var(--card))' }}
            >
              <div className={`text-sm font-bold ${pillText[popupEvent.type]}`}>{popupEvent.title}</div>
              <div className="text-xs text-muted-foreground mt-1">
                {formatTime(popupEvent.startHour, popupEvent.startMin)} – {formatTime(popupEvent.endHour, popupEvent.endMin)}
              </div>
              {popupEvent.location && (
                <div className="text-xs text-muted-foreground mt-0.5">📍 {popupEvent.location}</div>
              )}
              {popupEvent.aiGenerated && (
                <div className="flex items-center gap-1 mt-1.5 text-[10px] text-primary">
                  AI scheduled
                </div>
              )}
              <button
                onClick={() => { setSelectedEvent(popupEvent); setPopupEvent(null); }}
                className="mt-3 w-full text-xs font-semibold text-primary bg-primary/10 py-2 rounded-xl hover:bg-primary/15 transition-colors"
              >
                View Details
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <EventDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
};

export default WeekView;
