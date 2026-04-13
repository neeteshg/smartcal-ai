import React, { useState, useMemo } from 'react';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
import { X, Sparkles, Star, MapPin, Clock, BookOpen, Check, ChevronDown, ArrowRight } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { useStudyStore } from '@/store/useStudyStore';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useTaskStore } from '@/store/useTaskStore';
import {
  StudyAssignment,
  StudySession,
  courseOptions,
  locationSuggestions,
  generateTimeSlots,
  TimeSlotSuggestion,
} from '@/lib/studyTypes';
import { findStudySlots } from '@/lib/studyScheduler';
import { useProfileStore } from '@/store/useProfileStore';

interface Props {
  open: boolean;
  onClose: () => void;
}

type Step = 'config' | 'time' | 'location' | 'confirm';
const STEPS: Step[] = ['config', 'time', 'location', 'confirm'];
const STEP_LABELS = ['Details', 'Time', 'Location', 'Review'];

const darkInputClass = "rounded-xl h-11 text-foreground placeholder:text-muted-foreground";
const darkInputStyle = {
  backgroundColor: 'hsl(228 20% 8%)',
  borderColor: 'hsl(var(--border))',
};

const stepVariants = {
  enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 40 : -40 }),
  center: { opacity: 1, x: 0 },
  exit: (dir: number) => ({ opacity: 0, x: dir > 0 ? -40 : 40 }),
};

