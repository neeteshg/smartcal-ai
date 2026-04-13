import React from 'react';
import { motion } from 'framer-motion';
import { useCalendarStore } from '@/store/useCalendarStore';

const ViewToggle: React.FC = () => {
  const { activeTab, setActiveTab } = useCalendarStore();
  const isWeek = activeTab === 'week';

  return (
    <div
      data-tour="view-toggle"
      className="relative flex rounded-full p-[3px] border border-border/60"
      style={{ backgroundColor: 'hsl(224, 20%, 12%)' }}
    >
      {/* Animated pill indicator with cyan glow */}
      <motion.div
        className="absolute top-[3px] bottom-[3px] rounded-full bg-primary"
        style={{
          width: 'calc(50% - 3px)',
          boxShadow: '0 0 12px hsl(191 100% 50% / 0.4), 0 0 4px hsl(191 100% 50% / 0.2)',
        }}
        animate={{ left: isWeek ? 'calc(50% + 0px)' : '3px' }}
        transition={{ type: 'spring', damping: 25, stiffness: 350, duration: 0.2 }}
      />

      <button
        onClick={() => setActiveTab('day')}
        className={`relative z-10 text-[11px] font-semibold px-4 py-1.5 rounded-full transition-colors duration-200 ${
          !isWeek ? 'text-primary-foreground' : 'text-muted-foreground'
        }`}
      >
        Day
      </button>
      <button
        onClick={() => setActiveTab('week')}
        className={`relative z-10 text-[11px] font-semibold px-4 py-1.5 rounded-full transition-colors duration-200 ${
          isWeek ? 'text-primary-foreground' : 'text-muted-foreground'
        }`}
      >
        Week
      </button>
    </div>
  );
};

export default ViewToggle;
