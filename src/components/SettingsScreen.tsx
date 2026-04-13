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
import {
  useProfileStore,
  PeakHours,
  SessionLength,
  BreakFrequency,
  WalkingSpeed,
} from '@/store/useProfileStore';

type Section = 'main' | 'locations' | 'templates' | 'privacy';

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
    preferences,
    locations,
    templates,
    updatePreferences,
    addLocation,
    removeLocation,
    toggleFavorite,
    setHome,
    saveTemplate,
    removeTemplate,
    resetPreferences,
    clearAllData,
  } = useProfileStore();

  const [section, setSection] = useState<Section>('main');
  const [showAddLocation, setShowAddLocation] = useState(false);
  const [newLocName, setNewLocName] = useState('');
  const [newLocIcon, setNewLocIcon] = useState('📍');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showTemplateName, setShowTemplateName] = useState(false);
  const [templateNameInput, setTemplateNameInput] = useState('');

  const locIcons = ['📍', '🏛️', '🔬', '📚', '🏃', '☕', '🍕', '🎭', '🏥', '⛪'];

  const goBack = () => {
    if (section !== 'main') setSection('main');
    else if (onBack) onBack();
    else setActiveTab('day');
  };

  const sectionTitle: Record<Section, string> = {
    main: 'Settings',
    locations: 'Saved Locations',
    templates: 'Schedule Templates',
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
              {/* Mascot Settings */}
              <motion.div variants={fadeUp}>
                <h3 className="text-xs font-semibold uppercase tracking-wider px-1 mb-2" style={{ color: textSecondary }}>
                  Mascot
                </h3>
                <div className="rounded-xl divide-y" style={{ backgroundColor: cardBg, borderColor: dividerColor }}>
                  <div className="px-4 py-3 flex items-center justify-between" style={{ borderColor: dividerColor }}>
                    <span className="text-sm font-medium" style={{ color: textPrimary }}>Show Cali</span>
                    <Switch defaultChecked />
                  </div>
                  <div className="px-4 py-3" style={{ borderColor: dividerColor }}>
                    <label className="text-[11px] font-medium" style={{ color: textSecondary }}>Personality</label>
                    <div className="flex gap-1.5 mt-1.5">
                      {(['Encouraging', 'Chill', 'Strict'] as const).map((p) => (
                        <PillButton key={p} active={p === 'Encouraging'} onClick={() => {}}>
                          {p}
                        </PillButton>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Productivity */}
              <motion.div variants={fadeUp}>
                <h3 className="text-xs font-semibold uppercase tracking-wider px-1 mb-2" style={{ color: textSecondary }}>
                  Study Preferences
                </h3>
                <div className="rounded-xl divide-y" style={{ backgroundColor: cardBg, borderColor: dividerColor }}>
                  <div className="px-4 py-3" style={{ borderColor: dividerColor }}>
                    <label className="text-[11px] font-medium" style={{ color: textSecondary }}>Peak Study Hours</label>
                    <div className="flex gap-1.5 mt-1.5">
                      {(['Morning', 'Afternoon', 'Evening', 'Night'] as PeakHours[]).map((h) => (
                        <PillButton
                          key={h}
                          active={preferences.peakStudyHours === h}
                          onClick={() => updatePreferences({ peakStudyHours: h })}
                          activeColor="hsl(32, 100%, 50%)"
                        >
                          {h}
                        </PillButton>
                      ))}
                    </div>
                  </div>
                  <div className="px-4 py-3" style={{ borderColor: dividerColor }}>
                    <label className="text-[11px] font-medium" style={{ color: textSecondary }}>Session Length</label>
                    <div className="flex gap-1.5 mt-1.5">
                      {(['30min', '1hr', '2hr', '3hr'] as SessionLength[]).map((l) => (
                        <PillButton key={l} active={preferences.sessionLength === l} onClick={() => updatePreferences({ sessionLength: l })}>
                          {l}
                        </PillButton>
                      ))}
                    </div>
                  </div>
                  <div className="px-4 py-3" style={{ borderColor: dividerColor }}>
                    <label className="text-[11px] font-medium" style={{ color: textSecondary }}>Break Frequency</label>
                    <div className="flex gap-1.5 mt-1.5">
                      {(['30min', '1hr', '2hr'] as BreakFrequency[]).map((b) => (
                        <PillButton key={b} active={preferences.breakFrequency === b} onClick={() => updatePreferences({ breakFrequency: b })}>
                          Every {b}
                        </PillButton>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* General */}
              <motion.div variants={fadeUp}>
                <h3 className="text-xs font-semibold uppercase tracking-wider px-1 mb-2" style={{ color: textSecondary }}>
                  General
                </h3>
                <div className="rounded-xl divide-y" style={{ backgroundColor: cardBg, borderColor: dividerColor }}>
                  {/* Walking speed */}
                  <div className="px-4 py-3" style={{ borderColor: dividerColor }}>
                    <label className="text-[11px] font-medium" style={{ color: textSecondary }}>
                      Walking Speed <span style={{ opacity: 0.5 }}>(affects travel times)</span>
                    </label>
                    <div className="flex gap-1.5 mt-1.5">
                      {(['Slow', 'Normal', 'Fast'] as WalkingSpeed[]).map((w) => (
                        <PillButton key={w} active={preferences.walkingSpeed === w} onClick={() => updatePreferences({ walkingSpeed: w })}>
                          {w === 'Slow' && '🐢 '}{w === 'Normal' && '🚶 '}{w === 'Fast' && '🏃 '}{w}
                        </PillButton>
                      ))}
                    </div>
                  </div>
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
                    { label: 'Saved Locations', icon: MapPin, target: 'locations' as Section, count: locations.length },
                    { label: 'Schedule Templates', icon: FileText, target: 'templates' as Section, count: templates.length },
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

          {/* LOCATIONS SECTION */}
          {section === 'locations' && (
            <motion.div
              key="locations"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="px-4 py-4 space-y-3"
            >
              {locations.filter((l) => l.isHome).length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider px-1 mb-2" style={{ color: textSecondary }}>Home</h3>
                  {locations.filter((l) => l.isHome).map((loc) => (
                    <div key={loc.id} className="rounded-xl p-3 flex items-center gap-3" style={{ backgroundColor: cardBg }}>
                      <span className="text-xl">{loc.icon}</span>
                      <div className="flex-1">
                        <div className="text-sm font-semibold flex items-center gap-1.5" style={{ color: textPrimary }}>
                          {loc.name}
                          <Home className="w-3 h-3" style={{ color: cyan }} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {locations.filter((l) => l.isFavorite && !l.isHome).length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider px-1 mb-2" style={{ color: textSecondary }}>Favorites</h3>
                  <div className="rounded-xl divide-y" style={{ backgroundColor: cardBg, borderColor: dividerColor }}>
                    {locations.filter((l) => l.isFavorite && !l.isHome).map((loc) => (
                      <div key={loc.id} className="px-4 py-3 flex items-center gap-3" style={{ borderColor: dividerColor }}>
                        <span className="text-lg">{loc.icon}</span>
                        <span className="text-sm font-medium flex-1" style={{ color: textPrimary }}>{loc.name}</span>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={() => toggleFavorite(loc.id)}>
                          <Star className="w-4 h-4 fill-current" style={{ color: 'hsl(51, 100%, 62%)' }} />
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={() => setHome(loc.id)}>
                          <Home className="w-4 h-4" style={{ color: textSecondary }} />
                        </motion.button>
                        <motion.button whileTap={{ scale: 0.85 }} onClick={() => removeLocation(loc.id)}>
                          <Trash2 className="w-4 h-4" style={{ color: 'hsl(350, 100%, 62%, 0.6)' }} />
                        </motion.button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider px-1 mb-2" style={{ color: textSecondary }}>All Locations</h3>
                <div className="rounded-xl divide-y" style={{ backgroundColor: cardBg, borderColor: dividerColor }}>
                  {locations.filter((l) => !l.isFavorite && !l.isHome).map((loc) => (
                    <div key={loc.id} className="px-4 py-3 flex items-center gap-3" style={{ borderColor: dividerColor }}>
                      <span className="text-lg">{loc.icon}</span>
                      <span className="text-sm font-medium flex-1" style={{ color: textPrimary }}>{loc.name}</span>
                      <motion.button whileTap={{ scale: 0.85 }} onClick={() => toggleFavorite(loc.id)}>
                        <Star className="w-4 h-4" style={{ color: 'hsl(225 14% 35%)' }} />
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.85 }} onClick={() => setHome(loc.id)}>
                        <Home className="w-4 h-4" style={{ color: 'hsl(225 14% 35%)' }} />
                      </motion.button>
                      <motion.button whileTap={{ scale: 0.85 }} onClick={() => removeLocation(loc.id)}>
                        <Trash2 className="w-4 h-4" style={{ color: 'hsl(350, 100%, 62%, 0.6)' }} />
                      </motion.button>
                    </div>
                  ))}
                </div>
              </div>

              <AnimatePresence>
                {showAddLocation ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="rounded-xl p-4 space-y-3 overflow-hidden"
                    style={{ backgroundColor: cardBg }}
                  >
                    <div className="text-xs font-semibold" style={{ color: textSecondary }}>New Location</div>
                    <div className="flex gap-2 flex-wrap">
                      {locIcons.map((ic) => (
                        <motion.button
                          key={ic}
                          whileTap={{ scale: 0.85 }}
                          onClick={() => setNewLocIcon(ic)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-sm"
                          style={{
                            backgroundColor: newLocIcon === ic ? `${cyan}15` : inputBg,
                            boxShadow: newLocIcon === ic ? `0 0 0 2px ${cyan}50` : 'none',
                          }}
                        >
                          {ic}
                        </motion.button>
                      ))}
                    </div>
                    <input
                      value={newLocName}
                      onChange={(e) => setNewLocName(e.target.value)}
                      placeholder="Building name..."
                      className="w-full text-sm rounded-lg px-3 py-2 outline-none border"
                      style={{ backgroundColor: inputBg, borderColor: dividerColor, color: textPrimary }}
                    />
                    <div className="flex gap-2">
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowAddLocation(false)}
                        className="flex-1 text-xs font-semibold py-2 rounded-lg"
                        style={{ backgroundColor: inputBg, color: textSecondary }}
                      >
                        Cancel
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          if (newLocName.trim()) {
                            addLocation({ name: newLocName.trim(), icon: newLocIcon, isHome: false, isFavorite: false });
                            setNewLocName('');
                            setShowAddLocation(false);
                          }
                        }}
                        className="flex-1 text-xs font-semibold py-2 rounded-lg"
                        style={{ backgroundColor: cyan, color: 'hsl(var(--background))' }}
                      >
                        Add
                      </motion.button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setShowAddLocation(true)}
                    className="w-full rounded-xl p-3 flex items-center justify-center gap-2 text-sm font-semibold"
                    style={{ backgroundColor: cardBg, color: cyan }}
                  >
                    <Plus className="w-4 h-4" /> Add New Location
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* TEMPLATES SECTION */}
          {section === 'templates' && (
            <motion.div
              key="templates"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              className="px-4 py-4 space-y-3"
            >
              {templates.length === 0 && (
                <div className="text-center py-16">
                  <FileText className="w-10 h-10 mx-auto mb-3 float-animation" style={{ color: 'hsl(225 14% 35%)' }} />
                  <p className="text-sm" style={{ color: textSecondary }}>No templates saved yet</p>
                </div>
              )}

              {templates.map((tpl) => (
                <motion.div
                  key={tpl.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl p-4"
                  style={{ backgroundColor: cardBg }}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-semibold" style={{ color: textPrimary }}>{tpl.name}</div>
                      <div className="text-[11px] mt-0.5" style={{ color: textSecondary }}>
                        {tpl.eventCount} events • Created{' '}
                        {tpl.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                    </div>
                    <motion.button whileTap={{ scale: 0.85 }} onClick={() => removeTemplate(tpl.id)}>
                      <Trash2 className="w-4 h-4" style={{ color: 'hsl(350, 100%, 62%, 0.6)' }} />
                    </motion.button>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      className="flex-1 text-[11px] font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1"
                      style={{ backgroundColor: cyan, color: 'hsl(var(--background))' }}
                    >
                      <Download className="w-3 h-3" /> Load
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      className="flex-1 text-[11px] font-semibold py-1.5 rounded-lg flex items-center justify-center gap-1"
                      style={{ backgroundColor: inputBg, color: textSecondary }}
                    >
                      <Copy className="w-3 h-3" /> Share
                    </motion.button>
                  </div>
                </motion.div>
              ))}

              <AnimatePresence>
                {showTemplateName ? (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="rounded-xl p-4 space-y-3 overflow-hidden"
                    style={{ backgroundColor: cardBg }}
                  >
                    <input
                      autoFocus
                      value={templateNameInput}
                      onChange={(e) => setTemplateNameInput(e.target.value)}
                      placeholder="Template name..."
                      className="w-full text-sm rounded-lg px-3 py-2 outline-none border"
                      style={{ backgroundColor: inputBg, borderColor: dividerColor, color: textPrimary }}
                    />
                    <div className="flex gap-2">
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setShowTemplateName(false)}
                        className="flex-1 text-xs font-semibold py-2 rounded-lg"
                        style={{ backgroundColor: inputBg, color: textSecondary }}
                      >
                        Cancel
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          if (templateNameInput.trim()) {
                            saveTemplate(templateNameInput.trim(), 10);
                            setTemplateNameInput('');
                            setShowTemplateName(false);
                          }
                        }}
                        className="flex-1 text-xs font-semibold py-2 rounded-lg"
                        style={{ backgroundColor: cyan, color: 'hsl(var(--background))' }}
                      >
                        Save
                      </motion.button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.button
                    whileTap={{ scale: 0.97 }}
                    onClick={() => setShowTemplateName(true)}
                    className="w-full rounded-xl p-3 flex items-center justify-center gap-2 text-sm font-semibold"
                    style={{ backgroundColor: cardBg, color: cyan }}
                  >
                    <Plus className="w-4 h-4" /> Save Current as Template
                  </motion.button>
                )}
              </AnimatePresence>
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
