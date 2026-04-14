import React, { useEffect } from 'react';
import { useCalendarStore } from '@/store/useCalendarStore';
import { supabase } from '@/integrations/supabase/client';
import Onboarding from '@/components/Onboarding';
import AppLayout from '@/components/AppLayout';

const Index = () => {
  const { onboarded, setOnboarded, setAiRevealed, loadGoogleEvents } = useCalendarStore();
  const [sessionChecked, setSessionChecked] = React.useState(false);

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

  // Unified Architecture: AppLayout intelligently scales for Desktop and Mobile natively.
  return <AppLayout />;
};

export default Index;
