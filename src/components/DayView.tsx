import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { motion, AnimatePresence, PanInfo, useMotionValue, useTransform } from 'framer-motion';
import { Plus, ChevronLeft, ChevronRight, BookOpen, UtensilsCrossed, Bell, CalendarDays, Check, X, Lock, Mic, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useCalendarStore } from '@/store/useCalendarStore';
import { CalEvent, formatTime, eventDurationMinutes } from '@/lib/data';
import { findAllConflicts } from '@/lib/conflicts';
import { calculateHealthScore } from '@/lib/healthScore';
import EventDetailModal from './EventDetailModal';
import NewEventSheet from './NewEventSheet';
import AISuggestionsSheet from './AISuggestionsSheet';
import StudyPlannerSheet from './StudyPlannerSheet';
import MealPlannerSheet from './MealPlannerSheet';
import TimelineSkeleton from './TimelineSkeleton';
import NotificationCenter from './NotificationCenter';
import ConflictResolutionCard from './ConflictResolutionCard';
import { useNotificationStore } from '@/store/useNotificationStore';
import TaskPanel from './TaskPanel';

import CaliMascot from './CaliMascot';
import StreakBadge from './StreakBadge';
import MilestoneCelebration from './MilestoneCelebration';
import QuickStudyPopup from './QuickStudyPopup';
import NaturalLanguageInput from './NaturalLanguageInput';
import VoiceCommandButton from './VoiceCommandButton';

const HOUR_HEIGHT = 64;
const START_HOUR = 7;
const END_HOUR = 22;


const eventTypeClass: Record<string, string> = {
  class: 'cal-event-class',
  travel: 'cal-event-travel',
  meal: 'cal-event-meal',
  study: 'cal-event-study',
  break: 'cal-event-break',
};

