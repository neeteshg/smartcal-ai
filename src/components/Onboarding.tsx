import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Import, GraduationCap, Footprints, Bike, Car, ArrowRight, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProfileStore } from '@/store/useProfileStore';
import { useCalendarStore } from '@/store/useCalendarStore';
import { supabase } from '@/integrations/supabase/client';
import { parseIcsFile } from '@/lib/icsParser';

interface OnboardingProps {
  onComplete: () => void;
}

const pageVariants = {
  enter: { opacity: 0, x: 80 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -80 },
};

/* ──────────────────── SCREEN 1: WELCOME ──────────────────── */

const WelcomeScreen: React.FC<{ onNext: () => void }> = ({ onNext }) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const addEvent = useCalendarStore((s) => s.addEvent);
  const setIcsImported = useCalendarStore((s) => s.setIcsImported);

  const handleIcsImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = reader.result as string;
      const events = parseIcsFile(text);
      events.forEach((ev) => addEvent(ev));
      setIcsImported(true);
      onNext();
    };
    reader.readAsText(file);
  };

  const handleGoogleSignIn = async () => {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        scopes: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.readonly',
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });
  };

  return (
    <div className="flex flex-col items-center justify-center h-full px-8 text-center">
      {/* Logo with cyan glow */}
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', damping: 14, stiffness: 180, delay: 0.1 }}
        className="w-24 h-24 mb-6 rounded-3xl bg-primary/10 flex items-center justify-center"
        style={{ boxShadow: '0 0 30px hsl(191 100% 50% / 0.25), 0 0 60px hsl(191 100% 50% / 0.1)' }}
      >
        <motion.div
          animate={{ rotate: [0, 5, -5, 0] }}
          transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
        >
          <GraduationCap className="w-12 h-12 text-primary" />
        </motion.div>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25 }}
        className="text-3xl font-bold mb-2 text-foreground"
      >
        SmartCal
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="text-sm text-muted-foreground mb-2 max-w-[260px]"
      >
        Your AI-Powered Study Companion
      </motion.p>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-xs text-muted-foreground/70 mb-4 max-w-[300px] leading-relaxed"
      >
        Your calendar learns your campus, your classes, and your rhythm — so when plans change, your whole day rebalances in one tap.
      </motion.p>

      {/* Value prop benefit pills */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="flex flex-wrap justify-center gap-2 mb-8"
      >
        {[
          { label: 'Auto-detects conflicts', color: 'hsl(var(--destructive))' },
          { label: 'Fills gaps smartly', color: 'hsl(var(--cal-orange))' },
          { label: 'Knows your campus', color: 'hsl(var(--secondary))' },
        ].map((pill, i) => (
          <motion.span
            key={pill.label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7 + i * 0.08 }}
            className="flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1.5 rounded-full border border-border bg-card text-muted-foreground"
          >
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: pill.color }} />
            {pill.label}
          </motion.span>
        ))}
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="w-full max-w-[280px] space-y-4"
      >
        <Button
          onClick={handleGoogleSignIn}
          className="w-full h-12 rounded-[10px] text-base font-semibold gap-2"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
            <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          Sign in with Google
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".ics"
          className="hidden"
          onChange={handleIcsImport}
        />
        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors group"
        >
          <Import className="w-3.5 h-3.5" />
          <span className="group-hover:underline decoration-primary underline-offset-2">
            Import calendar file
          </span>
        </button>
      </motion.div>

      {/* Decorative feature pills */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
        className="flex flex-wrap justify-center gap-2 mt-10"
      >
        {['🚶 Travel Time', '🍽️ Meal Breaks', '📚 Study Blocks', '⚡ AI Powered'].map((label, i) => (
          <motion.span
            key={label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.9 + i * 0.08 }}
            className="text-[10px] font-medium text-muted-foreground bg-card border border-border px-2.5 py-1 rounded-full"
          >
            {label}
          </motion.span>
        ))}
      </motion.div>
    </div>
  );
};

/* ──────────────────── SCREEN 2: QUICK PERSONALIZATION ──────────────────── */

type PeakHour = 'Morning' | 'Afternoon' | 'Evening' | 'Night';
type TransportMode = 'Walk' | 'Bike' | 'Drive';

const peakOptions: { label: PeakHour; emoji: string }[] = [
  { label: 'Morning', emoji: '🌅' },
  { label: 'Afternoon', emoji: '☀️' },
  { label: 'Evening', emoji: '🌆' },
  { label: 'Night', emoji: '🌙' },
];

