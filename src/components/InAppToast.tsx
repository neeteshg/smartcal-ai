import React, { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence, PanInfo } from 'framer-motion';
import { useNotificationStore, AppNotification } from '@/store/useNotificationStore';
import { useCalendarStore } from '@/store/useCalendarStore';

const AUTO_DISMISS_MS = 4000;

const InAppToast: React.FC = () => {
  const notifications = useNotificationStore((s) => s.notifications);
  const markRead = useNotificationStore((s) => s.markRead);
  const setActiveTab = useCalendarStore((s) => s.setActiveTab);
  const [visible, setVisible] = useState<AppNotification | null>(null);
  const [lastSeenId, setLastSeenId] = useState<string | null>(null);

  // Show toast for new unread notifications
  useEffect(() => {
    const newest = notifications[0];
    if (newest && !newest.read && newest.id !== lastSeenId) {
      setLastSeenId(newest.id);
      setVisible(newest);
      const t = setTimeout(() => setVisible(null), AUTO_DISMISS_MS);
      return () => clearTimeout(t);
    }
  }, [notifications, lastSeenId]);

  const dismiss = useCallback(() => setVisible(null), []);

  const handleSwipe = (_: any, info: PanInfo) => {
    if (info.offset.y < -30) dismiss();
  };

  const handleTap = () => {
    if (visible) {
      markRead(visible.id);
      if (visible.targetTab) setActiveTab(visible.targetTab);
      dismiss();
    }
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-[200] pointer-events-none flex justify-center px-4">
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: -60, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.95 }}
            transition={{ type: 'spring', damping: 24, stiffness: 300 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.3}
            onDragEnd={handleSwipe}
            onClick={handleTap}
            className="pointer-events-auto mt-14 w-full max-w-sm ios-card p-3 flex items-start gap-3 shadow-lg cursor-pointer"
          >
            <span className="text-lg mt-0.5">{visible.emoji}</span>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">{visible.title}</div>
              <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
                {visible.body}
              </p>
            </div>
            <span className="text-[10px] text-muted-foreground shrink-0">now</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InAppToast;
