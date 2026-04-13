import React from 'react';
import { motion } from 'framer-motion';

const HOUR_HEIGHT = 64;

const skeletonBlocks = [
  { top: 1 * HOUR_HEIGHT + 10, height: HOUR_HEIGHT * 1.5 },
  { top: 3 * HOUR_HEIGHT + 20, height: HOUR_HEIGHT * 0.8 },
  { top: 5 * HOUR_HEIGHT, height: HOUR_HEIGHT * 2 },
  { top: 8 * HOUR_HEIGHT + 10, height: HOUR_HEIGHT },
];

const TimelineSkeleton: React.FC = () => (
  <>
    {skeletonBlocks.map((block, i) => (
      <motion.div
        key={i}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ delay: i * 0.05 }}
        className="absolute left-14 right-3 rounded-xl shimmer"
        style={{
          top: block.top,
          height: block.height,
          backgroundColor: 'hsl(var(--muted))',
        }}
      >
        <div className="p-3 space-y-2">
          <div className="h-3 w-24 rounded bg-muted-foreground/10" />
          <div className="h-2 w-16 rounded bg-muted-foreground/8" />
        </div>
      </motion.div>
    ))}
  </>
);

export default TimelineSkeleton;
