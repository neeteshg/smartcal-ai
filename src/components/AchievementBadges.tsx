import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGamificationStore, Badge } from '@/store/useGamificationStore';

const cardBg = 'hsl(var(--card))';
const lockedBg = 'hsl(var(--border))';
const textPrimary = 'hsl(var(--foreground))';
const textSecondary = 'hsl(var(--muted-foreground))';
const cyan = 'hsl(var(--primary))';

const AchievementBadges: React.FC = () => {
  const { badges } = useGamificationStore();
  const [selected, setSelected] = useState<Badge | null>(null);
  const unlocked = badges.filter((b) => b.unlocked).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: textSecondary }}>
          Achievements
        </h3>
        <span className="text-[10px]" style={{ color: textSecondary }}>{unlocked}/{badges.length} unlocked</span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {badges.map((badge) => (
          <motion.button
            key={badge.id}
            whileTap={badge.unlocked ? { scale: 0.93 } : undefined}
            onClick={() => badge.unlocked && setSelected(selected?.id === badge.id ? null : badge)}
            className="rounded-xl p-3 flex flex-col items-center gap-1.5 transition-all"
            style={{
              backgroundColor: badge.unlocked ? cardBg : lockedBg,
              opacity: badge.unlocked ? 1 : 0.4,
              cursor: badge.unlocked ? 'pointer' : 'default',
              boxShadow: selected?.id === badge.id
                ? `0 0 0 1px ${cyan}50, 0 0 8px ${cyan}20`
                : badge.unlocked
                  ? '0 0 8px hsla(191, 100%, 50%, 0.1)'
                  : 'none',
            }}
          >
            <span className={`text-2xl ${badge.unlocked ? '' : 'grayscale'}`}>
              {badge.icon}
            </span>
            <span
              className="text-[9px] font-semibold text-center leading-tight"
              style={{ color: badge.unlocked ? textPrimary : textSecondary }}
            >
              {badge.name}
            </span>
          </motion.button>
        ))}
      </div>

      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-xl p-3 overflow-hidden"
            style={{ backgroundColor: cardBg }}
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl">{selected.icon}</span>
              <div>
                <div className="text-sm font-semibold" style={{ color: textPrimary }}>{selected.name}</div>
                <div className="text-[10px] mt-0.5" style={{ color: textSecondary }}>{selected.description}</div>
                {selected.unlockedAt && (
                  <div className="text-[9px] mt-1" style={{ color: cyan }}>
                    Earned {selected.unlockedAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AchievementBadges;
