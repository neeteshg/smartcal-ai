import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import DesktopTopBar from './DesktopTopBar';
import DayView from './DayView';
import WeekView from './WeekView';
import TaskPanel from './TaskPanel';
import ProfileScreen from './ProfileScreen';
import NewEventSheet from './NewEventSheet';

const DesktopLayout: React.FC = () => {
  const { activeTab, showNewEvent, setShowNewEvent } = useCalendarStore();

  useKeyboardShortcuts();

  const renderCenter = () => {
    switch (activeTab) {
      case 'tasks':
        return <TaskPanel />;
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
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Center - Calendar */}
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
      </div>

      {/* Modals */}
      <NewEventSheet open={showNewEvent} onClose={() => setShowNewEvent(false)} />
    </div>
  );
};

export default DesktopLayout;
