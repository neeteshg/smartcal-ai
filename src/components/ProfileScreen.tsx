import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, Snowflake, BookOpen, CheckCircle2, Sparkles, Heart, Edit3, LogOut, ArrowLeft } from 'lucide-react';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useProfileStore } from '@/store/useProfileStore';
import { useGamificationStore } from '@/store/useGamificationStore';
import { useStudyStore } from '@/store/useStudyStore';
import { useTaskStore } from '@/store/useTaskStore';
import AchievementBadges from './AchievementBadges';
import SettingsScreen from './SettingsScreen';
import { supabase } from '@/integrations/supabase/client';
import { calculateHealthScore } from '@/lib/healthScore';

const avatarOptions = ['🎓', '👨‍💻', '👩‍💻', '🧑‍🔬', '👨‍🎨', '👩‍⚕️', '🦊', '🐱', '🌟', '🎯', '🚀', '🎵'];

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, damping: 22 } },
};

const ProfileScreen: React.FC = () => {
  const [showSettings, setShowSettings] = useState(false);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const { profile, updateProfile } = useProfileStore();
  const { setActiveTab } = useCalendarStore();
  const { streak, bestStreak, streakFreezeAvailable } = useGamificationStore();
  const { assignments } = useStudyStore();
  const { tasks } = useTaskStore();

  const { events } = useCalendarStore();

  // Stats — compute from real data
  const totalStudyHours = (() => {
    // Sum hours from study sessions in assignments
    const fromAssignments = assignments.reduce((acc, a) => {
      const done = a.sessions.filter((s) => s.completed).length;
      return acc + done * 1.5;
    }, 0);
    // Sum hours from study-type events on today's calendar
    const fromEvents = events
      .filter((e) => e.type === 'study')
      .reduce((acc, e) => acc + ((e.endHour * 60 + e.endMin) - (e.startHour * 60 + e.startMin)) / 60, 0);
    return Math.round((fromAssignments + fromEvents) * 10) / 10;
  })();

  const completedTasks = tasks.filter((t) => t.completed).length;

  const aiAcceptedPct = (() => {
    const aiEvents = events.filter((e) => e.aiGenerated);
    if (aiEvents.length === 0) return 0;
    const accepted = aiEvents.filter((e) => e.aiAccepted).length;
    return Math.round((accepted / aiEvents.length) * 100);
  })();

  const healthScoreResult = calculateHealthScore(events);

  const stats = [
    { label: 'Study Hours', value: `${totalStudyHours || 0}h`, icon: BookOpen, color: 'hsl(32, 100%, 50%)' },
    { label: 'Tasks Done', value: `${completedTasks}`, icon: CheckCircle2, color: 'hsl(155, 100%, 50%)' },
    { label: 'AI Accepted', value: `${aiAcceptedPct}%`, icon: Sparkles, color: 'hsl(var(--primary))' },
    { label: 'Health', value: `${healthScoreResult.score}`, icon: Heart, color: 'hsl(276, 100%, 69%)' },
  ];

  if (showSettings) {
    return <SettingsScreen onBack={() => setShowSettings(false)} />;
  }

  return (
    <div className="h-[100dvh] max-w-md lg:max-w-2xl mx-auto flex flex-col" style={{ backgroundColor: 'hsl(var(--background))' }}>
      {/* Header */}
      <header className="px-4 pt-12 pb-3 flex items-center justify-between sticky top-0 z-30" style={{ backgroundColor: 'hsl(var(--background))' }}>
        <div className="flex items-center gap-2">
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={() => setActiveTab('day')}
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{ backgroundColor: 'hsl(var(--card))' }}
          >
            <ArrowLeft className="w-4.5 h-4.5" style={{ color: 'hsl(var(--muted-foreground))' }} />
          </motion.button>
          <h1 className="text-lg font-bold" style={{ color: 'hsl(var(--foreground))' }}>Profile</h1>
        </div>
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => setShowSettings(true)}
          className="w-9 h-9 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: 'hsl(var(--card))' }}
        >
          <Settings className="w-4.5 h-4.5" style={{ color: 'hsl(var(--muted-foreground))' }} />
        </motion.button>
      </header>

      <div className="flex-1 overflow-y-auto pb-24">
        <motion.div variants={stagger} initial="hidden" animate="show" className="px-4 py-3 space-y-4">

          {/* Avatar Card */}
          <motion.div
            variants={fadeUp}
            className="rounded-xl p-5 flex items-center gap-4"
            style={{ backgroundColor: 'hsl(var(--card))' }}
          >
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setShowAvatarPicker(!showAvatarPicker)}
              className="relative shrink-0"
            >
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center text-4xl"
                style={{
                  backgroundColor: 'hsl(var(--card))',
                  boxShadow: '0 0 0 3px hsl(191 100% 50% / 0.3), 0 0 16px hsl(var(--primary) / 0.15)',
                }}
              >
                {profile.avatarEmoji}
              </div>
              <div
                className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full flex items-center justify-center"
                style={{ backgroundColor: 'hsl(var(--primary))', color: 'hsl(var(--background))' }}
              >
                <Edit3 className="w-3 h-3" />
              </div>
            </motion.button>
            <div className="flex-1 min-w-0">
              <div className="text-base font-bold" style={{ color: 'hsl(var(--foreground))' }}>{profile.name}</div>
              <div className="text-xs mt-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>{profile.university}</div>
              <div className="text-[11px] mt-0.5" style={{ color: 'hsl(225 14% 45%)' }}>{profile.academicYear} • {profile.major}</div>
            </div>
          </motion.div>

          {/* Avatar Picker */}
          <AnimatePresence>
            {showAvatarPicker && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden rounded-xl"
                style={{ backgroundColor: 'hsl(var(--card))' }}
              >
                <div className="grid grid-cols-6 gap-2 p-4">
                  {avatarOptions.map((emoji) => (
                    <motion.button
                      key={emoji}
                      whileTap={{ scale: 0.85 }}
                      onClick={() => {
                        updateProfile({ avatarEmoji: emoji });
                        setShowAvatarPicker(false);
                      }}
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-xl transition-colors"
                      style={{
                        backgroundColor: profile.avatarEmoji === emoji ? 'hsl(var(--primary) / 0.15)' : 'hsl(var(--muted))',
                        boxShadow: profile.avatarEmoji === emoji ? '0 0 0 2px hsl(191 100% 50% / 0.5)' : 'none',
                      }}
                    >
                      {emoji}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Streak Card */}
          <motion.div
            variants={fadeUp}
            className="rounded-xl p-4"
            style={{ backgroundColor: 'hsl(var(--card))' }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <motion.span
                  className="text-3xl"
                  animate={{ scale: [1, 1.15, 1] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                >
                  🔥
                </motion.span>
                <div>
                  <div className="text-lg font-bold" style={{ color: 'hsl(32, 100%, 50%)', textShadow: '0 0 12px hsl(32 100% 50% / 0.3)' }}>
                    {streak} Day Streak
                  </div>
                  <div className="text-[10px]" style={{ color: 'hsl(var(--muted-foreground))' }}>
                    Best: {bestStreak} days
                  </div>
                </div>
              </div>
              {streakFreezeAvailable && (
                <div
                  className="flex items-center gap-1 text-[10px] font-medium px-2.5 py-1 rounded-full"
                  style={{
                    color: 'hsl(var(--primary))',
                    backgroundColor: 'hsl(191, 100%, 50%, 0.1)',
                  }}
                >
                  <Snowflake className="w-3 h-3" />
                  1 freeze
                </div>
              )}
            </div>
          </motion.div>

          {/* Stats Grid */}
          <motion.div variants={fadeUp}>
            <div className="grid grid-cols-2 gap-2.5">
              {stats.map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-xl p-3.5"
                    style={{ backgroundColor: 'hsl(var(--card))' }}
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${stat.color}15` }}
                      >
                        <Icon className="w-3.5 h-3.5" style={{ color: stat.color }} />
                      </div>
                    </div>
                    <div className="text-xl font-bold" style={{ color: stat.color }}>
                      {stat.value}
                    </div>
                    <div className="text-[10px] font-medium mt-0.5" style={{ color: 'hsl(var(--muted-foreground))' }}>
                      {stat.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Sign Out */}
          <motion.div variants={fadeUp}>
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={async () => {
                await supabase.auth.signOut();
                localStorage.removeItem('smartcal-onboarded');
                localStorage.removeItem('smartcal-google-token');
                localStorage.removeItem('smartcal-google-token-saved-at');
                window.location.reload();
              }}
              className="w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
              style={{
                backgroundColor: 'hsl(var(--destructive) / 0.1)',
                color: 'hsl(var(--destructive))',
                border: '1px solid hsl(var(--destructive) / 0.2)',
              }}
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </motion.button>
          </motion.div>

          {/* Achievements */}
          <motion.div variants={fadeUp}>
            <AchievementBadges />
          </motion.div>

        </motion.div>
      </div>
    </div>
  );
};

export default ProfileScreen;
