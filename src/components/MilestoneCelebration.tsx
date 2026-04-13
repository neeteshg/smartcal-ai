import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGamificationStore } from '@/store/useGamificationStore';

const NEON_COLORS = [
  'hsl(var(--primary))',   // cyan
  'hsl(276, 100%, 69%)',   // purple
  'hsl(32, 100%, 50%)',    // orange
  'hsl(155, 100%, 50%)',   // mint
  'hsl(51, 100%, 62%)',    // yellow
  'hsl(350, 100%, 62%)',   // red
];

interface Particle {
  id: number;
  x: number;
  y: number;
  color: string;
  size: number;
  angle: number;
  speed: number;
  shape: 'circle' | 'rect' | 'star';
}

const MilestoneCelebration: React.FC = () => {
  const { celebratingMilestone, setCelebrating } = useGamificationStore();
  const [particles, setParticles] = useState<Particle[]>([]);

  useEffect(() => {
    if (!celebratingMilestone) return;
    const shapes: Particle['shape'][] = ['circle', 'rect', 'star'];
    const newParticles: Particle[] = Array.from({ length: 50 }, (_, i) => ({
      id: i,
      x: 50 + (Math.random() - 0.5) * 30,
      y: 45,
      color: NEON_COLORS[Math.floor(Math.random() * NEON_COLORS.length)],
      size: 3 + Math.random() * 8,
      angle: Math.random() * 360,
      speed: 3 + Math.random() * 6,
      shape: shapes[Math.floor(Math.random() * shapes.length)],
    }));
    setParticles(newParticles);
    const t = setTimeout(() => setCelebrating(null), 3500);
    return () => clearTimeout(t);
  }, [celebratingMilestone, setCelebrating]);

  return (
    <AnimatePresence>
      {celebratingMilestone && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={() => setCelebrating(null)}
          className="fixed inset-0 z-[100] flex items-center justify-center"
          style={{ backgroundColor: 'hsla(225, 27%, 6%, 0.85)', backdropFilter: 'blur(8px)' }}
        >
          {/* Neon confetti burst */}
          {particles.map((p) => {
            const rad = (p.angle * Math.PI) / 180;
            const endX = p.x + Math.cos(rad) * p.speed * 22;
            const endY = p.y + Math.sin(rad) * p.speed * 18 + 20;
            return (
              <motion.div
                key={p.id}
                className="absolute"
                style={{
                  width: p.size,
                  height: p.shape === 'rect' ? p.size * 0.4 : p.size,
                  backgroundColor: p.color,
                  borderRadius: p.shape === 'circle' ? '50%' : p.shape === 'rect' ? '2px' : '1px',
                  boxShadow: `0 0 8px ${p.color}, 0 0 16px ${p.color}`,
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                }}
                animate={{
                  left: `${endX}%`,
                  top: `${endY}%`,
                  opacity: [0, 1, 1, 0],
                  scale: [0, 1.2, 1, 0.3],
                  rotate: [0, p.angle * 2],
                }}
                transition={{ duration: 1.8 + Math.random() * 0.5, ease: 'easeOut' }}
              />
            );
          })}

          {/* Celebration content */}
          <motion.div
            initial={{ scale: 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.3, opacity: 0 }}
            transition={{ type: 'spring', damping: 12, stiffness: 200 }}
            className="text-center z-10"
          >
            {/* Neon ring pulse */}
            <motion.div
              className="w-28 h-28 mx-auto mb-4 rounded-full flex items-center justify-center relative"
              animate={{ boxShadow: [
                '0 0 0px hsl(191 100% 50% / 0)',
                '0 0 40px hsl(191 100% 50% / 0.4)',
                '0 0 0px hsl(191 100% 50% / 0)',
              ]}}
              transition={{ repeat: 3, duration: 0.8 }}
            >
              <motion.div
                animate={{ rotate: [0, -15, 15, -10, 0] }}
                transition={{ repeat: 2, duration: 0.5 }}
                className="text-6xl"
              >
                🎉
              </motion.div>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl font-bold text-foreground mb-2"
              style={{ textShadow: '0 0 20px hsl(191 100% 50% / 0.3)' }}
            >
              {celebratingMilestone}-Day Streak! 🔥
            </motion.h2>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-sm text-muted-foreground"
            >
              Keep the momentum going!
            </motion.p>

            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              onClick={() => setCelebrating(null)}
              className="mt-6 px-6 py-2.5 rounded-xl text-sm font-semibold text-primary-foreground bg-primary neon-btn"
            >
              Continue
            </motion.button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default MilestoneCelebration;
