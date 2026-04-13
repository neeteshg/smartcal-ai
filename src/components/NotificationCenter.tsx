import React, { useState } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { X, Bell, BellOff, Check, CheckCheck, Trash2, Clock, Moon } from 'lucide-react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Switch } from '@/components/ui/switch';
import { Slider } from '@/components/ui/slider';
import {
  useNotificationStore,
  AppNotification,
  NotificationCategory,
} from '@/store/useNotificationStore';
import { useCalendarStore } from '@/store/useCalendarStore';

const categoryMeta: Record<NotificationCategory, { label: string; color: string }> = {
  departure: { label: 'Departure', color: 'hsl(var(--cal-purple))' },
  study: { label: 'Study', color: 'hsl(var(--cal-orange))' },
  meal: { label: 'Meals', color: 'hsl(var(--cal-green))' },
  conflict: { label: 'Conflicts', color: 'hsl(var(--destructive))' },
};

const allCategories: NotificationCategory[] = ['departure', 'study', 'meal', 'conflict'];

interface Props {
  open: boolean;
  onClose: () => void;
}

const NotificationCenter: React.FC<Props> = ({ open, onClose }) => {
  const {
    notifications,
    settings,
    markRead,
    markAllRead,
    clearAll,
    removeNotification,
    updateSettings,
  } = useNotificationStore();
  const setActiveTab = useCalendarStore((s) => s.setActiveTab);

  const [tab, setTab] = useState<'inbox' | 'settings'>('inbox');
  const [filter, setFilter] = useState<NotificationCategory | 'all'>('all');

  const filtered =
    filter === 'all'
      ? notifications
      : notifications.filter((n) => n.category === filter);

  const handleTap = (n: AppNotification) => {
    markRead(n.id);
    if (n.targetTab) {
      setActiveTab(n.targetTab);
      onClose();
    }
  };

  const handleSwipeDismiss = (id: string, _: any, info: PanInfo) => {
    if (Math.abs(info.offset.x) > 100) {
      removeNotification(id);
    }
  };

  const timeAgo = (d: Date) => {
    const mins = Math.floor((Date.now() - d.getTime()) / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        {/* Header */}
        <div className="px-4 pt-12 pb-3 border-b border-border/50 bg-card/90 backdrop-blur-xl">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              Notifications
            </h2>
            <button onClick={onClose} className="p-1 text-muted-foreground">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tab switcher */}
          <div className="flex gap-1 bg-muted rounded-xl p-0.5">
            {(['inbox', 'settings'] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 text-xs font-semibold py-1.5 rounded-lg transition-colors capitalize ${
                  tab === t
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground'
                }`}
              >
                {t === 'inbox' ? 'Inbox' : 'Settings'}
              </button>
            ))}
          </div>
        </div>

        {tab === 'inbox' ? (
          <>
            {/* Category filter pills */}
            <div className="px-4 py-2.5 flex gap-1.5 overflow-x-auto no-scrollbar">
              <button
                onClick={() => setFilter('all')}
                className={`text-[11px] font-semibold px-3 py-1 rounded-full whitespace-nowrap transition-colors ${
                  filter === 'all'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                All
              </button>
              {allCategories.map((cat) => {
                const count = notifications.filter((n) => n.category === cat && !n.read).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setFilter(cat)}
                    className={`text-[11px] font-semibold px-3 py-1 rounded-full whitespace-nowrap transition-colors flex items-center gap-1 ${
                      filter === cat
                        ? 'text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                    style={
                      filter === cat
                        ? { backgroundColor: categoryMeta[cat].color }
                        : undefined
                    }
                  >
                    {categoryMeta[cat].label}
                    {count > 0 && (
                      <span className="bg-background/30 text-[9px] px-1.5 rounded-full">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Actions bar */}
            <div className="px-4 pb-2 flex items-center justify-between">
              <button
                onClick={markAllRead}
                className="text-[11px] text-primary font-medium flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" /> Mark all read
              </button>
              <button
                onClick={clearAll}
                className="text-[11px] text-destructive font-medium flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear all
              </button>
            </div>

            {/* Notification list */}
            <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-2">
              <AnimatePresence initial={false}>
                {filtered.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-16"
                  >
                    <BellOff className="w-10 h-10 mx-auto text-muted-foreground/40 mb-3 float-animation" />
                    <p className="text-sm text-muted-foreground">
                      No notifications
                    </p>
                  </motion.div>
                )}
                {filtered.map((n, idx) => (
                  <motion.div
                    key={n.id}
                    layout
                    initial={{ opacity: 0, y: 16, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 200, scale: 0.9 }}
                    transition={{ delay: idx * 0.03, type: 'spring', damping: 22 }}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.2}
                    onDragEnd={(_, info) => handleSwipeDismiss(n.id, _, info)}
                    onClick={() => handleTap(n)}
                    className={`ios-card p-3 cursor-pointer active:scale-[0.98] transition-transform ${
                      !n.read ? 'border-l-2' : 'opacity-70'
                    }`}
                    style={
                      !n.read
                        ? { borderLeftColor: categoryMeta[n.category].color }
                        : undefined
                    }
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-lg mt-0.5">{n.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">
                            {n.title}
                          </span>
                          {!n.read && (
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{
                                backgroundColor: categoryMeta[n.category].color,
                              }}
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                          {n.body}
                        </p>
                        <div className="flex items-center justify-between mt-1.5">
                          <span
                            className="text-[9px] font-semibold px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: `${categoryMeta[n.category].color}15`,
                              color: categoryMeta[n.category].color,
                            }}
                          >
                            {categoryMeta[n.category].label}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {timeAgo(n.timestamp)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </>
        ) : (
          /* Settings */
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {/* Category toggles */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Categories
              </h3>
              <div className="ios-card divide-y divide-border">
                {allCategories.map((cat) => (
                  <div
                    key={cat}
                    className="px-4 py-3 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: categoryMeta[cat].color }}
                      />
                      <span className="text-sm font-medium">
                        {categoryMeta[cat].label}
                      </span>
                    </div>
                    <Switch
                      checked={settings[cat]}
                      onCheckedChange={(v) =>
                        updateSettings({ [cat]: v })
                      }
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Timing */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                <Clock className="w-3.5 h-3.5 inline mr-1" />
                Timing
              </h3>
              <div className="ios-card p-4">
                <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                  <span>Notify before event</span>
                  <span className="font-semibold text-foreground">
                    {settings.minutesBefore} min
                  </span>
                </div>
                <Slider
                  value={[settings.minutesBefore]}
                  onValueChange={([v]) =>
                    updateSettings({ minutesBefore: v })
                  }
                  min={5}
                  max={60}
                  step={5}
                />
              </div>
            </div>

            {/* Quiet hours */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                <Moon className="w-3.5 h-3.5 inline mr-1" />
                Quiet Hours
              </h3>
              <div className="ios-card p-4 space-y-4">
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                    <span>Start</span>
                    <span className="font-semibold text-foreground">
                      {settings.quietStart > 12
                        ? `${settings.quietStart - 12}:00 PM`
                        : `${settings.quietStart}:00 AM`}
                    </span>
                  </div>
                  <Slider
                    value={[settings.quietStart]}
                    onValueChange={([v]) =>
                      updateSettings({ quietStart: v })
                    }
                    min={20}
                    max={23}
                    step={1}
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                    <span>End</span>
                    <span className="font-semibold text-foreground">
                      {settings.quietEnd}:00 AM
                    </span>
                  </div>
                  <Slider
                    value={[settings.quietEnd]}
                    onValueChange={([v]) =>
                      updateSettings({ quietEnd: v })
                    }
                    min={5}
                    max={10}
                    step={1}
                  />
                </div>
              </div>
            </div>

            {/* Preview */}
            <div>
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Preview
              </h3>
              <div className="ios-card p-3 flex items-start gap-3">
                <span className="text-lg">🍴</span>
                <div>
                  <div className="text-xs font-bold">Time for lunch!</div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Suggested: Student Union (5 min walk)
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    This is how notifications will appear
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default NotificationCenter;
