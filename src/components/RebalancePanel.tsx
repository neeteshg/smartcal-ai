import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Check, Sparkles, ArrowRight } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';
import { formatTime } from '@/lib/data';

interface Props {
  open: boolean;
  onClose: () => void;
}

interface Change {
  id: string;
  label: string;
  from: string;
  to: string;
  selected: boolean;
}

const defaultChanges: Change[] = [
  { id: 'c1', label: 'Move Study: Physics earlier', from: '12:00 – 2:00 PM', to: '10:30 – 12:30 PM', selected: true },
  { id: 'c2', label: 'Add break after Chemistry Lab', from: 'None', to: '11:00 – 11:15 AM', selected: true },
  { id: 'c3', label: 'Shift Office Hours later', from: '2:30 – 3:30 PM', to: '3:00 – 4:00 PM', selected: false },
];

// Mini timeline bar
const MiniTimeline: React.FC<{ label: string; isAfter?: boolean }> = ({ label, isAfter }) => {
  const blocks = isAfter
    ? [
        { left: '5%', width: '12%', color: '--cal-blue' },
        { left: '18%', width: '4%', color: '--cal-purple' },
        { left: '23%', width: '18%', color: '--cal-blue' },
        { left: '42%', width: '8%', color: '--cal-green' },
        { left: '52%', width: '20%', color: '--cal-orange' },
        { left: '73%', width: '4%', color: '--cal-yellow' },
        { left: '80%', width: '12%', color: '--cal-blue' },
      ]
    : [
        { left: '5%', width: '12%', color: '--cal-blue' },
        { left: '18%', width: '4%', color: '--cal-purple' },
        { left: '23%', width: '20%', color: '--cal-blue' },
        { left: '44%', width: '6%', color: '--cal-green' },
        { left: '55%', width: '22%', color: '--cal-orange' },
        { left: '80%', width: '14%', color: '--cal-blue' },
      ];

  return (
    <div className="flex-1">
      <div className="text-[10px] font-medium mb-1.5" style={{ color: isAfter ? 'hsl(var(--primary))' : 'hsl(225 12% 59%)' }}>
        {label}
      </div>
      <div className="relative h-6 rounded-lg overflow-hidden" style={{ backgroundColor: 'hsl(var(--card))' }}>
        {blocks.map((b, i) => (
          <div
            key={i}
            className="absolute top-1 bottom-1 rounded"
            style={{
              left: b.left,
              width: b.width,
              backgroundColor: `hsl(var(${b.color}) / ${isAfter ? 0.5 : 0.2})`,
              boxShadow: isAfter ? `0 0 6px hsl(var(${b.color}) / 0.3)` : 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
};

const RebalancePanel: React.FC<Props> = ({ open, onClose }) => {
  const [changes, setChanges] = useState(defaultChanges);
  const [applied, setApplied] = useState(false);

  const toggleChange = (id: string) => {
    setChanges((prev) =>
      prev.map((c) => (c.id === id ? { ...c, selected: !c.selected } : c))
    );
  };

  const handleAcceptAll = () => {
    setChanges((prev) => prev.map((c) => ({ ...c, selected: true })));
    setApplied(true);
    setTimeout(onClose, 800);
  };

  const handleAcceptSome = () => {
    setApplied(true);
    setTimeout(onClose, 800);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] flex items-end justify-center"
        >
          <div className="absolute inset-0 bg-black/50" onClick={onClose} />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            className="relative w-full max-w-md rounded-t-2xl p-5 pb-8 shadow-xl"
            style={{ backgroundColor: 'hsl(var(--card))' }}
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Rebalance My Day
              </h3>
              <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Before / After timelines */}
            <div className="flex gap-3 mb-5">
              <MiniTimeline label="Before" />
              <div className="flex items-center pt-4">
                <ArrowRight className="w-4 h-4 text-primary" />
              </div>
              <MiniTimeline label="After" isAfter />
            </div>

            {/* Changes list */}
            <div className="space-y-2 mb-5">
              {changes.map((change) => (
                <button
                  key={change.id}
                  onClick={() => toggleChange(change.id)}
                  className="w-full flex items-start gap-3 p-3 rounded-xl text-left transition-colors"
                  style={{ backgroundColor: 'hsl(var(--card))' }}
                >
                  <div
                    className="w-5 h-5 rounded-md mt-0.5 flex items-center justify-center shrink-0 border transition-colors"
                    style={{
                      borderColor: change.selected ? 'hsl(var(--primary))' : 'hsl(var(--border))',
                      backgroundColor: change.selected ? 'hsl(var(--primary) / 0.15)' : 'transparent',
                    }}
                  >
                    {change.selected && <Check className="w-3 h-3 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-foreground flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      {change.label}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      {change.from} → {change.to}
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Action buttons */}
            {applied ? (
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="text-center py-3"
              >
                <div className="text-accent text-sm font-semibold flex items-center justify-center gap-2">
                  <Check className="w-4 h-4" /> Changes applied!
                </div>
              </motion.div>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={handleAcceptAll}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm bg-primary text-primary-foreground active:scale-95 transition-transform neon-btn"
                >
                  Accept All
                </button>
                <button
                  onClick={handleAcceptSome}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm border border-border text-foreground active:scale-95 transition-transform"
                  style={{ backgroundColor: 'hsl(var(--card))' }}
                >
                  Accept Selected
                </button>
                <button
                  onClick={onClose}
                  className="py-3 px-4 rounded-xl font-semibold text-sm text-muted-foreground active:scale-95 transition-transform"
                  style={{ backgroundColor: 'hsl(var(--muted))' }}
                >
                  Cancel
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default RebalancePanel;
