import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useIsMobile } from '@/hooks/use-mobile';
import DesktopTopBar from './DesktopTopBar';
import DayView from './DayView';
import WeekView from './WeekView';
import TaskPanel from './TaskPanel';
import AISidebarPanel from './AISidebarPanel';
import ProfileScreen from './ProfileScreen';
import NewEventSheet from './NewEventSheet';
import VoiceCommandButton from './VoiceCommandButton';
import { Mic, Plus, Loader2, UtensilsCrossed, BookOpen } from 'lucide-react';
import StudyPlannerSheet from './StudyPlannerSheet';
import MealPlannerSheet from './MealPlannerSheet';

const AppLayout: React.FC = () => {
  const { activeTab, showNewEvent, setShowNewEvent } = useCalendarStore();
  const [sidebarOpen, setSidebarOpen] = useState(false); // Default hidden on mobile
  const [aiSidebarOpen, setAiSidebarOpen] = useState(false); // Default hidden on mobile
  const [fabOpen, setFabOpen] = useState(false);
  const [showStudyPlanner, setShowStudyPlanner] = useState(false);
  const [showMealPlanner, setShowMealPlanner] = useState(false);
  const isMobile = useIsMobile();

  useKeyboardShortcuts();

  // On desktop, auto-open sidebars initially
  React.useEffect(() => {
    if (!isMobile) {
      setSidebarOpen(true);
      setAiSidebarOpen(true);
    }
  }, [isMobile]);

  const renderCenter = () => {
    switch (activeTab) {
      case 'profile':
        return <ProfileScreen />;
      case 'week':
        return <WeekView />;
      default:
        return <DayView />;
    }
  };

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <DesktopTopBar
        onOpenNotifications={() => {}}
        onOpenAI={() => {}}
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        sidebarOpen={sidebarOpen}
        onToggleAISidebar={() => setAiSidebarOpen(!aiSidebarOpen)}
        aiSidebarOpen={aiSidebarOpen}
      />

      <div className="flex flex-1 overflow-hidden relative">
        {/* Left Sidebar — Task Panel (collapsible) */}
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <>
              {isMobile && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setSidebarOpen(false)}
                  className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
                />
              )}
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: isMobile ? '85vw' : 320, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: 'spring', damping: 26, stiffness: 300 }}
                className={`shrink-0 border-r border-border/40 overflow-hidden ${isMobile ? 'fixed inset-y-0 left-0 z-50 shadow-2xl h-[calc(100vh-3.5rem)] top-14' : 'relative h-full'}`}
                style={{ backgroundColor: 'hsl(var(--card))' }}
              >
                <TaskPanel sidebar onClose={() => setSidebarOpen(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Center — Calendar */}
        <main className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              {renderCenter()}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Right Sidebar — AI Suggestions (collapsible) */}
        <AnimatePresence initial={false}>
          {aiSidebarOpen && (
            <>
              {isMobile && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setAiSidebarOpen(false)}
                  className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
                />
              )}
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: isMobile ? '85vw' : 300, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: 'spring', damping: 26, stiffness: 300 }}
                className={`shrink-0 border-l border-border/40 overflow-hidden ${isMobile ? 'fixed inset-y-0 right-0 z-50 shadow-2xl h-[calc(100vh-3.5rem)] top-14' : 'relative h-full'}`}
                style={{ backgroundColor: 'hsl(var(--card))' }}
              >
                <AISidebarPanel sidebar onClose={() => setAiSidebarOpen(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile/Desktop Universal FAB Cluster */}
      <div className={`fixed z-40 flex flex-col items-end gap-2.5 ${isMobile ? 'bottom-[5.5rem] right-5' : 'bottom-8 right-8'}`}>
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
                className={`flex items-center gap-2 pl-3 pr-4 shadow-lg text-accent-foreground ${isMobile ? 'h-11 rounded-2xl' : 'h-12 rounded-full'}`}
                style={{ backgroundColor: 'hsl(var(--accent))' }}
              >
                <UtensilsCrossed className="w-5 h-5" />
                <span className="text-sm font-semibold">Meal Plan</span>
              </motion.button>
              <motion.button
                initial={{ opacity: 0, scale: 0.3, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.3, y: 20 }}
                transition={{ type: 'spring', damping: 20, stiffness: 300, delay: 0.05 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { setShowStudyPlanner(true); setFabOpen(false); }}
                className={`flex items-center gap-2 pl-3 pr-4 shadow-lg text-primary-foreground ${isMobile ? 'h-11 rounded-2xl' : 'h-12 rounded-full'}`}
                style={{ backgroundColor: 'hsl(var(--cal-orange))' }}
              >
                <BookOpen className="w-5 h-5" />
                <span className="text-sm font-semibold">Study Plan</span>
              </motion.button>
              <motion.button
                initial={{ opacity: 0, scale: 0.3, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.3, y: 20 }}
                transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                whileTap={{ scale: 0.9 }}
                onClick={() => { setShowNewEvent(true); setFabOpen(false); }}
                className={`flex items-center gap-2 pl-3 pr-4 bg-primary text-primary-foreground shadow-lg ${isMobile ? 'h-11 rounded-2xl' : 'h-12 rounded-full'}`}
              >
                <Plus className="w-5 h-5" />
                <span className="text-sm font-semibold">New Event</span>
              </motion.button>
            </>
          )}
        </AnimatePresence>
        <div className="flex items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.9 }}
            animate={{ rotate: fabOpen ? 45 : 0 }}
            transition={{ type: 'spring', damping: 18 }}
            onClick={() => setFabOpen(!fabOpen)}
            className={`flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.1)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)] transition-all ${isMobile ? 'w-12 h-12 rounded-full bg-card border border-border' : 'w-14 h-14 rounded-full bg-primary text-primary-foreground'}`}
            title="Add menu"
          >
            <Plus className={`w-6 h-6 ${isMobile ? 'text-muted-foreground' : ''}`} />
          </motion.button>
          <VoiceCommandButton renderTrigger={({ onClick, state: voiceState, micColor }) => (
            <motion.button
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              onClick={onClick}
              className={`flex items-center justify-center relative shadow-[0_4px_14px_rgba(0,212,255,0.2)] hover:shadow-[0_6px_20px_rgba(0,212,255,0.3)] transition-all ${isMobile ? 'w-16 h-16 rounded-full' : 'w-14 h-14 rounded-full'}`}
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

      <StudyPlannerSheet open={showStudyPlanner} onClose={() => setShowStudyPlanner(false)} />
      <MealPlannerSheet open={showMealPlanner} onClose={() => setShowMealPlanner(false)} />
      <NewEventSheet open={showNewEvent} onClose={() => setShowNewEvent(false)} />
    </div>
  );
};

export default AppLayout;
