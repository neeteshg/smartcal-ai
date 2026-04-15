import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Star, Send, CheckCircle, ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';

const FEATURES = [
  'Voice-first event creation',
  'AI conflict resolution',
  'Calendar Health Score',
  'Smart meal/study planners',
  'Google Calendar sync',
  'Other',
];

const SWITCH_OPTIONS = [
  "Yes, I'd switch today",
  'Maybe, with a few improvements',
  "No (please explain below)",
];

const Feedback: React.FC = () => {
  const navigate = useNavigate();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [bestFeature, setBestFeature] = useState('');
  const [painPoints, setPainPoints] = useState('');
  const [featureWish, setFeatureWish] = useState('');
  const [wouldSwitch, setWouldSwitch] = useState('');
  const [other, setOther] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const payload = {
      rating,
      bestFeature,
      painPoints,
      featureWish,
      wouldSwitch,
      other,
      submittedAt: new Date().toISOString(),
    };

    // Try saving to Supabase; fall back to localStorage
    try {
      const { error } = await supabase.from('feedback').insert([payload]);
      if (error) throw error;
    } catch {
      const existing = JSON.parse(localStorage.getItem('smartcal-feedback') || '[]');
      existing.push(payload);
      localStorage.setItem('smartcal-feedback', JSON.stringify(existing));
    }

    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg"
      >
        {/* Back button */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to SmartCal
        </button>

        <AnimatePresence mode="wait">
          {submitted ? (
            <motion.div
              key="thanks"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-20"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.1 }}
              >
                <CheckCircle className="w-16 h-16 mx-auto mb-4" style={{ color: 'hsl(var(--accent))' }} />
              </motion.div>
              <h2 className="text-2xl font-bold mb-2">Thank you!</h2>
              <p className="text-muted-foreground">Your feedback directly shapes what we build next.</p>
            </motion.div>
          ) : (
            <motion.form
              key="form"
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              <div>
                <h1 className="text-2xl font-bold mb-1">SmartCal.ai Feedback</h1>
                <p className="text-sm text-muted-foreground">
                  Thanks for trying SmartCal! This takes about 2 minutes.
                </p>
              </div>

              {/* Q1: Rating */}
              <div className="rounded-xl p-5" style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}>
                <label className="text-sm font-semibold block mb-3">
                  How would you rate your overall experience? <span className="text-destructive">*</span>
                </label>
                <div className="flex gap-2 justify-center">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <motion.button
                      key={n}
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      onMouseEnter={() => setHoverRating(n)}
                      onMouseLeave={() => setHoverRating(0)}
                      onClick={() => setRating(n)}
                      className="p-1.5 transition-transform"
                    >
                      <Star
                        className="w-8 h-8 transition-colors"
                        fill={n <= (hoverRating || rating) ? 'hsl(var(--accent))' : 'transparent'}
                        stroke={n <= (hoverRating || rating) ? 'hsl(var(--accent))' : 'hsl(var(--muted-foreground))'}
                      />
                    </motion.button>
                  ))}
                </div>
                <div className="flex justify-between text-[10px] text-muted-foreground mt-1 px-1">
                  <span>Poor</span>
                  <span>Excellent</span>
                </div>
              </div>

              {/* Q2: Best feature */}
              <div className="rounded-xl p-5" style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}>
                <label className="text-sm font-semibold block mb-3">Which feature stood out the most?</label>
                <div className="flex flex-wrap gap-2">
                  {FEATURES.map((f) => (
                    <motion.button
                      key={f}
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setBestFeature(f)}
                      className={`text-xs font-medium px-3.5 py-2 rounded-full border transition-all ${
                        bestFeature === f
                          ? 'bg-primary/10 border-primary/40 text-primary'
                          : 'bg-muted/30 border-border/50 text-muted-foreground hover:border-border'
                      }`}
                    >
                      {f}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Q3: Pain points */}
              <div className="rounded-xl p-5" style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}>
                <label className="text-sm font-semibold block mb-2">What felt confusing or didn't work well?</label>
                <textarea
                  value={painPoints}
                  onChange={(e) => setPainPoints(e.target.value)}
                  placeholder="Be as specific as possible..."
                  rows={3}
                  className="w-full rounded-lg bg-background border border-border/50 px-3 py-2.5 text-sm focus:ring-2 focus:ring-ring outline-none resize-none"
                />
              </div>

              {/* Q4: Feature wish */}
              <div className="rounded-xl p-5" style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}>
                <label className="text-sm font-semibold block mb-2">What's one feature you wish existed?</label>
                <textarea
                  value={featureWish}
                  onChange={(e) => setFeatureWish(e.target.value)}
                  placeholder="Dream big..."
                  rows={3}
                  className="w-full rounded-lg bg-background border border-border/50 px-3 py-2.5 text-sm focus:ring-2 focus:ring-ring outline-none resize-none"
                />
              </div>

              {/* Q5: Would switch */}
              <div className="rounded-xl p-5" style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}>
                <label className="text-sm font-semibold block mb-3">Would you use SmartCal over your current calendar?</label>
                <div className="space-y-2">
                  {SWITCH_OPTIONS.map((opt) => (
                    <motion.button
                      key={opt}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setWouldSwitch(opt)}
                      className={`w-full text-left text-sm px-4 py-3 rounded-xl border transition-all ${
                        wouldSwitch === opt
                          ? 'bg-primary/10 border-primary/40 text-foreground font-medium'
                          : 'bg-muted/20 border-border/40 text-muted-foreground hover:border-border'
                      }`}
                    >
                      {opt}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Q6: Anything else */}
              <div className="rounded-xl p-5" style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}>
                <label className="text-sm font-semibold block mb-2">Anything else you'd like to share?</label>
                <textarea
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                  placeholder="Optional"
                  rows={3}
                  className="w-full rounded-lg bg-background border border-border/50 px-3 py-2.5 text-sm focus:ring-2 focus:ring-ring outline-none resize-none"
                />
              </div>

              {/* Submit */}
              <motion.button
                type="submit"
                disabled={rating === 0 || submitting}
                whileTap={{ scale: 0.97 }}
                className="w-full h-12 rounded-xl text-base font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-40"
                style={{
                  backgroundColor: 'hsl(var(--primary))',
                  color: 'hsl(var(--primary-foreground))',
                }}
              >
                {submitting ? 'Submitting...' : <><Send className="w-4 h-4" /> Submit Feedback</>}
              </motion.button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default Feedback;
