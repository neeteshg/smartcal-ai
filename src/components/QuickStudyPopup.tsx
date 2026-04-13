import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, Sparkles, Clock, X, MapPin } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useStudyStore } from '@/store/useStudyStore';
import { useTaskStore } from '@/store/useTaskStore';
import { useProfileStore } from '@/store/useProfileStore';
import { courseOptions } from '@/lib/studyTypes';
import { findStudySlots } from '@/lib/studyScheduler';
import { format } from 'date-fns';

interface Props {
  open: boolean;
  hour: number;
  onClose: () => void;
}

const QuickStudyPopup: React.FC<Props> = ({ open, hour, onClose }) => {
  const { addEvent, events } = useCalendarStore();
  const { addAssignment } = useStudyStore();
  const { addTask } = useTaskStore();
  const peakHours = useProfileStore((s) => s.preferences.peakStudyHours);
  const [selectedCourse, setSelectedCourse] = useState('');

  // Use AI scheduler to find best slot near the tapped hour
  const bestSlot = useMemo(() => {
    const dayEvents = events.filter((e) => !e.dayOfWeek || e.dayOfWeek === 0);
    const slots = findStudySlots(dayEvents, peakHours, 90);
    // Prefer slot closest to tapped hour
    const sorted = slots.sort(
      (a, b) => Math.abs(a.startHour - hour) - Math.abs(b.startHour - hour)
    );
    return sorted[0] || { startHour: hour, startMin: 0, endHour: hour + 1, endMin: 30, priority: 'open-slot' as const };
  }, [events, hour, peakHours]);

  const suggestedDuration = ((bestSlot.endHour * 60 + bestSlot.endMin) - (bestSlot.startHour * 60 + bestSlot.startMin)) / 60;

  const handleCreate = () => {
    const course = selectedCourse || 'General';
    const assignId = `quick-${Date.now()}`;
    const sessionId = `qs-${Date.now()}`;
    const endHour = hour + Math.floor(suggestedDuration);
    const endMin = Math.round((suggestedDuration % 1) * 60);

    addEvent({
      id: sessionId,
      title: `Study: ${course}`,
      startHour: bestSlot.startHour,
      startMin: bestSlot.startMin,
      endHour: bestSlot.endHour,
      endMin: bestSlot.endMin,
      type: 'study',
      aiGenerated: true,
      aiNote: bestSlot.contextNote || `Quick study block • AI suggested ${suggestedDuration.toFixed(1)}h`,
    });

    addAssignment({
      id: assignId,
      courseName: course,
      assignmentName: 'Quick Study',
      dueDate: new Date().toISOString(),
      estimatedHours: suggestedDuration,
      splitSessions: false,
      sessionCount: 1,
      sessions: [{
        id: sessionId,
        assignmentId: assignId,
        courseName: course,
        assignmentName: 'Quick Study',
        sessionNumber: 1,
        totalSessions: 1,
        startHour: bestSlot.startHour,
        startMin: bestSlot.startMin,
        endHour: bestSlot.endHour,
        endMin: bestSlot.endMin,
        completed: false,
        dueDate: new Date().toISOString(),
      }],
      createdAt: new Date().toISOString(),
    });

    addTask({
      id: `task-${assignId}`,
      title: `${course}: Quick Study`,
      dueDate: 'Today',
      priority: 'Medium',
      completed: false,
      estimatedMinutes: suggestedDuration * 60,
      scheduled: false,
    });

    onClose();
  };

  const formatHour = (h: number) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const display = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${display} ${period}`;
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 10 }}
          transition={{ type: 'spring', damping: 22, stiffness: 300 }}
          className="absolute left-14 right-3 z-40 rounded-xl p-4 shadow-xl"
          style={{
            backgroundColor: 'hsl(var(--card))',
            border: '1px solid hsl(var(--border))',
            boxShadow: '0 4px 24px rgba(0,0,0,0.4)',
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4" style={{ color: 'hsl(var(--cal-orange))' }} />
              <span className="text-sm font-semibold text-foreground">Create Study Block Here?</span>
            </div>
            <button onClick={onClose} className="p-1 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="text-[10px] text-muted-foreground mb-3 flex items-center gap-1.5">
            <Clock className="w-3 h-3" />
            {formatHour(bestSlot.startHour)}:{bestSlot.startMin.toString().padStart(2, '0')} – {formatHour(bestSlot.endHour)}:{bestSlot.endMin.toString().padStart(2, '0')} {bestSlot.endHour >= 12 ? 'PM' : 'AM'}
          </div>

          {/* Course picker */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            {courseOptions.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCourse(c)}
                className="text-[10px] font-medium px-2.5 py-1.5 rounded-lg transition-all"
                style={{
                  backgroundColor: selectedCourse === c ? 'hsl(var(--cal-orange) / 0.15)' : 'hsl(var(--card))',
                  color: selectedCourse === c ? 'hsl(var(--cal-orange))' : 'hsl(225 12% 59%)',
                  border: selectedCourse === c ? '1px solid hsl(var(--cal-orange) / 0.3)' : '1px solid hsl(var(--border))',
                }}
              >
                {c}
              </button>
            ))}
          </div>

          {/* AI suggestion */}
          <div
            className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-3 p-2 rounded-lg"
            style={{ backgroundColor: 'hsl(var(--card))' }}
          >
            <Sparkles className="w-3 h-3 text-primary" />
            {bestSlot.contextNote || `AI suggests ${suggestedDuration.toFixed(1)}h based on your productivity patterns`}
          </div>

          <button
            onClick={handleCreate}
            className="w-full py-2.5 rounded-xl text-xs font-semibold text-primary-foreground bg-primary neon-btn active:scale-95 transition-transform"
          >
            Create Study Block
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default QuickStudyPopup;
