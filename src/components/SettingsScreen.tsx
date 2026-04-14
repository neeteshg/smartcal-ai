import React, { useState } from 'react';
import { Smartphone, MonitorIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Switch } from '@/components/ui/switch';
import {
  ChevronLeft,
  MapPin,
  Star,
  Home,
  Plus,
  Trash2,
  Download,
  RotateCcw,
  Shield,
  FileText,
  Copy,
  ChevronRight,
} from 'lucide-react';
import { useCalendarStore, ViewMode } from '@/store/useCalendarStore';
import { useProfileStore } from '@/store/useProfileStore';

type Section = 'main' | 'privacy';

const stagger = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.04 } },
};
const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, damping: 22 } },
};

const cardBg = 'hsl(var(--card))';
const pageBg = 'hsl(var(--background))';
const textPrimary = 'hsl(var(--foreground))';
const textSecondary = 'hsl(var(--muted-foreground))';
const inputBg = 'hsl(var(--muted))';
const dividerColor = 'hsl(var(--border))';
const cyan = 'hsl(var(--primary))';

const SettingsScreen: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const setActiveTab = useCalendarStore((s) => s.setActiveTab);
  const {
    resetPreferences,
    clearAllData,
  } = useProfileStore();

  const [section, setSection] = useState<Section>('main');
  const goBack = () => {
    if (section !== 'main') setSection('main');
    else if (onBack) onBack();
    else setActiveTab('day');
  };

  const sectionTitle: Record<Section, string> = {
    main: 'Settings',
    privacy: 'Data & Privacy',
  };

  const PillButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode; activeColor?: string }> = ({
    active, onClick, children, activeColor,
  }) => (
    <motion.button
      whileTap={{ scale: 0.93 }}
      onClick={onClick}
      className="text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-colors flex-1 text-center"
      style={{
        backgroundColor: active ? (activeColor ? `${activeColor}15` : `${cyan}15`) : inputBg,
        color: active ? (activeColor || cyan) : textSecondary,
        boxShadow: active ? `0 0 0 1px ${activeColor || cyan}40` : 'none',
      }}
    >
      {children}
    </motion.button>
  );

  return (
    <div className="h-[100dvh] max-w-md lg:max-w-2xl mx-auto flex flex-col" style={{ backgroundColor: pageBg }}>
      {/* Header */}
      <header className="px-4 pt-12 pb-3 sticky top-0 z-30 border-b" style={{ backgroundColor: pageBg, borderColor: dividerColor }}>
        <div className="flex items-center gap-3">
          <motion.button whileTap={{ scale: 0.85 }} onClick={goBack} className="p-1" style={{ color: textSecondary }}>
            <ChevronLeft className="w-5 h-5" />
          </motion.button>
          <motion.h1
            key={section}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            className="text-lg font-bold"
            style={{ color: textPrimary }}
          >
            {sectionTitle[section]}
          </motion.h1>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto pb-24">
        <AnimatePresence mode="wait">
          {section === 'main' && (
            <motion.div
              key="main"
              variants={stagger}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, x: -30 }}
              className="px-4 py-4 space-y-5"
            >
              {/* General */}
              <motion.div variants={fadeUp}>
                <h3 className="text-xs font-semibold uppercase tracking-wider px-1 mb-2" style={{ color: textSecondary }}>
                  Appearance
                </h3>
                <div className="rounded-xl divide-y" style={{ backgroundColor: cardBg, borderColor: dividerColor }}>
                  {/* Preview Mode */}
                  <div className="px-4 py-3" style={{ borderColor: dividerColor }}>
                    <label className="text-[11px] font-medium" style={{ color: textSecondary }}>Preview Mode</label>
                    <div className="flex gap-1.5 mt-1.5">
                      {([
                        { mode: 'mobile' as ViewMode, label: 'Mobile', icon: <Smartphone className="w-4 h-4" /> },
                        { mode: 'desktop' as ViewMode, label: 'Desktop', icon: <MonitorIcon className="w-4 h-4" /> },
                      ]).map((opt) => {
                        const active = useCalendarStore.getState().viewMode === opt.mode;
                        return (
                          <motion.button
                            key={opt.mode}
                            whileTap={{ scale: 0.93 }}
                            onClick={() => useCalendarStore.getState().setViewMode(opt.mode)}
                            className="text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-colors flex-1 flex items-center justify-center gap-1.5"
                            style={{
                              backgroundColor: active ? `${cyan}15` : inputBg,
                              color: active ? cyan : textSecondary,
                              boxShadow: active ? `0 0 0 1px ${cyan}40` : 'none',
                            }}
                          >
                            {opt.icon}
                            {opt.label}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Quick links */}
              <motion.div variants={fadeUp}>
                <div className="rounded-xl divide-y" style={{ backgroundColor: cardBg, borderColor: dividerColor }}>
                  {[
                    { label: 'Data & Privacy', icon: Shield, target: 'privacy' as Section },
                  ].map((item) => (
                    <motion.button
                      key={item.label}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSection(item.target)}
                      className="w-full px-4 py-3.5 flex items-center justify-between"
                      style={{ borderColor: dividerColor }}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="w-4 h-4" style={{ color: textSecondary }} />
                        <span className="text-sm font-medium" style={{ color: textPrimary }}>{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {item.count !== undefined && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ backgroundColor: inputBg, color: textSecondary }}>
                            {item.count}
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4" style={{ color: 'hsl(225 14% 35%)' }} />
                      </div>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}

          {/* PRIVACY SECTION */}
          {section === 'privacy' && (
            <motion.div
              key="privacy"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="px-4 py-4 space-y-4"
            >
              <div className="rounded-xl divide-y" style={{ backgroundColor: cardBg, borderColor: dividerColor }}>
                <motion.button whileTap={{ scale: 0.98 }} className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-medium" style={{ color: textPrimary, borderColor: dividerColor }}>
                  <Download className="w-4 h-4" style={{ color: textSecondary }} />
                  Export Calendar Data
                </motion.button>
                <motion.button whileTap={{ scale: 0.98 }} className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-medium" style={{ color: textPrimary, borderColor: dividerColor }}>
                  <Trash2 className="w-4 h-4" style={{ color: textSecondary }} />
                  Clear AI Suggestions History
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={resetPreferences}
                  className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-medium"
                  style={{ color: textPrimary, borderColor: dividerColor }}
                >
                  <RotateCcw className="w-4 h-4" style={{ color: textSecondary }} />
                  Reset Preferences to Default
                </motion.button>
              </div>

              <div className="rounded-xl overflow-hidden" style={{ backgroundColor: cardBg }}>
                {!showDeleteConfirm ? (
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowDeleteConfirm(true)}
                    className="w-full px-4 py-3.5 flex items-center gap-3 text-sm font-medium"
                    style={{ color: 'hsl(350, 100%, 62%)' }}
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Account
                  </motion.button>
                ) : (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 space-y-3">
                    <div className="text-sm font-semibold" style={{ color: 'hsl(350, 100%, 62%)' }}>Are you sure?</div>
                    <p className="text-xs" style={{ color: textSecondary }}>
                      This will permanently delete all your data, preferences, and calendar events. This action cannot be undone.
                    </p>
                    <div className="flex gap-2">
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowDeleteConfirm(false)}
                        className="flex-1 text-xs font-semibold py-2 rounded-lg"
                        style={{ backgroundColor: inputBg, color: textSecondary }}
                      >
                        Cancel
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => { clearAllData(); setShowDeleteConfirm(false); }}
                        className="flex-1 text-xs font-semibold py-2 rounded-lg"
                        style={{ backgroundColor: 'hsl(350, 100%, 62%)', color: textPrimary }}
                      >
                        Delete Everything
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </div>

              <p className="text-[10px] text-center px-4 pt-2" style={{ color: textSecondary }}>
                SmartCal v1.0 • Your data is stored locally on this device
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default SettingsScreen;