const transportOptions: { label: TransportMode; icon: React.ReactNode; desc: string }[] = [
  { label: 'Walk', icon: <Footprints className="w-4 h-4" />, desc: '~15 min/mi' },
  { label: 'Bike', icon: <Bike className="w-4 h-4" />, desc: '~5 min/mi' },
  { label: 'Drive', icon: <Car className="w-4 h-4" />, desc: '~2 min/mi' },
];

const universities = [
  'University of Southern California (USC)', 'UCLA', 'Stanford', 'UC Berkeley',
  'MIT', 'Harvard', 'Caltech', 'Yale', 'Columbia', 'Princeton',
  'Duke', 'NYU', 'Georgia Tech', 'University of Michigan', 'Carnegie Mellon',
];

const NeonPill: React.FC<{
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ active, onClick, children }) => (
  <motion.button
    whileTap={{ scale: 0.96 }}
    onClick={onClick}
    className={`px-4 py-2.5 rounded-[20px] text-sm font-medium border transition-all duration-200 ${
      active
        ? 'bg-primary/15 border-primary/50 text-primary'
        : 'bg-transparent border-border text-muted-foreground hover:border-muted-foreground/30'
    }`}
    style={active ? { boxShadow: '0 0 10px hsl(191 100% 50% / 0.25)' } : undefined}
  >
    {children}
  </motion.button>
);

