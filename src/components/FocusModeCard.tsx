import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, X, Play, Pause } from 'lucide-react';
import { CalEvent, formatTime } from '@/lib/data';

interface Props {
  studyBlock: CalEvent;
}

const FocusModeCard: React.FC<Props> = ({ studyBlock }) => {
  const [focusActive, setFocusActive] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const durationMin = (studyBlock.endHour * 60 + studyBlock.endMin) - (studyBlock.startHour * 60 + studyBlock.startMin);
  const totalSeconds = durationMin * 60;
  const progress = Math.min(elapsed / totalSeconds, 1);

  useEffect(() => {
    if (focusActive && !paused) {
      intervalRef.current = setInterval(() => {
        setElapsed((e) => e + 1);
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [focusActive, paused]);

  const formatElapsed = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // Progress ring
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  if (focusActive) {
    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-center justify-center"
          style={{ backgroundColor: 'hsl(var(--background) / 0.95)' }}
        >
          <div className="flex flex-col items-center gap-6">
            {/* Orange progress ring */}
            <div className="relative">
              <svg width="120" height="120" viewBox="0 0 100 100" className="-rotate-90">
                <circle
                  cx="50" cy="50" r={radius}
                  fill="none"
                  stroke="hsl(var(--card))"
                  strokeWidth="6"
                />
                <circle
                  cx="50" cy="50" r={radius}
                  fill="none"
                  stroke="hsl(var(--cal-orange))"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{
                    filter: 'drop-shadow(0 0 8px hsl(var(--cal-orange) / 0.6))',
                    transition: 'stroke-dashoffset 1s linear',
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-foreground">{formatElapsed(elapsed)}</span>
                <span className="text-[10px] text-muted-foreground">/ {durationMin}min</span>
              </div>
            </div>

            <div className="text-center">
              <h3 className="text-lg font-bold text-foreground">{studyBlock.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">Focus Mode Active</p>
            </div>

            <div className="flex gap-3">
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setPaused(!paused)}
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
              >
                {paused ? <Play className="w-5 h-5 text-foreground" /> : <Pause className="w-5 h-5 text-foreground" />}
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => { setFocusActive(false); setElapsed(0); setPaused(false); }}
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
              >
                <X className="w-5 h-5 text-destructive" />
              </motion.button>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="mb-3 p-4 rounded-xl"
      style={{
        backgroundColor: 'hsl(var(--card))',
        borderLeft: '3px solid hsl(var(--cal-orange))',
      }}
    >
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            backgroundColor: 'hsl(var(--cal-orange) / 0.15)',
            color: 'hsl(var(--cal-orange))',
          }}
        >
          <BookOpen className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold text-foreground">Enter Focus Mode?</div>
          <div className="text-[10px] text-muted-foreground">
            {studyBlock.title} • {durationMin}min block detected
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={() => setFocusActive(true)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold active:scale-95 transition-transform"
          style={{
            backgroundColor: 'hsl(var(--cal-orange) / 0.15)',
            color: 'hsl(var(--cal-orange))',
            border: '1px solid hsl(var(--cal-orange) / 0.3)',
          }}
        >
          Start
        </motion.button>
      </div>
    </motion.div>
  );
};

export default FocusModeCard;
