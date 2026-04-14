import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import DesktopTopBar from './DesktopTopBar';
import DayView from './DayView';
import WeekView from './WeekView';
import TaskPanel from './TaskPanel';
import AISidebarPanel from './AISidebarPanel';
import ProfileScreen from './ProfileScreen';
import NewEventSheet from './NewEventSheet';
import VoiceCommandButton from './VoiceCommandButton';
import { Mic, Plus, Loader2 } from 'lucide-react';

const DesktopLayout: React.FC = () => {
  const { activeTab, showNewEvent, setShowNewEvent } = useCalendarStore();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [aiSidebarOpen, setAiSidebarOpen] = useState(true);

  useKeyboardShortcuts();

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

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar — Task Panel (collapsible) */}
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 320, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 300 }}
              className="shrink-0 border-r border-border/40 overflow-hidden"
              style={{ backgroundColor: 'hsl(var(--card))' }}
            >
              <TaskPanel sidebar onClose={() => setSidebarOpen(false)} />
            </motion.aside>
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
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 300, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', damping: 26, stiffness: 300 }}
              className="shrink-0 border-l border-border/40 overflow-hidden"
              style={{ backgroundColor: 'hsl(var(--card))' }}
            >
              <AISidebarPanel sidebar onClose={() => setAiSidebarOpen(false)} />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Desktop FAB — voice + new event */}
      <div className="fixed bottom-8 right-8 z-40 flex items-center gap-4">
        <motion.button
          whileTap={{ scale: 0.9 }}
          whileHover={{ scale: 1.05 }}
          onClick={() => setShowNewEvent(true)}
          className="w-12 h-12 rounded-full flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.1)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.15)] transition-all"
          style={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
          }}
          title="New event"
        >
          <Plus className="w-6 h-6" style={{ color: 'hsl(var(--primary))' }} />
        </motion.button>
        <VoiceCommandButton renderTrigger={({ onClick, state: voiceState }) => (
          <motion.button
            whileTap={{ scale: 0.9 }}
            whileHover={{ scale: 1.05 }}
            onClick={onClick}
            className="w-16 h-16 rounded-full flex items-center justify-center relative transition-all"
            style={{
              background: 'linear-gradient(135deg, hsl(191 100% 50%), hsl(210 100% 60%))',
              boxShadow: voiceState === 'listening'
                ? '0 0 20px rgba(0, 212, 255, 0.6), 0 0 40px rgba(0, 212, 255, 0.3)'
                : '0 8px 24px rgba(0, 212, 255, 0.4)',
            }}
            title="Voice input — speak to schedule"
          >
            {voiceState === 'processing' ? (
              <Loader2 className="w-7 h-7 animate-spin text-white" />
            ) : (
              <Mic className="w-7 h-7 text-white shadow-sm" />
            )}
            {voiceState === 'idle' && (
              <motion.div
                animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0, 0.3] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute inset-0 rounded-full"
                style={{ border: '2px solid white' }}
              />
            )}
          </motion.button>
        )} />
      </div>



      {/* Modals */}
      <NewEventSheet open={showNewEvent} onClose={() => setShowNewEvent(false)} />
    </div>
  );
};

export default DesktopLayout;
