import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { UtensilsCrossed, CheckCircle2, Circle, Droplets, Sparkles, ChevronRight, Clock } from 'lucide-react';
import { useMealStore, mealTypeConfig, MealPlan, DietaryPref } from '@/store/useMealStore';
import { formatTime } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const containerVariants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.06 } },
};
const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, damping: 20, stiffness: 260 } },
};

const MealDashboard: React.FC<{ onPlanNew: () => void }> = ({ onPlanNew }) => {
  const { mealPlans, toggleMealComplete, dietaryPrefs, toggleDietaryPref, hydrationReminder, setHydrationReminder } = useMealStore();
  const [selectedDay, setSelectedDay] = useState(0);

  // Today's meals
  const todayMeals = mealPlans.filter((m) => m.dayOfWeek === 0);
  const todayCompleted = todayMeals.filter((m) => m.completed).length;
  const todayTotal = todayMeals.length;

  // Meals for selected day in weekly view
  const dayMeals = mealPlans.filter((m) => m.dayOfWeek === selectedDay);

  // Count meals per day for weekly mini-calendar
  const mealsByDay = DAYS.map((_, i) => mealPlans.filter((m) => m.dayOfWeek === i));

  const dietaryOptions: { id: DietaryPref; label: string; emoji: string }[] = [
    { id: 'vegetarian', label: 'Vegetarian', emoji: '🥬' },
    { id: 'vegan', label: 'Vegan', emoji: '🌱' },
    { id: 'gluten-free', label: 'Gluten-Free', emoji: '🌾' },
    { id: 'fast', label: 'Fast', emoji: '⚡' },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-3"
    >
      {/* Today's Nutrition Goals */}
      <motion.div variants={itemVariants} className="ios-card p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold">Today's Meals</span>
          <span className="text-xs text-muted-foreground">{todayCompleted}/{todayTotal} completed</span>
        </div>
        <div className="flex gap-2">
          {todayMeals.length === 0 ? (
            <div className="flex-1 text-center py-3">
              <p className="text-xs text-muted-foreground">No meals planned for today</p>
            </div>
          ) : (
            todayMeals.map((meal, i) => {
              const config = mealTypeConfig[meal.mealType];
              return (
                <motion.button
                  key={meal.id}
                  whileTap={{ scale: 0.93 }}
                  onClick={() => toggleMealComplete(meal.id)}
                  className={cn(
                    'flex-1 ios-card p-3 text-center transition-all',
                    meal.completed ? 'bg-accent/5 border-accent/20' : ''
                  )}
                >
                  <div className="text-xl mb-1">{config.emoji}</div>
                  <div className="text-[10px] font-semibold">{config.label}</div>
                  <div className="text-[9px] text-muted-foreground">
                    {formatTime(meal.startHour, meal.startMin)}
                  </div>
                  {meal.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-accent mx-auto mt-1.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-muted-foreground mx-auto mt-1.5" />
                  )}
                </motion.button>
              );
            })
          )}
        </div>
        {/* Hydration */}
        <div className="mt-3 pt-3 border-t border-border/50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Droplets className="w-4 h-4 text-primary" />
            <span className="text-xs font-medium">Hydration reminders</span>
          </div>
          <Switch checked={hydrationReminder} onCheckedChange={setHydrationReminder} />
        </div>
      </motion.div>

      {/* Weekly Mini Calendar */}
      <motion.div variants={itemVariants} className="ios-card p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold">Weekly Meal Schedule</span>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button size="sm" variant="outline" className="h-7 text-[10px] rounded-lg" onClick={onPlanNew}>
              <Sparkles className="w-3 h-3 mr-1" /> Plan Meal
            </Button>
          </motion.div>
        </div>

        {/* Day selector */}
        <div className="flex gap-1 mb-3">
          {DAYS.map((day, i) => {
            const count = mealsByDay[i].length;
            const allDone = mealsByDay[i].every((m) => m.completed) && count > 0;
            return (
              <motion.button
                key={day}
                whileTap={{ scale: 0.9 }}
                onClick={() => setSelectedDay(i)}
                className={cn(
                  'flex-1 py-2 rounded-xl text-center transition-all relative',
                  selectedDay === i ? 'bg-accent text-accent-foreground shadow-sm' : 'bg-muted/50'
                )}
              >
                <div className="text-[9px] font-bold">{day}</div>
                <div className="flex justify-center gap-0.5 mt-1">
                  {mealsByDay[i].map((m) => (
                    <div
                      key={m.id}
                      className={cn(
                        'w-1.5 h-1.5 rounded-full',
                        m.completed ? 'bg-accent' :
                        m.mealType === 'breakfast' ? 'bg-accent/40' :
                        m.mealType === 'lunch' ? 'bg-cal-green' :
                        'bg-cal-purple'
                      )}
                    />
                  ))}
                  {count === 0 && <div className="w-1.5 h-1.5 rounded-full bg-border" />}
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Selected day meals */}
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedDay}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            className="space-y-2"
          >
            {dayMeals.length === 0 ? (
              <div className="text-center py-4">
                <UtensilsCrossed className="w-6 h-6 text-muted-foreground mx-auto mb-1" />
                <p className="text-xs text-muted-foreground">No meals planned for {DAYS[selectedDay]}</p>
              </div>
            ) : (
              dayMeals.map((meal) => {
                const config = mealTypeConfig[meal.mealType];
                return (
                  <motion.button
                    key={meal.id}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => toggleMealComplete(meal.id)}
                    className="flex items-center gap-3 w-full p-2.5 rounded-xl hover:bg-muted/50 transition-all"
                  >
                    <div className={`w-9 h-9 rounded-xl ${config.bgColor} flex items-center justify-center text-sm`}>
                      {config.emoji}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className={cn('text-xs font-semibold', meal.completed && 'line-through text-muted-foreground')}>
                        {config.label}
                      </div>
                      <div className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {formatTime(meal.startHour, meal.startMin)} – {formatTime(meal.endHour, meal.endMin)}
                        {meal.location && ` • ${meal.location}`}
                      </div>
                    </div>
                    <motion.div animate={meal.completed ? { scale: [1, 1.2, 1] } : {}} transition={{ duration: 0.3 }}>
                      {meal.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-accent" />
                      ) : (
                        <Circle className="w-5 h-5 text-muted-foreground" />
                      )}
                    </motion.div>
                  </motion.button>
                );
              })
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      {/* Dietary Preferences */}
      <motion.div variants={itemVariants} className="ios-card p-4">
        <span className="text-sm font-semibold">Dietary Preferences</span>
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {dietaryOptions.map((d) => (
            <motion.button
              key={d.id}
              whileTap={{ scale: 0.93 }}
              onClick={() => toggleDietaryPref(d.id)}
              className={cn(
                'text-[10px] font-medium px-3 py-2 rounded-xl transition-all border',
                dietaryPrefs.includes(d.id)
                  ? 'bg-accent/10 border-accent/30 text-accent'
                  : 'bg-muted/50 border-border/50 text-muted-foreground'
              )}
            >
              {d.emoji} {d.label}
            </motion.button>
          ))}
        </div>
        <p className="text-[9px] text-muted-foreground mt-2">
          Filters affect restaurant and meal recommendations
        </p>
      </motion.div>
    </motion.div>
  );
};

export default MealDashboard;
