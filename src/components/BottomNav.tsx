import React from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, CalendarRange, User } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';

const tabs = [
  { id: 'day', label: 'Day', icon: CalendarDays },
  { id: 'week', label: 'Week', icon: CalendarRange },
  { id: 'profile', label: 'Profile', icon: User },
];

const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab } = useCalendarStore();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-border/40"
      style={{
        paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 0.5rem)',
        backgroundColor: 'hsl(var(--card))',
      }}
    >
      <div className="max-w-md mx-auto flex">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <motion.button
              key={tab.id}
              whileTap={{ scale: 0.9 }}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex flex-col items-center py-2 pt-3 pb-2.5 transition-colors relative ${
                active ? 'text-primary' : ''
              }`}
              style={{ color: active ? undefined : 'hsl(var(--muted-foreground))' }}
            >
              <div className="relative">
                <Icon
                  className={`w-5 h-5 mb-0.5 transition-all duration-200 ${active ? 'nav-glow' : ''}`}
                  strokeWidth={active ? 2.5 : 1.5}
                  fill={active ? 'hsl(var(--primary) / 0.12)' : 'none'}
                />
                {active && (
                  <motion.div
                    layoutId="nav-indicator"
                    className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary nav-glow"
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  />
                )}
              </div>
              <span className={`text-[10px] font-medium transition-colors duration-200 ${active ? 'text-primary' : ''}`}>{tab.label}</span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
