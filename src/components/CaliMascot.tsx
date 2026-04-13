import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGamificationStore } from '@/store/useGamificationStore';
import { weeklyInsights } from '@/lib/data';

type MascotState = 'thriving' | 'active' | 'sleepy' | 'celebrating';

const messages: Record<MascotState, string[]> = {
  thriving: [
    "You're crushing it! 🎉",
    "Peak performance mode! Keep going!",
    "Your schedule is *chef's kiss*",
  ],
  active: [
    "Good progress today! 📖",
    "Stay focused, you've got this!",
    "One task at a time!",
  ],
  sleepy: [
    "Hey! Let's get back on track 💤",
    "I miss scheduling with you...",
    "A small study block can restart momentum!",
  ],
  celebrating: [
    "🎊 MILESTONE! You're amazing!",
    "New achievement unlocked! 🏆",
    "Party time! 🥳",
  ],
};

const glowColors: Record<MascotState, string> = {
  thriving: 'hsl(155, 100%, 50%)',
  active: 'hsl(var(--primary))',
  sleepy: 'hsl(var(--muted-foreground))',
  celebrating: 'hsl(var(--primary))',
};

/* ─── Owl SVG Variants ─── */

const OwlSVG: React.FC<{ state: MascotState }> = ({ state }) => {
  const bodyColor = state === 'sleepy' ? 'hsl(var(--muted-foreground))' : 'hsl(var(--muted-foreground))';
  const eyeOpen = state !== 'sleepy';
  const glowColor = glowColors[state];

  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
      {/* Glow filter */}
      <defs>
        <filter id="owl-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feFlood floodColor={glowColor} floodOpacity="0.5" />
          <feComposite in2="blur" operator="in" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g filter="url(#owl-glow)">
        {/* Body */}
        <ellipse cx="24" cy="28" rx="14" ry="16" fill={bodyColor} opacity="0.9" />
        {/* Belly */}
        <ellipse cx="24" cy="32" rx="8" ry="10" fill="#1A1D26" opacity="0.5" />
        {/* Ears/tufts */}
        <polygon points="12,16 16,8 20,16" fill={bodyColor} opacity="0.8" />
        <polygon points="28,16 32,8 36,16" fill={bodyColor} opacity="0.8" />
        {/* Eyes */}
        <circle cx="19" cy="24" r="5" fill="#1A1D26" />
        <circle cx="29" cy="24" r="5" fill="#1A1D26" />
        {eyeOpen ? (
          <>
            <circle cx="19" cy="24" r="3" fill="#F0F2F5" />
            <circle cx="29" cy="24" r="3" fill="#F0F2F5" />
            <circle cx="20" cy="23" r="1.2" fill={glowColor} />
            <circle cx="30" cy="23" r="1.2" fill={glowColor} />
          </>
        ) : (
          <>
            <line x1="15" y1="24" x2="23" y2="24" stroke="#F0F2F5" strokeWidth="1.5" strokeLinecap="round" />
            <line x1="25" y1="24" x2="33" y2="24" stroke="#F0F2F5" strokeWidth="1.5" strokeLinecap="round" />
          </>
        )}
        {/* Beak */}
        <polygon points="22,28 24,31 26,28" fill="#FF8A00" />
        {/* Feet */}
        <ellipse cx="20" cy="43" rx="4" ry="2" fill={bodyColor} opacity="0.7" />
        <ellipse cx="28" cy="43" rx="4" ry="2" fill={bodyColor} opacity="0.7" />

        {/* State-specific accessories */}
        {state === 'thriving' && (
          <>
            {/* Graduation cap */}
            <rect x="14" y="6" width="20" height="3" rx="1" fill="hsl(var(--accent))" />
            <rect x="20" y="3" width="8" height="6" rx="1" fill="hsl(var(--accent))" />
            <line x1="34" y1="7" x2="36" y2="12" stroke="hsl(var(--accent))" strokeWidth="1.5" />
            <circle cx="36" cy="13" r="1.5" fill="hsl(var(--accent))" />
          </>
        )}
        {state === 'celebrating' && (
          <>
            {/* Party hat */}
            <polygon points="24,2 18,12 30,12" fill="#BF5FFF" />
            <circle cx="24" cy="2" r="2" fill="#FFE03D" />
            <circle cx="20" cy="8" r="1" fill="hsl(var(--primary))" />
            <circle cx="28" cy="8" r="1" fill="hsl(var(--destructive))" />
          </>
        )}
      </g>
    </svg>
  );
};

/* ─── Main Mascot Component ─── */

const CaliMascot: React.FC = () => {
  const { streak, celebratingMilestone } = useGamificationStore();
  const healthScore = weeklyInsights.healthScore;
  const [showTooltip, setShowTooltip] = useState(false);

  let state: MascotState = 'active';
  if (celebratingMilestone) state = 'celebrating';
  else if (streak >= 5 && healthScore >= 8) state = 'thriving';
  else if (streak <= 1 || healthScore < 5) state = 'sleepy';

  const randomMsg = messages[state][Math.floor(Math.random() * messages[state].length)];

  return (
    <div className="fixed bottom-[5.5rem] left-4 z-40">
      <motion.button
        onClick={() => setShowTooltip(!showTooltip)}
        className="relative"
        animate={
          state === 'sleepy'
            ? { y: [0, 2, 0] }
            : state === 'celebrating'
            ? { rotate: [0, -5, 5, -5, 0] }
            : { y: [0, -3, 0] }
        }
        transition={{
          repeat: Infinity,
          duration: state === 'sleepy' ? 4 : state === 'celebrating' ? 0.5 : 2.5,
          ease: 'easeInOut',
        }}
        whileTap={{ scale: 0.9 }}
      >
        <OwlSVG state={state} />
        {/* Sparkle particles for thriving */}
        {state === 'thriving' && (
          <>
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                className="absolute w-1 h-1 rounded-full"
                style={{ backgroundColor: 'hsl(155, 100%, 50%)', top: 4 + i * 8, right: -2 + i * 6 }}
                animate={{ opacity: [0, 1, 0], scale: [0, 1, 0], y: [0, -8, -16] }}
                transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.4 }}
              />
            ))}
          </>
        )}
      </motion.button>

      {/* Tooltip */}
      <AnimatePresence>
        {showTooltip && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.9 }}
            className="absolute bottom-14 left-0 min-w-[180px] px-3 py-2.5 rounded-xl border border-primary/30 text-xs text-foreground"
            style={{ backgroundColor: 'hsl(var(--card))' }}
          >
            <p>{randomMsg}</p>
            <div className="absolute -bottom-1.5 left-5 w-3 h-3 rotate-45 border-r border-b border-primary/30" style={{ backgroundColor: 'hsl(var(--card))' }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default CaliMascot;
