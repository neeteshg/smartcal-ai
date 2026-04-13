import React from 'react';
import { motion } from 'framer-motion';
import { Snowflake } from 'lucide-react';
import { useGamificationStore } from '@/store/useGamificationStore';

const StreakBadge: React.FC<{ size?: 'sm' | 'lg' }> = ({ size = 'sm' }) => {
  const { streak, streakFreezeAvailable } = useGamificationStore();

  if (size === 'sm') {
    return (
      <motion.div
        data-tour="streak-badges"
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full"
        style={{
          color: 'hsl(32, 100%, 50%)',
          backgroundColor: 'hsla(32, 100%, 50%, 0.12)',
          boxShadow: '0 0 8px hsla(32, 100%, 50%, 0.25)',
        }}
      >
        🔥 {streak}
      </motion.div>
    );
  }

  return (
    <div className="ios-card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.span
            className="text-3xl"
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            🔥
          </motion.span>
          <div>
            <div className="text-lg font-bold text-foreground">{streak} day streak</div>
            <div className="text-[10px] text-muted-foreground">Best: {useGamificationStore.getState().bestStreak} days</div>
          </div>
        </div>
        {streakFreezeAvailable && (
          <div
            className="flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full"
            style={{
              color: 'hsl(var(--primary))',
              backgroundColor: 'hsla(191, 100%, 50%, 0.1)',
            }}
          >
            <Snowflake className="w-3 h-3" />
            1 freeze
          </div>
        )}
      </div>
    </div>
  );
};

export default StreakBadge;
