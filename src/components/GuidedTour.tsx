import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle, X } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';

interface TourStep {
  title: string;
  description: string;
  tab: string;
  spotlightSelector: string;
  dateOffset?: number;
}

const tourSteps: TourStep[] = [
  {
    title: 'Your Day at a Glance',
    description: 'See your full MBA schedule with color-coded classes, AI-scheduled study blocks, travel buffers, and meals — all on one dark, distraction-free timeline.',
    tab: 'day',
    spotlightSelector: '[class*="overflow-y-auto"]',
    dateOffset: 0,
  },
  {
    title: 'AI-Powered Suggestions',
    description: 'SmartCal\'s AI auto-schedules case prep during your peak focus hours (2-5 PM), adds travel buffers between buildings, and plans meals near your next class.',
    tab: 'day',
    spotlightSelector: '[class*="cal-event-study"], [class*="ai-tier-3"]',
    dateOffset: 0,
  },
  {
    title: 'Task Management',
    description: 'Track assignments like your Netflix Case Write-Up (1/3 sections done) and DCF Valuation Model (2/4 tabs complete) with priority markers and progress bars.',
    tab: 'day',
    spotlightSelector: '[class*="task-drawer-handle"], [data-tour="task-panel"]',
    dateOffset: 0,
  },
  {
    title: 'Week Overview',
    description: 'Seamlessly switch to Week View to see your entire schedule at once. Notice the smooth Day ↔ Week transition — try it yourself!',
    tab: 'week',
    spotlightSelector: '[data-tour="view-toggle"]',
  },
  {
    title: 'Insights & Analytics',
    description: 'Health score 7.5/10, peak productivity 2-5 PM, study time +3 hrs vs last week. Data-driven insights to optimize your MBA workload.',
    tab: 'insights',
    spotlightSelector: '[data-tour="health-score"], [class*="ios-card"]',
  },
  {
    title: 'Conflict Resolution',
    description: 'Tuesday: Case Study Group (2-3 PM) overlaps TA Office Hours (2:30-4 PM). AI offers 3 resolution options including rescheduling to 12:45 PM.',
    tab: 'day',
    spotlightSelector: '[class*="conflict-highlight"]',
    dateOffset: 1,
  },
  {
    title: 'Profile & Achievements',
    description: '7-day streak 🔥, 3 badges unlocked, 47h study time tracked. Your gamified academic dashboard keeps you motivated.',
    tab: 'profile',
    spotlightSelector: '[data-tour="streak-badges"], [class*="streak"]',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

const PADDING = 8;

const GuidedTour: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(0);
  const { setActiveTab, setDateOffset } = useCalendarStore();
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const rafRef = useRef<number>(0);

  const currentStep = tourSteps[step];

  // Navigate to the correct tab/date
  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(currentStep.tab);
    if (currentStep.dateOffset !== undefined) {
      setDateOffset(currentStep.dateOffset);
    }
  }, [step, isOpen, currentStep, setActiveTab, setDateOffset]);

  // Find and track the spotlight element
  const updateSpotlight = useCallback(() => {
    if (!isOpen) return;
    const selectors = currentStep.spotlightSelector.split(', ');
    let el: Element | null = null;
    for (const sel of selectors) {
      el = document.querySelector(sel.trim());
      if (el) break;
    }
    if (el) {
      const rect = el.getBoundingClientRect();
      setSpotlight({
        top: rect.top - PADDING,
        left: rect.left - PADDING,
        width: rect.width + PADDING * 2,
        height: rect.height + PADDING * 2,
      });
    } else {
      setSpotlight(null);
    }
  }, [isOpen, currentStep]);

  useEffect(() => {
    if (!isOpen) return;
    // Delay to let tab switch render
    const timeout = setTimeout(() => {
      updateSpotlight();
    }, 400);
    return () => clearTimeout(timeout);
  }, [isOpen, step, updateSpotlight]);

  // Re-measure on scroll/resize
  useEffect(() => {
    if (!isOpen) return;
    const handler = () => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(updateSpotlight);
    };
    window.addEventListener('resize', handler);
    window.addEventListener('scroll', handler, true);
    return () => {
      window.removeEventListener('resize', handler);
      window.removeEventListener('scroll', handler, true);
      cancelAnimationFrame(rafRef.current);
    };
  }, [isOpen, updateSpotlight]);

  const handleNext = () => {
    if (step < tourSteps.length - 1) {
      setStep(step + 1);
    } else {
      closeTour();
    }
  };

  const closeTour = () => {
    setIsOpen(false);
    setStep(0);
    setActiveTab('day');
    setDateOffset(0);
  };

  // Smart card positioning: if spotlight is in top half → card below, otherwise above
  const getCardStyle = (): React.CSSProperties => {
    if (!spotlight) {
      return { bottom: 32, left: '50%', transform: 'translateX(-50%)' };
    }
    const viewH = window.innerHeight;
    const spotMidY = spotlight.top + spotlight.height / 2;
    const inTopHalf = spotMidY < viewH / 2;

    // Horizontal: center card, constrained to viewport
    const cardWidth = Math.min(400, window.innerWidth - 32);
    let cardLeft = spotlight.left + spotlight.width / 2 - cardWidth / 2;
    cardLeft = Math.max(16, Math.min(cardLeft, window.innerWidth - cardWidth - 16));

    if (inTopHalf) {
      return {
        position: 'fixed',
        top: Math.min(spotlight.top + spotlight.height + 16, viewH - 220),
        left: cardLeft,
        width: cardWidth,
      };
    } else {
      return {
        position: 'fixed',
        bottom: Math.max(viewH - spotlight.top + 16, 32),
        left: cardLeft,
        width: cardWidth,
      };
    }
  };

  // Build clip-path for the overlay with a cutout
  const getClipPath = (): string => {
    if (!spotlight) return 'none';
    const { top, left, width, height } = spotlight;
    const r = 12; // border radius
    // Polygon with a rectangular hole (rounded via inset in a separate element)
    // Use polygon to cut a rectangle from the full-screen overlay
    return `polygon(
      0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%,
      ${left}px ${top + r}px,
      ${left + r}px ${top}px,
      ${left + width - r}px ${top}px,
      ${left + width}px ${top + r}px,
      ${left + width}px ${top + height - r}px,
      ${left + width - r}px ${top + height}px,
      ${left + r}px ${top + height}px,
      ${left}px ${top + height - r}px,
      ${left}px ${top + r}px
    )`;
  };

  return (
    <>
      {/* Floating ? button */}
      {!isOpen && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 1.5, type: 'spring', damping: 15 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsOpen(true)}
          className="fixed bottom-24 left-5 z-[60] w-12 h-12 rounded-full flex items-center justify-center"
          style={{
            backgroundColor: 'hsl(var(--card))',
            boxShadow: '0 0 0 2px hsl(191 100% 50% / 0.4), 0 0 20px hsl(var(--primary) / 0.15), 0 4px 12px rgba(0,0,0,0.4)',
          }}
        >
          <HelpCircle className="w-5 h-5" style={{ color: 'hsl(var(--primary))' }} />
        </motion.button>
      )}

      {/* Tour overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Dark overlay with cutout */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 z-[90] pointer-events-auto"
              onClick={closeTour}
              style={{
                backgroundColor: 'rgba(13, 15, 20, 0.85)',
                clipPath: spotlight ? getClipPath() : 'none',
              }}
            />

            {/* Spotlight glow ring */}
            {spotlight && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed z-[91] pointer-events-none"
                style={{
                  top: spotlight.top,
                  left: spotlight.left,
                  width: spotlight.width,
                  height: spotlight.height,
                  borderRadius: 12,
                  border: '2px solid hsl(var(--primary))',
                  boxShadow: '0 0 20px rgba(0, 212, 255, 0.5), inset 0 0 20px rgba(0, 212, 255, 0.08)',
                }}
              />
            )}

            {/* Step indicator dots */}
            <div className="fixed top-8 left-0 right-0 flex justify-center gap-1.5 z-[92]">
              {tourSteps.map((_, i) => (
                <motion.div
                  key={i}
                  className="rounded-full"
                  animate={{
                    width: i === step ? 20 : 6,
                    height: 6,
                    backgroundColor: i === step ? 'hsl(var(--primary))' : i < step ? 'hsl(191 100% 50% / 0.4)' : 'hsl(225 14% 30%)',
                  }}
                  transition={{ type: 'spring', damping: 20 }}
                />
              ))}
            </div>

            {/* Tour card — positioned near the spotlight */}
            <motion.div
              key={step}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ type: 'spring', damping: 22, stiffness: 260 }}
              className="fixed z-[92] rounded-2xl p-5 pointer-events-auto"
              style={{
                ...getCardStyle(),
                backgroundColor: 'hsl(var(--card))',
                boxShadow: '0 0 0 1px hsl(var(--primary) / 0.15), 0 8px 32px rgba(0,0,0,0.5)',
              }}
            >
              {/* Close button */}
              <button
                onClick={closeTour}
                className="absolute top-3 right-3 p-1 rounded-lg"
                style={{ color: 'hsl(var(--muted-foreground))' }}
              >
                <X className="w-4 h-4" />
              </button>

              {/* Step number */}
              <div
                className="text-[10px] font-bold uppercase tracking-widest mb-2"
                style={{ color: 'hsl(var(--primary))' }}
              >
                Step {step + 1} of {tourSteps.length}
              </div>

              {/* Title */}
              <h3
                className="text-lg font-bold mb-1.5"
                style={{ color: 'hsl(var(--foreground))' }}
              >
                {currentStep.title}
              </h3>

              {/* Description */}
              <p
                className="text-sm leading-relaxed mb-5"
                style={{ color: 'hsl(225 14% 65%)' }}
              >
                {currentStep.description}
              </p>

              {/* Actions */}
              <div className="flex items-center justify-between">
                <button
                  onClick={closeTour}
                  className="text-sm font-medium"
                  style={{ color: 'hsl(var(--muted-foreground))' }}
                >
                  Skip Tour
                </button>

                <div className="flex items-center gap-3">
                  {step > 0 && (
                    <button
                      onClick={() => setStep(step - 1)}
                      className="px-4 py-2 rounded-xl text-sm font-semibold"
                      style={{
                        backgroundColor: 'hsl(var(--muted))',
                        color: 'hsl(225 14% 65%)',
                      }}
                    >
                      Back
                    </button>
                  )}
                  <button
                    onClick={handleNext}
                    className="px-6 py-2 rounded-xl text-sm font-bold"
                    style={{
                      backgroundColor: 'hsl(var(--primary))',
                      color: 'hsl(var(--background))',
                    }}
                  >
                    {step === tourSteps.length - 1 ? 'Finish' : 'Next'}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default GuidedTour;
