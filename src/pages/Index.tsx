import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useCalendarStore } from '@/store/useCalendarStore';
import { useIsMobile } from '@/hooks/use-mobile';
import { supabase } from '@/integrations/supabase/client';
import Onboarding from '@/components/Onboarding';
import DayView from '@/components/DayView';
import WeekView from '@/components/WeekView';
import TaskPanel from '@/components/TaskPanel';
import BottomNav from '@/components/BottomNav';
import DesktopLayout from '@/components/DesktopLayout';
import ProfileScreen from '@/components/ProfileScreen';

const tabVariants = {
  initial: (direction: number) => ({
    opacity: 0,
    x: direction > 0 ? 60 : -60,
    backgroundColor: 'hsl(225 27% 6%)',
  }),
  animate: {
    opacity: 1,
    x: 0,
    backgroundColor: 'hsl(225 27% 6%)',
    transition: { duration: 0.2, ease: 'easeOut' as const },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction > 0 ? -40 : 40,
    backgroundColor: 'hsl(225 27% 6%)',
    transition: { duration: 0.15, ease: 'easeIn' as const },
  }),
};

const tabOrder = ['day', 'tasks', 'profile'];

const Index = () => {
  const { onboarded, setOnboarded, setAiRevealed, activeTab, viewMode, loadGoogleEvents } = useCalendarStore();
  const isMobile = useIsMobile();
  const [prevTab, setPrevTab] = React.useState(activeTab);
  const [sessionChecked, setSessionChecked] = React.useState(false);
  const direction = tabOrder.indexOf(activeTab) - tabOrder.indexOf(prevTab);

  // On mount, check if user already completed onboarding and has an active session
  React.useEffect(() => {
    const checkSession = async () => {
      // Handle OAuth redirect: Supabase parses the hash fragment automatically
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // User is signed in
        if (session.provider_token) {
          // Fresh sign-in or redirect — cache the Google token immediately
          localStorage.setItem('smartcal-google-token', session.provider_token);
          localStorage.setItem('smartcal-google-token-saved-at', Date.now().toString());
        }
        
        const savedOnboarded = localStorage.getItem('smartcal-onboarded') === 'true';
        if (savedOnboarded && !onboarded) {
          setOnboarded(true);
          setAiRevealed(true);
        }
      }
      setSessionChecked(true);
    };
    checkSession();
  }, []);

  React.useEffect(() => {
    setPrevTab(activeTab);
  }, [activeTab]);

  // Listen for auth changes and load Google Calendar events
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.provider_token) {
        loadGoogleEvents();
      }
    });

    // Also try on mount (in case already signed in)
    loadGoogleEvents();

    // Auto-refresh every 5 minutes
    const interval = setInterval(() => {
      loadGoogleEvents();
    }, 5 * 60 * 1000);

    return () => {
      subscription.unsubscribe();
      clearInterval(interval);
    };
  }, [loadGoogleEvents]);

  const handleOnboardingComplete = () => {
    setOnboarded(true);
    // Delay AI reveal to create the staggered animation effect
    setTimeout(() => setAiRevealed(true), 1500);
  };

  if (!onboarded) {
    return <Onboarding onComplete={handleOnboardingComplete} />;
  }

  // Use desktop layout if viewMode is desktop, or auto-detect from screen size when 'auto'
  const useDesktop = viewMode === 'desktop' || (viewMode === 'auto' && !isMobile);

  if (useDesktop) {
    return <DesktopLayout />;
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'tasks':
        return <TaskPanel />;
      case 'profile':
        return <ProfileScreen />;
      case 'week':
        return <WeekView />;
      default:
        return <DayView />;
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden">
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={activeTab}
          custom={direction}
          variants={tabVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          className="min-h-screen"
        >
          {renderTab()}
        </motion.div>
      </AnimatePresence>
      <BottomNav />
    </div>
  );
};

export default Index;