const DayView: React.FC = () => {
  const { events, viewMode, dateOffset, setDateOffset, showNewEvent, setShowNewEvent, acceptAiEvent, dismissAiEvent, aiRevealed, loadGoogleEvents, icsImported, setIcsImported } = useCalendarStore();
  const [refreshing, setRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadGoogleEvents();
      toast.success('Calendar refreshed');
    } finally {
      setRefreshing(false);
    }
  }, [loadGoogleEvents]);
  const isMobile = useIsMobile();
  const isDesktop = viewMode === 'desktop' || (viewMode === 'auto' && !isMobile);
  const [selectedEvent, setSelectedEvent] = useState<CalEvent | null>(null);
  const [showStudyPlanner, setShowStudyPlanner] = useState(false);
  const [showMealPlanner, setShowMealPlanner] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const unreadCount = useNotificationStore((s) => s.unreadCount());
  const [fabOpen, setFabOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showConflictCard, setShowConflictCard] = useState(false);
  const [showHealthDropdown, setShowHealthDropdown] = useState(false);

  const healthScore = useMemo(() => calculateHealthScore(events), [events]);
  const scoreColor = healthScore.score >= 8 ? '#00FF94' : healthScore.score >= 5 ? '#FFE03D' : '#FF3B5C';
  const lowestDim = useMemo(() => {
    const dims = [
      { key: 'balance', val: healthScore.balance, nudge: 'Try mixing in different activity types' },
      { key: 'breaks', val: healthScore.breaks, nudge: 'Your day needs more breaks' },
      { key: 'focusTime', val: healthScore.focusTime, nudge: 'Try accepting a study block suggestion' },
      { key: 'recovery', val: healthScore.recovery, nudge: 'Schedule some personal time or a meal' },
    ];
    return dims.reduce((a, b) => (a.val <= b.val ? a : b));
  }, [healthScore]);

  const [quickStudyHour, setQuickStudyHour] = useState<number | null>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  const [showAiTooltip, setShowAiTooltip] = useState(false);
  const [tooltipDismissed, setTooltipDismissed] = useState(() => localStorage.getItem('smartcal-ai-tooltip-seen') === 'true');
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(null);

  const handleHighlightEvent = useCallback((eventId: string) => {
    setHighlightedEventId(eventId);
    setTimeout(() => setHighlightedEventId(null), 1500);
  }, []);

  // Filter out AI events if not yet revealed
  // Filter events to only show those matching the currently selected day
  const selectedDate = new Date();
  selectedDate.setDate(selectedDate.getDate() + dateOffset);
  const selectedDayOfWeek = (selectedDate.getDay() + 6) % 7; // Monday=0
  // Use local date parts to avoid UTC timezone shift from toISOString()
  const selectedYear = selectedDate.getFullYear();
  const selectedMonth = selectedDate.getMonth();
  const selectedDay = selectedDate.getDate();

  const dayFilteredEvents = events.filter((event) => {
    // Google Calendar events have startISO — filter by exact local date
    if (event.startISO) {
      const eventDate = new Date(event.startISO);
      return (
        eventDate.getFullYear() === selectedYear &&
        eventDate.getMonth() === selectedMonth &&
        eventDate.getDate() === selectedDay
      );
    }
    // Demo/local events use dayOfWeek — only show on matching day
    if (event.dayOfWeek !== undefined) {
      return event.dayOfWeek === selectedDayOfWeek;
    }
    // Events without any date info — show on today only
    return dateOffset === 0;
  });

  const visibleEvents = aiRevealed ? dayFilteredEvents : dayFilteredEvents.filter((e) => !e.aiGenerated);
  const unreviewed = visibleEvents.filter((e) => e.aiGenerated && !e.aiAccepted).length;

  // Show one-time tooltip after AI reveal
  useEffect(() => {
    if (aiRevealed && !tooltipDismissed) {
      const timer = setTimeout(() => setShowAiTooltip(true), 800);
      const autoHide = setTimeout(() => {
        setShowAiTooltip(false);
        setTooltipDismissed(true);
        localStorage.setItem('smartcal-ai-tooltip-seen', 'true');
      }, 6000);
      return () => { clearTimeout(timer); clearTimeout(autoHide); };
    }
  }, [aiRevealed, tooltipDismissed]);

  // Simulate loading on day change
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, [dateOffset]);


  const today = new Date();
  today.setDate(today.getDate() + dateOffset);
  const dayLabel = today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  const allConflicts = findAllConflicts(visibleEvents);
  const conflictingIds = new Set(allConflicts.flatMap(c => [c.existingEvent.id, c.newEvent.id]));

  const handleDaySwipe = (_: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 60) {
      setDateOffset(d => d + (info.offset.x < 0 ? 1 : -1));
    }
  };

  // Use real current time
  const now = new Date();
  const currentHour = now.getHours();
  const currentMin = now.getMinutes();
  const currentTotalMin = currentHour * 60 + currentMin;

  const timeIndicatorTop = ((currentHour - START_HOUR) * 60 + currentMin) / 60 * HOUR_HEIGHT;
  const showTimeIndicator = dateOffset === 0 && currentHour >= START_HOUR && currentHour < END_HOUR;

  return (
    <div className={`h-[100dvh] mx-auto bg-background flex flex-col ${isDesktop ? 'max-w-none' : 'max-w-md'}`}>
      {/* ICS import banner */}
      {icsImported && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full px-4 py-2.5 text-xs font-semibold text-center flex items-center justify-center gap-2"
          style={{ backgroundColor: 'hsla(191, 100%, 50%, 0.15)', color: 'hsl(191, 100%, 50%)' }}
        >
          <span>Events imported from file. Sign in with Google for two-way sync.</span>
          <button onClick={() => setIcsImported(false)} className="ml-1 opacity-60 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
      {/* Conflict banner */}
      {allConflicts.length > 0 && (
        <motion.button
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={() => setShowConflictCard(true)}
          className="w-full px-4 py-2.5 text-xs font-semibold text-center"
          style={{
            backgroundColor: 'hsla(350, 100%, 62%, 0.15)',
            color: 'hsl(var(--foreground))',
          }}
        >
          {allConflicts.length} conflict{allConflicts.length > 1 ? 's' : ''} found — Tap to fix
        </motion.button>
      )}
      {/* Header - mobile only */}
      {!isDesktop && (
      <header className="px-4 pt-safe-top pb-3 bg-card/90 backdrop-blur-xl sticky top-0 z-30 border-b border-border/40">
        <div className="pt-12 flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight">SmartCal</h1>
            <StreakBadge size="sm" />
          </div>
          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowNotifications(true)}
              className="relative p-2 rounded-full hover:bg-muted transition-colors"
            >
              <Bell className="w-5 h-5 text-muted-foreground" />
              {unreadCount > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 min-w-[18px] rounded-full bg-destructive text-destructive-foreground text-[9px] font-bold flex items-center justify-center"
                >
                  {unreadCount}
                </motion.span>
              )}
            </motion.button>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => setDateOffset((d: number) => d - 1)}
            className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground"
          >
            <ChevronLeft className="w-4 h-4" />
          </motion.button>
          <motion.span
            key={dateOffset}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-sm text-muted-foreground font-medium flex items-center gap-2"
          >
            {dayLabel}
            {unreviewed > 0 && (
              <span
                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
              >
                {unreviewed} AI
              </span>
            )}
          </motion.span>
          {/* Health Score Badge */}
          <div className="relative">
            <button
              onClick={() => setShowHealthDropdown(!showHealthDropdown)}
              className="relative w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: 'transparent' }}
            >
              <svg width="40" height="40" viewBox="0 0 40 40">
                <circle cx="20" cy="20" r="17" fill="none" stroke="hsl(var(--border))" strokeWidth="3" opacity="0.3" />
                <circle cx="20" cy="20" r="17" fill="none" stroke={scoreColor} strokeWidth="3"
                  strokeDasharray={`${(healthScore.score / 10) * 106.8} 106.8`}
                  strokeLinecap="round" transform="rotate(-90 20 20)" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[14px] font-bold text-foreground">
                {healthScore.score}
              </span>
            </button>
            <AnimatePresence>
              {showHealthDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.95 }}
                  className="absolute top-12 right-0 z-50 w-52 rounded-xl p-3 shadow-lg"
                  style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                >
                  {[
                    { label: 'Balance', value: healthScore.balance },
                    { label: 'Breaks', value: healthScore.breaks },
                    { label: 'Focus Time', value: healthScore.focusTime },
                    { label: 'Recovery', value: healthScore.recovery },
                  ].map((d) => (
                    <div key={d.label} className="mb-2 last:mb-0">
                      <div className="flex justify-between text-[10px] mb-0.5">
                        <span className="text-muted-foreground font-medium">{d.label}</span>
                        <span className="text-foreground font-semibold">{d.value}/2.5</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(var(--muted))' }}>
                        <div className="h-full rounded-full transition-all" style={{ width: `${(d.value / 2.5) * 100}%`, backgroundColor: scoreColor }} />
                      </div>
                    </div>
                  ))}
                  {healthScore.score < 6 && (
                    <p className="text-[10px] text-muted-foreground mt-2 pt-2" style={{ borderTop: '1px solid hsl(var(--border) / 0.4)' }}>
                      💡 {lowestDim.nudge}
                    </p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={handleRefresh}
            className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground"
            disabled={refreshing}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </motion.button>
          <div className="flex items-center gap-1">
            {dateOffset !== 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                whileTap={{ scale: 0.85 }}
                onClick={() => setDateOffset(0)}
                className="flex items-center gap-1 text-[10px] font-semibold text-primary bg-primary/10 px-2 py-1 rounded-full"
              >
                <CalendarDays className="w-3 h-3" />
                Today
              </motion.button>
            )}
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => setDateOffset((d: number) => d + 1)}
              className="p-1.5 rounded-full hover:bg-muted transition-colors text-muted-foreground"
            >
              <ChevronRight className="w-4 h-4" />
            </motion.button>
          </div>
        </div>
      </header>
      )}

      {/* Desktop day navigation bar */}
      {isDesktop && (
        <div className="px-6 py-3 flex items-center justify-between border-b border-border/30">
          <div className="flex items-center gap-3">
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => setDateOffset((d: number) => d - 1)}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
            >
              <ChevronLeft className="w-4 h-4" />
            </motion.button>
            <motion.span
              key={dateOffset}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-base font-semibold text-foreground flex items-center gap-2"
            >
              {dayLabel}
              {unreviewed > 0 && (
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--primary-foreground))' }}
                >
                  {unreviewed} AI
                </span>
              )}
            </motion.span>
            {/* Health Score Badge - Desktop */}
            <div className="relative">
              <button
                onClick={() => setShowHealthDropdown(!showHealthDropdown)}
                className="relative w-10 h-10 rounded-full flex items-center justify-center"
              >
                <svg width="40" height="40" viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="17" fill="none" stroke="hsl(var(--border))" strokeWidth="3" opacity="0.3" />
                  <circle cx="20" cy="20" r="17" fill="none" stroke={scoreColor} strokeWidth="3"
                    strokeDasharray={`${(healthScore.score / 10) * 106.8} 106.8`}
                    strokeLinecap="round" transform="rotate(-90 20 20)" />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[14px] font-bold text-foreground">
                  {healthScore.score}
                </span>
              </button>
              <AnimatePresence>
                {showHealthDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -4, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.95 }}
                    className="absolute top-12 left-0 z-50 w-52 rounded-xl p-3 shadow-lg"
                    style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                  >
                    {[
                      { label: 'Balance', value: healthScore.balance },
                      { label: 'Breaks', value: healthScore.breaks },
                      { label: 'Focus Time', value: healthScore.focusTime },
                      { label: 'Recovery', value: healthScore.recovery },
                    ].map((d) => (
                      <div key={d.label} className="mb-2 last:mb-0">
                        <div className="flex justify-between text-[10px] mb-0.5">
                          <span className="text-muted-foreground font-medium">{d.label}</span>
                          <span className="text-foreground font-semibold">{d.value}/2.5</span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(var(--muted))' }}>
                          <div className="h-full rounded-full transition-all" style={{ width: `${(d.value / 2.5) * 100}%`, backgroundColor: scoreColor }} />
                        </div>
                      </div>
                    ))}
                    {healthScore.score < 6 && (
                      <p className="text-[10px] text-muted-foreground mt-2 pt-2" style={{ borderTop: '1px solid hsl(var(--border) / 0.4)' }}>
                        💡 {lowestDim.nudge}
                      </p>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={handleRefresh}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
              disabled={refreshing}
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.85 }}
              onClick={() => setDateOffset((d: number) => d + 1)}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground"
            >
              <ChevronRight className="w-4 h-4" />
            </motion.button>
            {dateOffset !== 0 && (
              <motion.button
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => setDateOffset(0)}
                className="flex items-center gap-1 text-xs font-semibold text-primary bg-primary/10 px-3 py-1.5 rounded-full hover:bg-primary/20 transition-colors"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Today
              </motion.button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <VoiceCommandButton renderTrigger={({ onClick, state: voiceState, micColor }) => (
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={onClick}
                className="w-10 h-10 rounded-full flex items-center justify-center"
                style={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  boxShadow: voiceState === 'listening' ? '0 0 12px rgba(0, 212, 255, 0.4)' : 'none',
                }}
                title="Voice input"
              >
                {voiceState === 'processing' ? (
                  <Loader2 className="w-4 h-4 animate-spin" style={{ color: 'hsl(var(--primary))' }} />
                ) : (
                  <Mic className="w-4 h-4" style={{ color: micColor }} />
                )}
              </motion.button>
            )} />
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowNewEvent(true)}
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
              }}
              title="New event"
            >
              <Plus className="w-4 h-4" style={{ color: 'hsl(var(--primary))' }} />
            </motion.button>
          </div>
        </div>
      )}

      {/* Natural language input bar */}
      <NaturalLanguageInput />

      {/* Timeline */}
      <motion.div
        className="flex-1 overflow-y-auto pb-28 overscroll-contain"
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        onDragEnd={handleDaySwipe}
      >
        <div className="relative" style={{ height: (END_HOUR - START_HOUR) * HOUR_HEIGHT }}>
          {/* Hour lines */}
          {Array.from({ length: END_HOUR - START_HOUR }, (_, i) => {
            const hour = START_HOUR + i;
            // Detect free blocks >= 30 min for empty-state messaging
            const hourStart = hour * 60;
            const hourEnd = (hour + 1) * 60;
            const hasEvent = visibleEvents.some((e) => {
              const eStart = e.startHour * 60 + e.startMin;
              const eEnd = e.endHour * 60 + e.endMin;
              return eStart < hourEnd && eEnd > hourStart;
            });
            const nextEventStart = visibleEvents
              .filter((e) => e.startHour * 60 + e.startMin >= hourStart)
              .sort((a, b) => (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin))[0];
            const gapMinutes = nextEventStart
              ? (nextEventStart.startHour * 60 + nextEventStart.startMin) - hourStart
              : 60;
            const showFreePrompt = !hasEvent && gapMinutes >= 30 && aiRevealed && (dateOffset !== 0 || hourEnd > currentTotalMin);

            return (
              <div
                key={hour}
                className="absolute left-0 right-0 flex items-start"
                style={{ top: i * HOUR_HEIGHT }}
                onPointerDown={() => {
                  longPressTimer.current = setTimeout(() => {
                    setQuickStudyHour(hour);
                  }, 600);
                }}
                onPointerUp={() => {
                  if (longPressTimer.current) clearTimeout(longPressTimer.current);
                }}
                onPointerLeave={() => {
                  if (longPressTimer.current) clearTimeout(longPressTimer.current);
                }}
              >
                <span className="text-[10px] text-[hsl(var(--border))] w-12 text-right pr-2 pt-px font-medium">
                  {formatTime(hour, 0)}
                </span>
                <div className="flex-1 border-t border-border/30 h-px mt-2" />

                {/* Free time inline prompt */}
                {showFreePrompt && (
                  <div className="absolute left-14 right-3 top-4 pointer-events-none">
                    <p className="text-[10px] font-medium" style={{ color: 'hsl(var(--muted-foreground))' }}>Free time detected</p>
                    <p className="text-[9px] flex items-center gap-1 mt-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>
                      Tap <span className="font-bold">+</span> to plan something, or let SmartCal suggest an activity
                    </p>
                  </div>
                )}

                {/* Quick study popup */}
                {quickStudyHour === hour && (
                  <QuickStudyPopup
                    open={true}
                    hour={hour}
                    onClose={() => setQuickStudyHour(null)}
                  />
                )}
              </div>
            );
          })}

          {/* Current time indicator */}
          {showTimeIndicator && (
            <motion.div
              initial={{ opacity: 0, scaleX: 0 }}
              animate={{ opacity: 1, scaleX: 1 }}
              transition={{ duration: 0.6, ease: 'easeOut' }}
              className="absolute left-11 right-0 z-20 flex items-center origin-left"
              style={{ top: timeIndicatorTop }}
            >
              <motion.div
                animate={{ scale: [1, 1.3, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="w-2.5 h-2.5 rounded-full bg-destructive -ml-1"
                style={{ boxShadow: '0 0 8px hsl(350 100% 62% / 0.6)' }}
              />
              <div className="flex-1 h-[1.5px] bg-destructive" />
            </motion.div>
          )}

          {/* Skeleton loading */}
          {loading && <TimelineSkeleton />}

          {/* Events */}
          <AnimatePresence>
            {!loading && visibleEvents.map((event, idx) => {
              const isFirstAi = aiRevealed && event.aiGenerated && idx === visibleEvents.findIndex(e => e.aiGenerated);
              const top = (event.startHour - START_HOUR) * HOUR_HEIGHT + (event.startMin / 60) * HOUR_HEIGHT;
              const height = Math.max((eventDurationMinutes(event) / 60) * HOUR_HEIGHT, 28);
              const hasConflict = conflictingIds.has(event.id);
              const isStudy = event.type === 'study';
              const isAiSuggested = event.aiGenerated && !event.aiAccepted;

              // Tier classification
              const isTier1 = !isAiSuggested && (
                event.type === 'class' ||
                /\b(class|lecture|exam|lab)\b/i.test(event.title)
              );
              const tierClass = isAiSuggested ? 'ai-tier-3' : isTier1 ? 'tier-1' : '';

              // Past/current event detection
              const eventStartTotal = event.startHour * 60 + event.startMin;
              const eventEndTotal = event.endHour * 60 + event.endMin;
              const isPast = dateOffset === 0 && eventEndTotal < currentTotalMin;
              const isInProgress = dateOffset === 0 && eventStartTotal < currentTotalMin && eventEndTotal > currentTotalMin;

              return (
                <div
                  role="button"
                  tabIndex={0}
                  key={event.id}
                  onClick={() => setSelectedEvent(event)}
                  className={`absolute left-14 right-3 rounded-xl px-3 py-1.5 text-left ${eventTypeClass[event.type]} ${tierClass} ${
                    hasConflict ? 'conflict-highlight' : ''
                  }`}
                  data-event-id={event.id}
                  style={{
                    top,
                    height,
                    opacity: isPast ? 0.5 : 1,
                    borderLeft: isInProgress ? '3px solid currentColor' : undefined,
                    outline: highlightedEventId === event.id ? '2px solid hsl(var(--primary))' : undefined,
                    outlineOffset: highlightedEventId === event.id ? '2px' : undefined,
                    transition: 'outline 0.3s ease',
                  }}
                >
                  {/* Past event checkmark */}
                  {isPast && (
                    <div className="absolute top-1.5 right-1.5 z-10">
                      <Check className="w-3 h-3" style={{ color: 'hsl(var(--accent))' }} />
                    </div>
                  )}
                  {/* Tier 1: Lock icon top-right */}
                  {isTier1 && !isPast && (
                    <div className="absolute top-1.5 right-1.5 z-10">
                      <Lock className="w-3 h-3" style={{ color: 'currentColor', opacity: 0.5 }} />
                    </div>
                  )}
                  <div className={`${isTier1 ? 'font-bold' : 'font-medium'} text-xs leading-tight truncate flex items-center gap-1 ${isAiSuggested ? 'pr-20' : (isPast || isTier1) ? 'pr-6' : 'pr-2'}`}
                    style={isAiSuggested ? { color: 'hsl(var(--muted-foreground))' } : undefined}
                  >
                    {isStudy && <BookOpen className="w-3 h-3 shrink-0" />}
                    {event.type === 'meal' && <UtensilsCrossed className="w-3 h-3 shrink-0" />}
                    {event.type === 'travel' && <span className="inline-block">🚶</span>}
                    <span className={isPast ? 'line-through' : ''} style={isPast ? { textDecorationColor: 'hsl(var(--muted-foreground))' } : undefined}>
                      {event.title}
                    </span>
                  </div>
                  {height > 44 && (
                    <div className="text-[10px] opacity-70 mt-0.5">
                      {formatTime(event.startHour, event.startMin)} – {formatTime(event.endHour, event.endMin)}
                      {event.location && ` • ${event.location}`}
                    </div>
                  )}
                  {/* Tier 3: AI Suggested label */}
                  {isAiSuggested && height > 52 && (
                    <div className="text-[10px] font-medium mt-1" style={{ color: 'hsl(var(--muted-foreground))' }}>
                      AI Suggested
                    </div>
                  )}
                  {/* Tier 3: Accept/Dismiss buttons */}
                  {isAiSuggested && (
                    <div className="absolute top-1 right-1.5 flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          acceptAiEvent(event.id);
                        }}
                        className="w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: 'hsl(155 100% 50% / 0.15)' }}
                      >
                        <Check className="w-3 h-3" style={{ color: '#00FF94' }} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          dismissAiEvent(event.id);
                        }}
                        className="w-5 h-5 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: 'hsl(225 12% 59% / 0.15)' }}
                      >
                        <X className="w-3 h-3" style={{ color: '#8B92A5' }} />
                      </button>
                    </div>
                  )}
                  {hasConflict && (
                    <div
                      className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center text-[8px] font-bold"
                      style={{ boxShadow: '0 0 8px hsl(var(--destructive) / 0.5)' }}
                    >
                      !
                    </div>
                  )}
                  {/* One-time AI tooltip */}
                  {isFirstAi && showAiTooltip && (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowAiTooltip(false);
                        setTooltipDismissed(true);
                        localStorage.setItem('smartcal-ai-tooltip-seen', 'true');
                      }}
                      className="absolute -bottom-14 left-0 right-0 z-50 mx-2 px-3 py-2 rounded-xl text-[11px] text-foreground"
                      style={{
                        backgroundColor: 'hsl(var(--card))',
                        border: '1px solid hsl(191 100% 50% / 0.3)',
                      }}
                    >
                      SmartCal added this based on your preferences. Tap <strong>✓</strong> to keep or <strong>✗</strong> to dismiss.
                    </div>
                  )}
                </div>
              );
            })}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* FAB cluster - mobile only */}
      {!isDesktop && (
      <div className="fixed bottom-[5.5rem] right-5 z-40 flex flex-col items-end gap-2.5">
        <AnimatePresence>
          {fabOpen && (
            <>
              <motion.button
                initial={{ opacity: 0, scale: 0.3, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.3, y: 20 }}
                transition={{ type: 'spring', damping: 20, stiffness: 300, delay: 0.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { setShowMealPlanner(true); setFabOpen(false); }}
                className="flex items-center gap-2 h-11 pl-3 pr-4 rounded-2xl shadow-lg text-accent-foreground"
                style={{ backgroundColor: 'hsl(var(--accent))' }}
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span className="text-xs font-semibold">Meal Plan</span>
              </motion.button>
              <motion.button
                initial={{ opacity: 0, scale: 0.3, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.3, y: 20 }}
                transition={{ type: 'spring', damping: 20, stiffness: 300, delay: 0.05 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { setShowStudyPlanner(true); setFabOpen(false); }}
                className="flex items-center gap-2 h-11 pl-3 pr-4 rounded-2xl shadow-lg text-primary-foreground"
                style={{ backgroundColor: 'hsl(var(--cal-orange))' }}
              >
                <BookOpen className="w-4 h-4" />
                <span className="text-xs font-semibold">Study Plan</span>
              </motion.button>
              <motion.button
                initial={{ opacity: 0, scale: 0.3, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.3, y: 20 }}
                transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { setShowNewEvent(true); setFabOpen(false); }}
                className="flex items-center gap-2 h-11 pl-3 pr-4 rounded-2xl bg-primary text-primary-foreground shadow-lg"
              >
                <Plus className="w-4 h-4" />
                <span className="text-xs font-semibold">New Event</span>
              </motion.button>
            </>
          )}
        </AnimatePresence>
        <div className="flex items-center gap-2.5">
          <motion.button
            whileTap={{ scale: 0.9 }}
            animate={{ rotate: fabOpen ? 45 : 0 }}
            transition={{ type: 'spring', damping: 18 }}
            onClick={() => setFabOpen(!fabOpen)}
            className="w-10 h-10 rounded-full flex items-center justify-center shadow-md"
            style={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
            }}
            title="New event"
          >
            <Plus className="w-4 h-4" style={{ color: 'hsl(var(--muted-foreground))' }} />
          </motion.button>
          <VoiceCommandButton renderTrigger={({ onClick, state: voiceState, micColor }) => (
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={onClick}
              className="w-14 h-14 rounded-full flex items-center justify-center relative"
              style={{
                background: voiceState === 'listening'
                  ? 'linear-gradient(135deg, hsl(191 100% 50%), hsl(210 100% 60%))'
                  : 'linear-gradient(135deg, hsl(191 100% 50% / 0.15), hsl(210 100% 60% / 0.15))',
                border: voiceState === 'listening' ? 'none' : '2px solid hsl(191 100% 50% / 0.4)',
                boxShadow: voiceState === 'listening'
                  ? '0 0 20px rgba(0, 212, 255, 0.5), 0 0 40px rgba(0, 212, 255, 0.2)'
                  : '0 4px 16px rgba(0, 212, 255, 0.15)',
              }}
              title="Voice input — speak to schedule"
            >
              {voiceState === 'processing' ? (
                <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'hsl(var(--primary))' }} />
              ) : (
                <Mic className="w-6 h-6" style={{ color: voiceState === 'listening' ? '#fff' : micColor }} />
              )}
              {voiceState === 'idle' && (
                <motion.div
                  animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  className="absolute inset-0 rounded-full"
                  style={{ border: '1.5px solid hsl(191 100% 50% / 0.3)' }}
                />
              )}
            </motion.button>
          )} />
        </div>
      </div>
      )}

      {/* Backdrop when FAB is open - mobile only */}
      {!isDesktop && (
      <AnimatePresence>
        {fabOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setFabOpen(false)}
            className="fixed inset-0 z-30 bg-black/40 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>
      )}

      {/* Modals */}
      <EventDetailModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
      {!isDesktop && (
        <>
          <NewEventSheet open={showNewEvent} onClose={() => setShowNewEvent(false)} />
          {aiRevealed && <AISuggestionsSheet />}
          <NotificationCenter open={showNotifications} onClose={() => setShowNotifications(false)} />
          <TaskPanel onHighlightEvent={handleHighlightEvent} />
          <CaliMascot />
          <MilestoneCelebration />
        </>
      )}
      <StudyPlannerSheet open={showStudyPlanner} onClose={() => setShowStudyPlanner(false)} />
      <MealPlannerSheet open={showMealPlanner} onClose={() => setShowMealPlanner(false)} />
      {allConflicts.length > 0 && (
        <ConflictResolutionCard
          open={showConflictCard}
          conflict={allConflicts[0]}
          onClose={() => setShowConflictCard(false)}
        />
      )}
    </div>
  );
};

export default DayView;