const PersonalizationScreen: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
  const [selectedPeaks, setSelectedPeaks] = useState<PeakHour[]>(['Morning']);
  const [transport, setTransport] = useState<TransportMode>('Walk');
  const [uni, setUni] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [showHousingDropdown, setShowHousingDropdown] = useState(false);
  const updateProfile = useProfileStore((s) => s.updateProfile);
  const updatePreferences = useProfileStore((s) => s.updatePreferences);
  const loadGoogleEvents = useCalendarStore((s) => s.loadGoogleEvents);

  const togglePeak = (p: PeakHour) => {
    setSelectedPeaks((prev) =>
      prev.includes(p) ? (prev.length > 1 ? prev.filter((x) => x !== p) : prev) : [...prev, p]
    );
  };

  const filtered = uni
    ? universities.filter((u) => u.toLowerCase().includes(uni.toLowerCase()))
    : universities;

  const handleComplete = async () => {
    updatePreferences({
      peakStudyHours: selectedPeaks[0],
      walkingSpeed: transport === 'Walk' ? 'Normal' : transport === 'Bike' ? 'Fast' : 'Fast',
    });
    if (uni) updateProfile({ university: uni });
    if (homeAddress) {
      updatePreferences({ homeAddress });
    }

    // Mark onboarding complete
    localStorage.setItem('smartcal-onboarded', 'true');

    // Fetch real Google Calendar events
    await loadGoogleEvents();

    onComplete();
  };

  return (
    <div className="flex flex-col h-full px-6 pt-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-6"
      >
        <h2 className="text-2xl font-bold mb-1 text-foreground">Quick Personalization</h2>
        <p className="text-sm text-muted-foreground">Help SmartCal work smarter for you</p>
      </motion.div>

      <div className="flex-1 space-y-6 overflow-y-auto pb-4">
        {/* Peak Study Hours */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="ios-card p-4"
        >
          <label className="text-xs font-semibold text-muted-foreground mb-1.5 block">
            What are your peak study hours?
          </label>
          <p className="text-[10px] text-muted-foreground/60 mb-3">Tap multiple if you like</p>
          <div className="flex flex-wrap gap-2">
            {peakOptions.map((opt) => (
              <NeonPill
                key={opt.label}
                active={selectedPeaks.includes(opt.label)}
                onClick={() => togglePeak(opt.label)}
              >
                <span className="mr-1.5">{opt.emoji}</span>
                {opt.label}
              </NeonPill>
            ))}
          </div>
        </motion.div>

        {/* Transport Mode */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="ios-card p-4"
        >
          <label className="text-xs font-semibold text-muted-foreground mb-3 block">
            How do you get around campus?
          </label>
          <div className="flex gap-2">
            {transportOptions.map((opt) => {
              const active = transport === opt.label;
              return (
                <motion.button
                  key={opt.label}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setTransport(opt.label)}
                  className={`flex-1 p-3 rounded-[12px] flex flex-col items-center gap-1.5 border transition-all duration-200 ${
                    active
                      ? 'bg-primary/10 border-primary/50 text-primary'
                      : 'bg-input border-border text-muted-foreground hover:border-muted-foreground/30'
                  }`}
                  style={active ? { boxShadow: '0 0 10px hsl(191 100% 50% / 0.2)' } : undefined}
                >
                  {opt.icon}
                  <span className="text-xs font-medium">{opt.label}</span>
                  <span className="text-[9px] text-muted-foreground">{opt.desc}</span>
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        {/* University Selector */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="ios-card p-4 relative"
        >
          <label className="text-xs font-semibold text-muted-foreground mb-2.5 block">
            Your university
          </label>
          <Input
            placeholder="Search your university..."
            value={uni}
            onChange={(e) => {
              setUni(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            className="h-11 rounded-xl"
          />
          <AnimatePresence>
            {showDropdown && filtered.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute left-4 right-4 mt-1 bg-popover border border-border rounded-xl shadow-lg z-10 max-h-36 overflow-y-auto"
              >
                {filtered.slice(0, 5).map((u) => (
                  <button
                    key={u}
                    onClick={() => {
                      setUni(u);
                      setShowDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 text-sm hover:bg-card transition-colors first:rounded-t-xl last:rounded-b-xl ${
                      uni === u ? 'bg-primary/10 text-primary font-medium' : 'text-foreground'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Home / Living Location */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="ios-card p-4 relative"
        >
          <label className="text-xs font-semibold text-muted-foreground mb-1 block">
            Where do you live?
          </label>
          <p className="text-[10px] text-muted-foreground/60 mb-2.5">Used to estimate your commute to campus</p>
          <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground z-10" />
            <Input
              placeholder="e.g. USC Village, off-campus apartment..."
              value={homeAddress}
              onChange={(e) => {
                setHomeAddress(e.target.value);
                setShowHousingDropdown(true);
              }}
              onFocus={() => setShowHousingDropdown(true)}
              className="h-11 rounded-xl pl-9"
            />
          </div>
          <AnimatePresence>
            {showHousingDropdown && (() => {
              const uscHousing = [
                'USC Village', 'Lorenzo', 'Gateway', 'University Park',
                'Parkside Arts & Humanities', 'Parkside International',
                'McCarthy Honors', 'Birnkrant', 'Fluor Tower', 'New North',
                'Trojan Hall', 'Off-campus apartment', 'Off-campus house',
              ];
              const filteredHousing = homeAddress
                ? uscHousing.filter((h) => h.toLowerCase().includes(homeAddress.toLowerCase()))
                : uscHousing;
              return filteredHousing.length > 0 ? (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute left-4 right-4 mt-1 bg-popover border border-border rounded-xl shadow-lg z-10 max-h-36 overflow-y-auto"
                >
                  {filteredHousing.slice(0, 6).map((h) => (
                    <button
                      key={h}
                      onClick={() => {
                        setHomeAddress(h);
                        setShowHousingDropdown(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 text-sm hover:bg-card transition-colors first:rounded-t-xl last:rounded-b-xl ${
                        homeAddress === h ? 'bg-primary/10 text-primary font-medium' : 'text-foreground'
                      }`}
                    >
                      {h}
                    </button>
                  ))}
                </motion.div>
              ) : null;
            })()}
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Bottom actions */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="py-6 space-y-3"
      >
        <Button
          onClick={handleComplete}
          className="w-full h-12 rounded-[10px] text-base font-semibold gap-2"
        >
          <Sparkles className="w-4 h-4" /> Start Using SmartCal
        </Button>
        <button
          onClick={handleComplete}
          className="w-full text-xs text-muted-foreground text-center hover:text-foreground transition-colors"
        >
          Set up later in Settings
        </button>
      </motion.div>
    </div>
  );
};

/* ──────────────────── MAIN ONBOARDING FLOW ──────────────────── */

type FlowStep = 'welcome' | 'personalize';

const Onboarding: React.FC<OnboardingProps> = ({ onComplete }) => {
  const [step, setStep] = useState<FlowStep>('welcome');

  // Listen for auth state changes — auto-advance to personalization after Google sign-in
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session && step === 'welcome') {
        setStep('personalize');
      }
    });

    // Also check if already signed in on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session && step === 'welcome') {
        setStep('personalize');
      }
    });

    return () => subscription.unsubscribe();
  }, [step]);

  return (
    <div className="h-[100dvh] max-w-md mx-auto bg-background flex flex-col overflow-hidden">
      {/* Progress indicator */}
      <div className="px-6 pt-12 pb-1">
        <div className="h-1 bg-border rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-primary rounded-full"
            animate={{ width: step === 'welcome' ? '50%' : '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            style={{ boxShadow: '0 0 6px hsl(var(--primary) / 0.2)' }}
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          variants={pageVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.3, ease: 'easeInOut' }}
          className="flex-1 overflow-hidden"
        >
          {step === 'welcome' ? (
            <WelcomeScreen onNext={() => setStep('personalize')} />
          ) : (
            <PersonalizationScreen onComplete={onComplete} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default Onboarding;
