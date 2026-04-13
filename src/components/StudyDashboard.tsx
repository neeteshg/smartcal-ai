import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, CheckCircle2, Circle, Clock, Flame, Sparkles, ChevronRight, Trophy } from 'lucide-react';
import { format, differenceInDays } from 'date-fns';
import { useStudyStore } from '@/store/useStudyStore';
import { useTaskStore } from '@/store/useTaskStore';
import { Button } from '@/components/ui/button';

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, damping: 20, stiffness: 260 } },
};

const StudyDashboard: React.FC<{ onPlanNew: () => void }> = ({ onPlanNew }) => {
  const { assignments, toggleSessionComplete, studyStreak } = useStudyStore();
  const { tasks } = useTaskStore();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const allSessions = assignments.flatMap((a) => a.sessions);
  const completed = allSessions.filter((s) => s.completed).length;
  const pending = allSessions.filter((s) => !s.completed).length;
  const totalHours = assignments.reduce((sum, a) => sum + a.estimatedHours, 0);
  const completedHours = assignments.reduce(
    (sum, a) =>
      sum + (a.sessions.filter((s) => s.completed).length / a.sessionCount) * a.estimatedHours,
    0
  );

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-3"
    >
      {/* Streak Banner */}
      {studyStreak >= 3 && (
        <motion.div
          variants={itemVariants}
          className="rounded-xl p-3 flex items-center gap-3"
          style={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--cal-orange) / 0.2)',
          }}
        >
          <motion.div
            animate={{ rotate: [0, -10, 10, -10, 0] }}
            transition={{ repeat: Infinity, repeatDelay: 3, duration: 0.5 }}
          >
            <Trophy className="w-6 h-6" style={{ color: 'hsl(var(--cal-orange))' }} />
          </motion.div>
          <div className="flex-1">
            <div className="text-xs font-bold text-foreground">{studyStreak}-day study streak! 🔥</div>
            <div className="text-[9px] text-muted-foreground">Keep it going — consistency is key</div>
          </div>
        </motion.div>
      )}

      {/* Stats Row */}
      <motion.div variants={itemVariants} className="grid grid-cols-3 gap-2">
        {[
          { icon: Flame, value: studyStreak, label: 'Day Streak', colorVar: '--destructive', bgOpacity: 0.15 },
          { icon: Clock, value: `${completedHours.toFixed(1)}h`, label: 'Studied', colorVar: '--primary', bgOpacity: 0.15 },
          { icon: BookOpen, value: pending, label: 'Upcoming', colorVar: '--cal-orange', bgOpacity: 0.15 },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="rounded-xl p-3 text-center cursor-default"
              style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
            >
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center mx-auto mb-1.5"
                style={{ backgroundColor: `hsl(var(${stat.colorVar}) / ${stat.bgOpacity})` }}
              >
                <Icon className="w-4 h-4" style={{ color: `hsl(var(${stat.colorVar}))` }} />
              </div>
              <div className="text-lg font-bold leading-tight text-foreground">{stat.value}</div>
              <div className="text-[9px] text-muted-foreground">{stat.label}</div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Overall Progress */}
      <motion.div
        variants={itemVariants}
        className="rounded-xl p-4"
        style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-foreground">Weekly Progress</span>
          <span className="text-xs text-muted-foreground">
            {completed}/{allSessions.length} sessions
          </span>
        </div>
        <div className="relative h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(var(--muted))' }}>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: allSessions.length > 0 ? `${(completed / allSessions.length) * 100}%` : '0%' }}
            transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
            className="h-full rounded-full"
            style={{ backgroundColor: 'hsl(var(--cal-orange))' }}
          />
        </div>
        <div className="flex justify-between text-[9px] text-muted-foreground mt-1.5">
          <span>{completedHours.toFixed(1)}h completed</span>
          <span>{(totalHours - completedHours).toFixed(1)}h remaining</span>
        </div>
      </motion.div>

      {/* Assignment List */}
      <motion.div variants={itemVariants} className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">Assignments</span>
          <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
            <Button
              size="sm"
              className="h-7 text-[10px] rounded-lg"
              style={{
                backgroundColor: 'hsl(var(--cal-orange) / 0.15)',
                color: 'hsl(var(--cal-orange))',
                border: '1px solid hsl(var(--cal-orange) / 0.3)',
              }}
              onClick={onPlanNew}
            >
              <Sparkles className="w-3 h-3 mr-1" /> Plan New
            </Button>
          </motion.div>
        </div>

        {assignments.length === 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-xl p-6 text-center"
            style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
          >
            <BookOpen className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No assignments yet</p>
            <Button size="sm" className="mt-3 rounded-xl neon-btn" onClick={onPlanNew}>
              Plan Your First Study Session
            </Button>
          </motion.div>
        )}

        <AnimatePresence>
          {assignments.map((assignment, aIdx) => {
            const sessionsCompleted = assignment.sessions.filter((s) => s.completed).length;
            const progress = (sessionsCompleted / assignment.sessionCount) * 100;
            const daysUntilDue = differenceInDays(new Date(assignment.dueDate), new Date());
            const isExpanded = expandedId === assignment.id;
            const isAllDone = sessionsCompleted === assignment.sessionCount;
            const urgencyColor =
              isAllDone ? 'hsl(var(--accent))' :
              daysUntilDue <= 1 ? 'hsl(var(--destructive))' : daysUntilDue <= 3 ? 'hsl(var(--cal-orange))' : 'hsl(225 12% 59%)';

            return (
              <motion.div
                key={assignment.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ delay: aIdx * 0.05 }}
                className={`rounded-xl overflow-hidden ${isAllDone ? 'opacity-70' : ''}`}
                style={{
                  backgroundColor: 'hsl(var(--card))',
                  borderLeft: '3px solid hsl(var(--cal-orange))',
                  border: '1px solid hsl(var(--border))',
                  borderLeftWidth: '3px',
                  borderLeftColor: isAllDone ? 'hsl(var(--accent))' : 'hsl(var(--cal-orange))',
                }}
              >
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setExpandedId(isExpanded ? null : assignment.id)}
                  className="w-full p-3.5 text-left"
                >
                  <div className="flex items-center gap-3">
                    <motion.div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: isAllDone ? 'hsl(var(--accent) / 0.15)' : 'hsl(var(--cal-orange) / 0.15)',
                      }}
                    >
                      {isAllDone ? (
                        <CheckCircle2 className="w-5 h-5" style={{ color: 'hsl(var(--accent))' }} />
                      ) : (
                        <BookOpen className="w-5 h-5" style={{ color: 'hsl(var(--cal-orange))' }} />
                      )}
                    </motion.div>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-semibold truncate text-foreground ${isAllDone ? 'line-through' : ''}`}>
                        {assignment.assignmentName}
                      </div>
                      <div className="text-[10px] text-muted-foreground">{assignment.courseName}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[10px] font-semibold" style={{ color: urgencyColor }}>
                        {isAllDone ? 'Done!' : daysUntilDue <= 0 ? 'Due today!' : `${daysUntilDue}d left`}
                      </div>
                      <div className="text-[9px] text-muted-foreground">
                        {sessionsCompleted}/{assignment.sessionCount}
                      </div>
                    </div>
                    <motion.div animate={{ rotate: isExpanded ? 90 : 0 }} transition={{ duration: 0.2 }}>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </motion.div>
                  </div>
                  {/* Progress bar with neon orange */}
                  <div className="relative h-1.5 rounded-full overflow-hidden mt-2.5" style={{ backgroundColor: 'hsl(var(--muted))' }}>
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: isAllDone ? 'hsl(var(--accent))' : 'hsl(var(--cal-orange))',
                        boxShadow: `0 0 6px ${isAllDone ? 'hsl(var(--accent) / 0.4)' : 'hsl(var(--cal-orange) / 0.4)'}`,
                      }}
                    />
                  </div>
                </motion.button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="px-3.5 pb-3.5 space-y-2 border-t pt-2.5" style={{ borderColor: 'hsl(var(--border) / 0.5)' }}>
                        <div className="text-[10px] text-muted-foreground">
                          Due {format(new Date(assignment.dueDate), 'EEEE, MMM d')} • {assignment.estimatedHours}h total
                        </div>
                        {assignment.sessions.map((session, sIdx) => (
                          <motion.button
                            key={session.id}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: sIdx * 0.05 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSessionComplete(assignment.id, session.id);
                            }}
                            className="flex items-center gap-2.5 w-full p-2.5 rounded-xl transition-all active:bg-muted"
                            style={{ backgroundColor: 'hsl(225 27% 6% / 0.3)' }}
                          >
                            <motion.div
                              animate={session.completed ? { scale: [1, 1.2, 1] } : {}}
                              transition={{ duration: 0.3 }}
                            >
                              {session.completed ? (
                                <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'hsl(var(--accent))' }} />
                              ) : (
                                <Circle className="w-5 h-5 text-muted-foreground shrink-0" />
                              )}
                            </motion.div>
                            <div className="flex-1 text-left">
                              <div className={`text-xs font-medium ${session.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                Session {session.sessionNumber} of {session.totalSessions}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                {session.startHour > 12 ? session.startHour - 12 : session.startHour}:
                                {session.startMin.toString().padStart(2, '0')}
                                {session.startHour >= 12 ? ' PM' : ' AM'}
                                {session.location && ` • ${session.location}`}
                              </div>
                            </div>
                            {!session.completed && (
                              <motion.span
                                whileHover={{ scale: 1.05 }}
                                className="text-[9px] font-semibold px-2 py-1 rounded-full"
                                style={{
                                  backgroundColor: 'hsl(var(--cal-orange) / 0.15)',
                                  color: 'hsl(var(--cal-orange))',
                                }}
                              >
                                Mark done
                              </motion.span>
                            )}
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
};

export default StudyDashboard;