const StudyPlannerSheet: React.FC<Props> = ({ open, onClose }) => {
  const { addAssignment } = useStudyStore();
  const { addEvent } = useCalendarStore();
  const { addTask } = useTaskStore();

  const [step, setStep] = useState<Step>('config');
  const [direction, setDirection] = useState(1);
  const [courseName, setCourseName] = useState('');
  const [showCourseDropdown, setShowCourseDropdown] = useState(false);
  const [assignmentName, setAssignmentName] = useState('');
  const [dueDate, setDueDate] = useState<Date>(addDays(new Date(), 3));
  const [estimatedHours, setEstimatedHours] = useState(2);
  const [splitSessions, setSplitSessions] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [selectedLocation, setSelectedLocation] = useState<string | null>(null);

  const sessionCount = splitSessions ? Math.max(2, Math.ceil(estimatedHours / 1.5)) : 1;
  const sessionDuration = estimatedHours / sessionCount;

  const peakStudyHours = useProfileStore((s) => s.preferences.peakStudyHours);

  const timeSlots: TimeSlotSuggestion[] = useMemo(() => {
    // Try finding real free slots from the user's calendar
    const calendarEvents = useCalendarStore.getState().events;
    const durationHours = splitSessions ? sessionDuration : estimatedHours;
    const durationMin = Math.round(durationHours * 60);

    const realSlots = findStudySlots(calendarEvents, peakStudyHours, durationMin);

    if (realSlots.length > 0) {
      return realSlots.map((slot, i) => ({
        id: `real-${i}`,
        label: slot.priority === 'between-classes' ? 'Between Classes'
          : slot.priority === 'post-class' ? 'After Last Class'
          : slot.priority === 'peak-hours' ? `${peakStudyHours} Peak`
          : 'Open Slot',
        startHour: slot.startHour,
        startMin: slot.startMin,
        endHour: slot.endHour,
        endMin: slot.endMin,
        reason: slot.contextNote || 'Best available study slot based on your schedule',
        recommended: i === 0,
      }));
    }

    // Fallback to generic slots if calendar is empty
    return generateTimeSlots(durationHours);
  }, [estimatedHours, splitSessions, sessionDuration, peakStudyHours]);

  const goTo = (next: Step) => {
    const curIdx = STEPS.indexOf(step);
    const nextIdx = STEPS.indexOf(next);
    setDirection(nextIdx > curIdx ? 1 : -1);
    setStep(next);
  };

  const reset = () => {
    setStep('config');
    setDirection(1);
    setCourseName('');
    setAssignmentName('');
    setDueDate(addDays(new Date(), 3));
    setEstimatedHours(2);
    setSplitSessions(false);
    setSelectedSlot(null);
    setSelectedLocation(null);
  };

  const handleCreate = () => {
    const slot = timeSlots.find((s) => s.id === selectedSlot) || timeSlots[0];
    const loc = locationSuggestions.find((l) => l.id === selectedLocation);

    const assignId = `assign-${Date.now()}`;
    const sessions: StudySession[] = Array.from({ length: sessionCount }, (_, i) => ({
      id: `study-${Date.now()}-${i}`,
      assignmentId: assignId,
      courseName: courseName || 'General',
      assignmentName: assignmentName || 'Study Session',
      sessionNumber: i + 1,
      totalSessions: sessionCount,
      startHour: slot.startHour,
      startMin: slot.startMin,
      endHour: slot.startHour + Math.floor(sessionDuration),
      endMin: Math.round((sessionDuration % 1) * 60),
      completed: false,
      dueDate: dueDate.toISOString(),
      location: loc?.name,
    }));

    const assignment: StudyAssignment = {
      id: assignId,
      courseName: courseName || 'General',
      assignmentName: assignmentName || 'Study Session',
      dueDate: dueDate.toISOString(),
      estimatedHours,
      splitSessions,
      sessionCount,
      sessions,
      createdAt: new Date().toISOString(),
    };

    addAssignment(assignment);

    // Add first session to calendar
    const first = sessions[0];
    addEvent({
      id: first.id,
      title: `Study: ${first.assignmentName}`,
      startHour: first.startHour,
      startMin: first.startMin,
      endHour: first.endHour,
      endMin: first.endMin,
      type: 'study',
      location: first.location,
      aiGenerated: true,
      aiNote: `Session ${first.sessionNumber}/${first.totalSessions} • Due ${format(dueDate, 'MMM d')}`,
    });

    // Add as task to task panel
    addTask({
      id: `task-${assignId}`,
      title: `${courseName || 'General'}: ${assignmentName || 'Study Session'}`,
      dueDate: format(dueDate, 'EEEE'),
      priority: 'High',
      completed: false,
      estimatedMinutes: estimatedHours * 60,
      scheduled: false,
    });

    reset();
    onClose();
  };

  const handleDrag = (_: any, info: PanInfo) => {
    if (info.offset.y > 100) {
      reset();
      onClose();
    }
  };

  const currentStepIdx = STEPS.indexOf(step);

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
            <div className="rounded-t-3xl p-5 pb-8 shadow-xl max-h-[88vh] overflow-y-auto" style={{ backgroundColor: 'hsl(var(--card))' }}>
              {/* Drag handle */}
              <div className="flex justify-center mb-3">
                <div className="w-10 h-1 rounded-full" style={{ backgroundColor: 'hsl(var(--muted-foreground))' }} />
              </div>

              {/* Header */}
              <div className="flex justify-between items-center mb-4">
                <div className="flex-1">
                  <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                    <BookOpen className="w-5 h-5" style={{ color: 'hsl(var(--cal-orange))' }} />
                    Plan Study Session
                  </h2>
                  {/* Step progress */}
                  <div className="flex gap-1.5 mt-2">
                    {STEPS.map((s, i) => (
                      <div key={s} className="flex-1 flex flex-col items-center gap-1">
                        <motion.div
                          animate={{
                            backgroundColor: i <= currentStepIdx
                              ? 'hsl(var(--primary))'
                              : 'hsl(var(--card))',
                          }}
                          className="h-1.5 w-full rounded-full"
                          transition={{ duration: 0.3 }}
                        />
                        <span className={cn(
                          'text-[8px] font-medium transition-colors',
                          i <= currentStepIdx ? 'text-primary' : 'text-muted-foreground'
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

              {/* Step content */}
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
                  {step === 'config' && (
                    <div className="space-y-4">
                      <div className="relative">
                        <Label className="text-xs text-muted-foreground">Course</Label>
                        <div className="relative mt-1">
                          <Input
                            value={courseName}
                            onChange={(e) => setCourseName(e.target.value)}
                            onFocus={() => setShowCourseDropdown(true)}
                            onBlur={() => setTimeout(() => setShowCourseDropdown(false), 150)}
                            placeholder="Select or type course..."
                            className={cn(darkInputClass, "pr-8")}
                            style={darkInputStyle}
                          />
                          <motion.div animate={{ rotate: showCourseDropdown ? 180 : 0 }}>
                            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          </motion.div>
                        </div>
                        <AnimatePresence>
                          {showCourseDropdown && (
                            <motion.div
                              initial={{ opacity: 0, y: -4, scale: 0.98 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -4, scale: 0.98 }}
                              className="absolute z-10 mt-1 w-full rounded-xl border shadow-lg overflow-hidden"
                              style={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
                            >
                              {courseOptions
                                .filter((c) => c.toLowerCase().includes(courseName.toLowerCase()))
                                .map((c) => (
                                  <motion.button
                                    key={c}
                                    whileTap={{ backgroundColor: 'hsl(var(--muted))' }}
                                    onMouseDown={() => { setCourseName(c); setShowCourseDropdown(false); }}
                                    className="w-full text-left px-3 py-2.5 text-sm text-foreground hover:bg-muted transition-colors"
                                  >
                                    {c}
                                  </motion.button>
                                ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      <div>
                        <Label className="text-xs text-muted-foreground">Assignment Name</Label>
                        <Input
                          value={assignmentName}
                          onChange={(e) => setAssignmentName(e.target.value)}
                          placeholder="e.g. Problem Set #4"
                          className={cn(darkInputClass, "mt-1")}
                          style={darkInputStyle}
                        />
                      </div>

                      <div>
                        <Label className="text-xs text-muted-foreground">Due Date</Label>
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="w-full mt-1 rounded-xl h-11 justify-start font-normal text-foreground"
                              style={darkInputStyle}
                            >
                              <Clock className="w-4 h-4 mr-2 text-muted-foreground" />
                              {format(dueDate, 'EEEE, MMM d')}
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={dueDate}
                              onSelect={(d) => d && setDueDate(d)}
                              disabled={(d) => d < new Date()}
                              initialFocus
                              className={cn("p-3 pointer-events-auto")}
                            />
                          </PopoverContent>
                        </Popover>
                      </div>

                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <Label className="text-xs text-muted-foreground">Estimated Time</Label>
                          <motion.span
                            key={estimatedHours}
                            initial={{ scale: 1.2 }}
                            animate={{ scale: 1 }}
                            className="text-sm font-bold"
                            style={{ color: 'hsl(var(--cal-orange))' }}
                          >
                            {estimatedHours}h
                          </motion.span>
                        </div>
                        <Slider
                          value={[estimatedHours]}
                          onValueChange={([v]) => setEstimatedHours(v)}
                          min={1}
                          max={5}
                          step={0.5}
                          className="mt-1"
                        />
                        <div className="flex justify-between text-[9px] text-muted-foreground mt-1">
                          <span>1h</span><span>5h</span>
                        </div>
                      </div>

                      {/* Split sessions toggle */}
                      <motion.div
                        layout
                        className="rounded-xl p-3.5"
                        style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-medium text-foreground">Split into sessions</div>
                            <div className="text-[10px] text-muted-foreground">Better retention with spaced study</div>
                          </div>
                          <Switch checked={splitSessions} onCheckedChange={setSplitSessions} />
                        </div>
                        <AnimatePresence>
                          {splitSessions && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.25 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-3 pt-3 border-t border-border/50 flex items-center gap-2">
                                <Sparkles className="w-3.5 h-3.5 text-primary" />
                                <span className="text-xs text-muted-foreground">
                                  Break into <span className="font-bold text-foreground">{sessionCount} sessions</span> of{' '}
                                  <span className="font-bold text-foreground">{sessionDuration.toFixed(1)}h</span> each
                                </span>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>

                      <motion.div whileTap={{ scale: 0.98 }}>
                        <Button onClick={() => goTo('time')} className="w-full h-12 rounded-xl text-base font-semibold neon-btn">
                          Choose Time Slot <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </motion.div>
                    </div>
                  )}

                  {step === 'time' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Sparkles className="w-4 h-4 text-primary" />
                        <span className="text-sm font-semibold text-foreground">AI-Recommended Times</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground -mt-2">
                        Based on your schedule and productivity patterns
                      </p>

                      {timeSlots.map((slot, i) => (
                        <motion.button
                          key={slot.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.08 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setSelectedSlot(slot.id)}
                          className="w-full text-left transition-all rounded-xl p-4"
                          style={{
                            backgroundColor: 'hsl(var(--card))',
                            borderLeft: '3px solid hsl(var(--cal-orange))',
                            border: selectedSlot === slot.id
                              ? '1px solid hsl(var(--primary) / 0.5)'
                              : '1px solid hsl(224 19% 20% / 0.4)',
                            borderLeftWidth: '3px',
                            borderLeftColor: 'hsl(var(--cal-orange))',
                            boxShadow: selectedSlot === slot.id ? '0 0 12px hsl(var(--primary) / 0.15)' : 'none',
                          }}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-semibold text-foreground">{slot.label}</span>
                                {slot.recommended && (
                                  <motion.span
                                    animate={{ scale: [1, 1.05, 1] }}
                                    transition={{ repeat: Infinity, duration: 2 }}
                                    className="flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full"
                                    style={{
                                      backgroundColor: 'hsl(var(--cal-orange) / 0.15)',
                                      color: 'hsl(var(--cal-orange))',
                                    }}
                                  >
                                    <Star className="w-2.5 h-2.5 fill-current" /> Recommended
                                  </motion.span>
                                )}
                              </div>
                              <div className="text-xs text-muted-foreground mt-0.5">
                                {slot.startHour > 12 ? slot.startHour - 12 : slot.startHour}:
                                {slot.startMin.toString().padStart(2, '0')}
                                {slot.startHour >= 12 ? ' PM' : ' AM'} –{' '}
                                {slot.endHour > 12 ? slot.endHour - 12 : slot.endHour}:
                                {slot.endMin.toString().padStart(2, '0')}
                                {slot.endHour >= 12 ? ' PM' : ' AM'}
                              </div>
                              <div className="text-[10px] mt-1" style={{ color: 'hsl(var(--cal-orange))' }}>{slot.reason}</div>
                            </div>
                            {selectedSlot === slot.id && (
                              <motion.div
                                initial={{ scale: 0, rotate: -90 }}
                                animate={{ scale: 1, rotate: 0 }}
                                className="w-6 h-6 rounded-full bg-primary flex items-center justify-center"
                              >
                                <Check className="w-3.5 h-3.5 text-primary-foreground" />
                              </motion.div>
                            )}
                          </div>
                        </motion.button>
                      ))}

                      <div className="flex gap-2 pt-1">
                        <Button variant="outline" onClick={() => goTo('config')} className="flex-1 h-11 rounded-xl" style={darkInputStyle}>
                          Back
                        </Button>
                        <motion.div whileTap={{ scale: 0.98 }} className="flex-1">
                          <Button
                            onClick={() => goTo('location')}
                            disabled={!selectedSlot}
                            className="w-full h-11 rounded-xl font-semibold neon-btn"
                          >
                            Location <ArrowRight className="w-4 h-4 ml-1" />
                          </Button>
                        </motion.div>
                      </div>
                    </div>
                  )}

                  {step === 'location' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <MapPin className="w-4 h-4 text-primary" />
                        <span className="text-sm font-semibold text-foreground">Study Location</span>
                      </div>

                      {locationSuggestions.map((loc, i) => (
                        <motion.button
                          key={loc.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.08 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setSelectedLocation(loc.id)}
                          className="w-full text-left transition-all rounded-xl p-4"
                          style={{
                            backgroundColor: 'hsl(var(--card))',
                            border: selectedLocation === loc.id
                              ? '1px solid hsl(var(--primary) / 0.5)'
                              : '1px solid hsl(224 19% 20% / 0.4)',
                            boxShadow: selectedLocation === loc.id ? '0 0 12px hsl(var(--primary) / 0.15)' : 'none',
                          }}
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-semibold text-foreground">{loc.name}</div>
                              <div className="text-[10px] text-primary mt-0.5">{loc.reason}</div>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {loc.pros.map((p) => (
                                  <span key={p} className="text-[9px] px-1.5 py-0.5 rounded-full font-medium"
                                    style={{ backgroundColor: 'hsl(var(--accent) / 0.1)', color: 'hsl(var(--accent))' }}
                                  >
                                    ✓ {p}
                                  </span>
                                ))}
                                {loc.cons.map((c) => (
                                  <span key={c} className="text-[9px] px-1.5 py-0.5 rounded-full"
                                    style={{ backgroundColor: 'hsl(var(--muted))', color: 'hsl(225 12% 59%)' }}
                                  >
                                    ✕ {c}
                                  </span>
                                ))}
                              </div>
                            </div>
                            {selectedLocation === loc.id && (
                              <motion.div
                                initial={{ scale: 0, rotate: -90 }}
                                animate={{ scale: 1, rotate: 0 }}
                                className="w-6 h-6 rounded-full bg-primary flex items-center justify-center shrink-0 ml-2"
                              >
                                <Check className="w-3.5 h-3.5 text-primary-foreground" />
                              </motion.div>
                            )}
                          </div>
                        </motion.button>
                      ))}

                      <div className="flex gap-2 pt-1">
                        <Button variant="outline" onClick={() => goTo('time')} className="flex-1 h-11 rounded-xl" style={darkInputStyle}>
                          Back
                        </Button>
                        <motion.div whileTap={{ scale: 0.98 }} className="flex-1">
                          <Button onClick={() => goTo('confirm')} className="w-full h-11 rounded-xl font-semibold neon-btn">
                            Review <ArrowRight className="w-4 h-4 ml-1" />
                          </Button>
                        </motion.div>
                      </div>
                    </div>
                  )}

                  {step === 'confirm' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 mb-1">
                        <BookOpen className="w-4 h-4" style={{ color: 'hsl(var(--cal-orange))' }} />
                        <span className="text-sm font-semibold text-foreground">Study Plan Summary</span>
                      </div>

                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="rounded-xl p-4 space-y-3"
                        style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
                      >
                        {[
                          ['Course', courseName || 'General'],
                          ['Assignment', assignmentName || 'Study Session'],
                          ['Due', format(dueDate, 'MMM d')],
                          ['Sessions', `${sessionCount}× ${sessionDuration.toFixed(1)}h`],
                          ...(selectedSlot ? [['First session', timeSlots.find((s) => s.id === selectedSlot)?.label || '']] : []),
                          ...(selectedLocation ? [['Location', locationSuggestions.find((l) => l.id === selectedLocation)?.name || '']] : []),
                        ].map(([label, value], i) => (
                          <motion.div
                            key={label}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.05 }}
                            className="flex justify-between text-sm"
                          >
                            <span className="text-muted-foreground">{label}</span>
                            <span className="font-medium text-foreground">{value}</span>
                          </motion.div>
                        ))}
                      </motion.div>

                      {/* AI Study Plan progress preview */}
                      <motion.div
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="rounded-xl p-3.5"
                        style={{ backgroundColor: 'hsl(var(--cal-orange) / 0.08)', border: '1px solid hsl(var(--cal-orange) / 0.2)' }}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold mb-2" style={{ color: 'hsl(var(--cal-orange))' }}>
                          <Sparkles className="w-3.5 h-3.5" /> AI Study Plan
                        </div>
                        <div className="relative h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'hsl(var(--muted))' }}>
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: '0%' }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: 'hsl(var(--cal-orange))' }}
                          />
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-1.5">
                          0 of {sessionCount} sessions completed • {estimatedHours}h total
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-1">
                          📋 Will also appear as a task in your task panel
                        </div>
                      </motion.div>

                      <div className="flex gap-2 pt-1">
                        <Button variant="outline" onClick={() => goTo('location')} className="flex-1 h-11 rounded-xl" style={darkInputStyle}>
                          Back
                        </Button>
                        <motion.div whileTap={{ scale: 0.97 }} className="flex-1">
                          <Button onClick={handleCreate} className="w-full h-12 rounded-xl text-base font-semibold neon-btn">
                            <BookOpen className="w-4 h-4 mr-2" /> Create Plan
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

export default StudyPlannerSheet;
