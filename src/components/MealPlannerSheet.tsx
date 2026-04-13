import React, { useState } from 'react';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import { X, Sparkles, Star, MapPin, Clock, UtensilsCrossed, Check, Bell, Footprints, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { useCalendarStore } from '@/store/useCalendarStore';
import {
  useMealStore,
  MealPlan,
  MealLocation,
  MealRecommendation,
  mealTypeConfig,
  mealLocations,
  generateMealRecommendations,
  DietaryPref,
} from '@/store/useMealStore';
import { formatTime } from '@/lib/data';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Step = 'recommend' | 'location' | 'settings';
const STEPS: Step[] = ['recommend', 'location', 'settings'];
const STEP_LABELS = ['Meal', 'Location', 'Settings'];

const dietaryOptions: { id: DietaryPref; label: string; emoji: string }[] = [
  { id: 'vegetarian', label: 'Vegetarian', emoji: '🥬' },
  { id: 'vegan', label: 'Vegan', emoji: '🌱' },
  { id: 'gluten-free', label: 'Gluten-Free', emoji: '🌾' },
  { id: 'fast', label: 'Fast', emoji: '⚡' },
];

const MealPlannerSheet: React.FC<Props> = ({ open, onClose }) => {
  const { addEvent } = useCalendarStore();
  const { addMealPlan, dietaryPrefs, toggleDietaryPref, mealReminderMin, setMealReminderMin, hydrationReminder, setHydrationReminder } = useMealStore();

  const [step, setStep] = useState<Step>('recommend');
  const [direction, setDirection] = useState(1);
  const [selectedRec, setSelectedRec] = useState<MealRecommendation | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);
  const [addToCalendar, setAddToCalendar] = useState(true);

  const recommendations = generateMealRecommendations();

  const filteredLocations = (locs: MealLocation[]) => {
    if (dietaryPrefs.length === 0) return locs;
    return locs.filter((l) => dietaryPrefs.some((p) => l.tags.includes(p)));
  };

  const goTo = (next: Step) => {
    setDirection(STEPS.indexOf(next) > STEPS.indexOf(step) ? 1 : -1);
    setStep(next);
  };

  const reset = () => {
    setStep('recommend');
    setDirection(1);
    setSelectedRec(null);
    setSelectedLocation(null);
    setAddToCalendar(true);
  };

  const handleCreate = () => {
    if (!selectedRec) return;
    const loc = mealLocations.find((l) => l.id === selectedLocation);

    const plan: MealPlan = {
      id: `meal-${Date.now()}`,
      mealType: selectedRec.mealType,
      dayOfWeek: 0,
      startHour: selectedRec.startHour,
      startMin: selectedRec.startMin,
      endHour: selectedRec.endHour,
      endMin: selectedRec.endMin,
      location: loc?.name,
      completed: false,
      context: selectedRec.context,
    };

    addMealPlan(plan);

    if (addToCalendar) {
      addEvent({
        id: plan.id,
        title: `${mealTypeConfig[selectedRec.mealType].emoji} ${mealTypeConfig[selectedRec.mealType].label}`,
        startHour: selectedRec.startHour,
        startMin: selectedRec.startMin,
        endHour: selectedRec.endHour,
        endMin: selectedRec.endMin,
        type: 'meal',
        location: loc?.name,
        aiGenerated: true,
        aiNote: selectedRec.context,
      });
    }

    reset();
    onClose();
  };

  const handleDrag = (_: any, info: PanInfo) => {
    if (info.offset.y > 100) { reset(); onClose(); }
  };

  const currentStepIdx = STEPS.indexOf(step);

  const stepVariants = {
    enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 40 : -40 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -40 : 40 }),
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-[4px] z-50"
            onClick={() => { reset(); onClose(); }}
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDrag}
            className="fixed bottom-0 left-0 right-0 z-50 max-w-md mx-auto touch-none"
          >
            <div className="bg-popover rounded-t-3xl p-5 pb-8 shadow-xl max-h-[88vh] overflow-y-auto">
              {/* Drag handle */}
              <div className="flex justify-center mb-3">
                <div className="w-10 h-1 rounded-full bg-border" />
              </div>

              {/* Header */}
              <div className="flex justify-between items-center mb-4">
                <div className="flex-1">
                  <h2 className="text-lg font-bold flex items-center gap-2">
                    <UtensilsCrossed className="w-5 h-5 text-cal-green" />
                    Meal Planner
                  </h2>
                  <div className="flex gap-1.5 mt-2">
                    {STEPS.map((s, i) => (
                      <div key={s} className="flex-1 flex flex-col items-center gap-1">
                        <motion.div
                          animate={{
                            backgroundColor: i <= currentStepIdx
                              ? 'hsl(var(--accent))'
                              : 'hsl(var(--muted))',
                          }}
                          className="h-1.5 w-full rounded-full"
                          transition={{ duration: 0.3 }}
                        />
                        <span className={cn(
                          'text-[8px] font-medium',
                          i <= currentStepIdx ? 'text-accent' : 'text-muted-foreground'
                        )}>
                          {STEP_LABELS[i]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <button onClick={() => { reset(); onClose(); }} className="p-1.5 text-muted-foreground hover:text-foreground ml-3">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={step}
                  custom={direction}
                  variants={stepVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.2, ease: 'easeInOut' }}
                >
                  {/* Step 1: Recommendations */}
                  {step === 'recommend' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Sparkles className="w-4 h-4 text-accent" />
                        <span className="text-sm font-semibold">Meal Break Recommendations</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground -mt-2">
                        AI-suggested meals based on your schedule gaps
                      </p>

                      {/* Dietary filter pills */}
                      <div className="flex gap-1.5 flex-wrap">
                        {dietaryOptions.map((d) => (
                          <motion.button
                            key={d.id}
                            whileTap={{ scale: 0.93 }}
                            onClick={() => toggleDietaryPref(d.id)}
                            className={cn(
                              'text-[10px] font-medium px-2.5 py-1.5 rounded-full transition-all border',
                              dietaryPrefs.includes(d.id)
                                ? 'bg-accent/10 border-accent/30 text-accent'
                                : 'bg-muted/50 border-border/50 text-muted-foreground'
                            )}
                          >
                            {d.emoji} {d.label}
                          </motion.button>
                        ))}
                      </div>

                      {recommendations.map((rec, i) => {
                        const config = mealTypeConfig[rec.mealType];
                        const isSelected = selectedRec?.id === rec.id;
                        return (
                          <motion.button
                            key={rec.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.08 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => setSelectedRec(rec)}
                            className={cn(
                              'w-full ios-card p-4 text-left transition-all',
                              isSelected ? 'ring-2 ring-accent bg-accent/5 shadow-md' : 'hover:bg-muted/50'
                            )}
                          >
                            <div className="flex items-start gap-3">
                              <div className={`w-10 h-10 rounded-xl ${config.bgColor} flex items-center justify-center text-lg shrink-0`}>
                                {config.emoji}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold">{config.label}</span>
                                  <span className="text-[10px] text-muted-foreground">
                                    {formatTime(rec.startHour, rec.startMin)} – {formatTime(rec.endHour, rec.endMin)}
                                  </span>
                                </div>
                                <div className="text-[10px] text-accent mt-0.5 font-medium">{rec.context}</div>
                                <div className="flex items-center gap-1 mt-1.5 text-[9px] text-muted-foreground">
                                  <MapPin className="w-2.5 h-2.5" />
                                  {filteredLocations(rec.locations).length} location{filteredLocations(rec.locations).length !== 1 ? 's' : ''} available
                                </div>
                              </div>
                              {isSelected && (
                                <motion.div
                                  initial={{ scale: 0, rotate: -90 }}
                                  animate={{ scale: 1, rotate: 0 }}
                                  className="w-6 h-6 rounded-full bg-accent flex items-center justify-center shrink-0"
                                >
                                  <Check className="w-3.5 h-3.5 text-accent-foreground" />
                                </motion.div>
                              )}
                            </div>
                          </motion.button>
                        );
                      })}

                      <motion.div whileTap={{ scale: 0.98 }}>
                        <Button
                          onClick={() => goTo('location')}
                          disabled={!selectedRec}
                          className="w-full h-12 rounded-xl text-base font-semibold bg-accent hover:bg-accent/90"
                        >
                          Choose Location <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </motion.div>
                    </div>
                  )}

                  {/* Step 2: Location */}
                  {step === 'location' && selectedRec && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <MapPin className="w-4 h-4 text-accent" />
                        <span className="text-sm font-semibold">Where to eat?</span>
                      </div>

                      {filteredLocations(selectedRec.locations).length === 0 ? (
                        <div className="ios-card p-4 text-center">
                          <p className="text-sm text-muted-foreground">No locations match your dietary preferences</p>
                          <Button size="sm" variant="outline" onClick={() => goTo('recommend')} className="mt-2 rounded-xl">
                            Adjust Filters
                          </Button>
                        </div>
                      ) : (
                        filteredLocations(selectedRec.locations)
                          .sort((a, b) => (b.recommended ? 1 : 0) - (a.recommended ? 1 : 0))
                          .map((loc, i) => (
                            <motion.button
                              key={loc.id}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: i * 0.07 }}
                              whileTap={{ scale: 0.97 }}
                              onClick={() => setSelectedLocation(loc.id)}
                              className={cn(
                                'w-full ios-card p-4 text-left transition-all',
                                selectedLocation === loc.id
                                  ? 'ring-2 ring-accent bg-accent/5 shadow-md'
                                  : 'hover:bg-muted/50'
                              )}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-semibold">{loc.name}</span>
                                    {loc.recommended && (
                                      <span className="flex items-center gap-0.5 text-[9px] font-bold text-accent bg-accent/10 px-1.5 py-0.5 rounded-full">
                                        <Star className="w-2.5 h-2.5 fill-current" /> Recommended
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3 mt-1.5">
                                    <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                      <Footprints className="w-3 h-3" /> {loc.walkMinutes} min walk
                                    </span>
                                    <span className="text-[10px] text-cal-orange font-medium">
                                      ⭐ {loc.rating}
                                    </span>
                                  </div>
                                  <div className="flex gap-1 mt-1.5">
                                    {loc.tags.map((t) => (
                                      <span key={t} className={cn(
                                        'text-[8px] px-1.5 py-0.5 rounded-full font-medium',
                                        dietaryPrefs.includes(t) ? 'bg-accent/10 text-accent' : 'bg-muted text-muted-foreground'
                                      )}>
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                {selectedLocation === loc.id && (
                                  <motion.div
                                    initial={{ scale: 0, rotate: -90 }}
                                    animate={{ scale: 1, rotate: 0 }}
                                    className="w-6 h-6 rounded-full bg-accent flex items-center justify-center shrink-0 ml-2"
                                  >
                                    <Check className="w-3.5 h-3.5 text-accent-foreground" />
                                  </motion.div>
                                )}
                              </div>
                            </motion.button>
                          ))
                      )}

                      {/* Add to calendar toggle */}
                      <div className="ios-card p-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm font-medium">Add to calendar</span>
                        </div>
                        <Switch checked={addToCalendar} onCheckedChange={setAddToCalendar} />
                      </div>

                      <div className="flex gap-2 pt-1">
                        <Button variant="outline" onClick={() => goTo('recommend')} className="flex-1 h-11 rounded-xl">
                          Back
                        </Button>
                        <motion.div whileTap={{ scale: 0.98 }} className="flex-1">
                          <Button
                            onClick={() => goTo('settings')}
                            className="w-full h-11 rounded-xl font-semibold bg-accent hover:bg-accent/90"
                          >
                            Reminders <ArrowRight className="w-4 h-4 ml-1" />
                          </Button>
                        </motion.div>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Reminder settings + confirm */}
                  {step === 'settings' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Bell className="w-4 h-4 text-accent" />
                        <span className="text-sm font-semibold">Meal Reminders</span>
                      </div>

                      {/* Notification preview */}
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="ios-card p-4 bg-accent/5"
                      >
                        <div className="text-[10px] text-muted-foreground mb-1">PREVIEW</div>
                        <div className="flex items-start gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-accent/15 flex items-center justify-center text-sm">
                            🍴
                          </div>
                          <div className="flex-1">
                            <div className="text-xs font-semibold">Time for {selectedRec ? mealTypeConfig[selectedRec.mealType].label.toLowerCase() : 'lunch'}!</div>
                            <div className="text-[10px] text-muted-foreground mt-0.5">
                              Suggested: {mealLocations.find(l => l.id === selectedLocation)?.name || 'Student Union'} ({mealLocations.find(l => l.id === selectedLocation)?.walkMinutes || 5} min walk)
                            </div>
                          </div>
                        </div>
                      </motion.div>

                      {/* Reminder timing */}
                      <div className="ios-card p-3.5">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Remind me before</span>
                          <span className="text-xs font-bold text-accent">{mealReminderMin} min</span>
                        </div>
                        <div className="flex gap-1.5">
                          {[5, 10, 15, 30].map((min) => (
                            <motion.button
                              key={min}
                              whileTap={{ scale: 0.93 }}
                              onClick={() => setMealReminderMin(min)}
                              className={cn(
                                'flex-1 py-2 rounded-xl text-xs font-medium transition-all',
                                mealReminderMin === min
                                  ? 'bg-accent text-accent-foreground shadow-sm'
                                  : 'bg-muted text-muted-foreground'
                              )}
                            >
                              {min}m
                            </motion.button>
                          ))}
                        </div>
                      </div>

                      {/* Hydration */}
                      <div className="ios-card p-3.5 flex items-center justify-between">
                        <div>
                          <div className="text-sm font-medium">💧 Hydration reminders</div>
                          <div className="text-[10px] text-muted-foreground">Remind me to drink water hourly</div>
                        </div>
                        <Switch checked={hydrationReminder} onCheckedChange={setHydrationReminder} />
                      </div>

                      <div className="flex gap-2 pt-1">
                        <Button variant="outline" onClick={() => goTo('location')} className="flex-1 h-11 rounded-xl">
                          Back
                        </Button>
                        <motion.div whileTap={{ scale: 0.97 }} className="flex-1">
                          <Button
                            onClick={handleCreate}
                            className="w-full h-12 rounded-xl text-base font-semibold bg-accent hover:bg-accent/90"
                          >
                            <UtensilsCrossed className="w-4 h-4 mr-2" /> Schedule Meal
                          </Button>
                        </motion.div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default MealPlannerSheet;
