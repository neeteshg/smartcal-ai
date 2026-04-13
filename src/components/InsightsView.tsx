import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, TrendingUp, TrendingDown, CheckCircle2, XCircle,
  BookOpen, UtensilsCrossed, Star, ChevronDown, ChevronUp,
} from 'lucide-react';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  BarChart, Bar,
} from 'recharts';
import { useCalendarStore } from '@/store/useCalendarStore';
import { weeklyInsights } from '@/lib/data';
import StudyDashboard from './StudyDashboard';
import StudyPlannerSheet from './StudyPlannerSheet';
import MealDashboard from './MealDashboard';
import MealPlannerSheet from './MealPlannerSheet';

/* ─── Helpers ─── */

const AnimatedNumber: React.FC<{ value: number; decimals?: number }> = ({ value, decimals = 0 }) => {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const dur = 800;
    const start = performance.now();
    const animate = (now: number) => {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(eased * value);
      if (p < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value]);
  return <>{display.toFixed(decimals)}</>;
};

const scoreColor = (score: number) => {
  if (score >= 8) return { stroke: 'hsl(155, 100%, 50%)', shadow: '0 0 14px hsl(155 100% 50% / 0.4)' };
  if (score >= 5) return { stroke: 'hsl(51, 100%, 62%)', shadow: '0 0 14px hsl(51 100% 62% / 0.4)' };
  return { stroke: 'hsl(350, 100%, 62%)', shadow: '0 0 14px hsl(350 100% 62% / 0.4)' };
};

/* ─── Circular Progress Ring ─── */

const HealthRing: React.FC<{ score: number }> = ({ score }) => {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const progress = (score / 10) * circumference;
  const { stroke, shadow } = scoreColor(score);

  return (
    <div className="relative w-32 h-32">
      <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="hsl(224, 19%, 20%)" strokeWidth="8" />
        <motion.circle
          cx="60" cy="60" r={radius} fill="none"
          stroke={stroke}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference - progress }}
          transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
          style={{
            filter: `drop-shadow(${shadow.replace('box-shadow: ', '')})`,
          }}
        />
        {/* Glow intensifies as ring fills */}
        <motion.circle
          cx="60" cy="60" r={radius} fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference, opacity: 0 }}
          animate={{ strokeDashoffset: circumference - progress, opacity: 0.5 }}
          transition={{ duration: 1.5, ease: 'easeOut', delay: 0.3 }}
          style={{ filter: `blur(4px)` }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold text-foreground">
          <AnimatedNumber value={score} decimals={1} />
        </span>
        <span className="text-xs text-muted-foreground">/10</span>
      </div>
    </div>
  );
};

/* ─── Date Range Pills ─── */

type DateRange = 'week' | 'month' | 'custom';

const DateRangePills: React.FC<{ value: DateRange; onChange: (v: DateRange) => void }> = ({ value, onChange }) => (
  <div className="flex gap-1.5">
    {([['week', 'This Week'], ['month', 'This Month'], ['custom', 'Custom']] as const).map(([key, label]) => (
      <button
        key={key}
        onClick={() => onChange(key)}
        className={`text-[10px] font-semibold px-3 py-1.5 rounded-full border transition-all ${
          value === key
            ? 'bg-primary/15 border-primary/50 text-primary'
            : 'bg-transparent border-border text-muted-foreground'
        }`}
        style={value === key ? { boxShadow: '0 0 8px hsl(191 100% 50% / 0.2)' } : undefined}
      >
        {label}
      </button>
    ))}
  </div>
);

/* ─── Donut Chart ─── */

const DonutChart: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const data = weeklyInsights.timeBreakdown;
  const total = data.reduce((s, d) => s + d.hours, 0);

  return (
    <div className="ios-card p-4">
      <div className="text-sm font-semibold text-foreground mb-3">Time Breakdown</div>
      <div className="flex items-center gap-4">
        <div className="relative w-32 h-32 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%" cy="50%"
                innerRadius={32} outerRadius={56}
                paddingAngle={3}
                dataKey="hours"
                stroke="none"
                onMouseEnter={(_, i) => setActiveIndex(i)}
                onMouseLeave={() => setActiveIndex(null)}
                onClick={(_, i) => setActiveIndex(activeIndex === i ? null : i)}
              >
                {data.map((entry, i) => (
                  <Cell
                    key={entry.label}
                    fill={entry.color}
                    opacity={activeIndex === null || activeIndex === i ? 1 : 0.3}
                    style={{ cursor: 'pointer', transition: 'opacity 0.2s', filter: activeIndex === i ? `drop-shadow(0 0 6px ${entry.color})` : 'none' }}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            {activeIndex !== null ? (
              <>
                <span className="text-lg font-bold text-foreground">{data[activeIndex].hours}h</span>
                <span className="text-[8px] text-muted-foreground">{Math.round((data[activeIndex].hours / total) * 100)}%</span>
              </>
            ) : (
              <>
                <span className="text-lg font-bold text-foreground">{total.toFixed(0)}h</span>
                <span className="text-[8px] text-muted-foreground">Total</span>
              </>
            )}
          </div>
        </div>
        <div className="flex-1 space-y-2">
          {data.map((d, i) => (
            <button
              key={d.label}
              onClick={() => setActiveIndex(activeIndex === i ? null : i)}
              className={`flex items-center gap-2 w-full text-left rounded-lg px-1.5 py-1 transition-colors ${activeIndex === i ? 'bg-muted' : ''}`}
            >
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.color }} />
              <span className="text-[11px] text-muted-foreground flex-1">{d.label}</span>
              <span className="text-[11px] font-semibold text-foreground">{d.hours}h</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ─── Productivity Chart ─── */

const ProductivityChart: React.FC = () => {
  const data = weeklyInsights.productivityByHour.map((d) => ({
    ...d,
    label: `${d.hour > 12 ? d.hour - 12 : d.hour}${d.hour >= 12 ? 'p' : 'a'}`,
  }));
  const peakIdx = data.reduce((best, cur, i) => (cur.score > data[best].score ? i : best), 0);

  return (
    <div className="ios-card p-4">
      <div className="text-sm font-semibold text-foreground mb-1">Productivity Patterns</div>
      <p className="text-[10px] text-muted-foreground mb-3">Focus score by hour of day</p>
      <div className="h-36">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(224, 19%, 20%)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 8, fill: 'hsl(225, 16%, 35%)' }} axisLine={false} tickLine={false} interval={1} />
            <YAxis tick={{ fontSize: 8, fill: 'hsl(225, 16%, 35%)' }} axisLine={false} tickLine={false} domain={[0, 100]} />
            <Tooltip
              contentStyle={{
                background: 'hsl(var(--card))',
                border: '1px solid hsl(224, 19%, 20%)',
                borderRadius: '8px',
                fontSize: '11px',
                color: 'hsl(220, 20%, 95%)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
              }}
              formatter={(value: number) => [`${value}%`, 'Focus']}
            />
            <Area
              type="monotone"
              dataKey="score"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#prodGrad)"
              dot={(props: any) => {
                const { cx, cy, index } = props;
                if (index === peakIdx) {
                  return (
                    <g key={index}>
                      <circle cx={cx} cy={cy} r={5} fill="hsl(var(--primary))" style={{ filter: 'drop-shadow(0 0 4px hsl(191 100% 50% / 0.6))' }} />
                      <text x={cx} y={cy - 10} textAnchor="middle" fill="hsl(51, 100%, 62%)" fontSize={10}>★</text>
                    </g>
                  );
                }
                return <circle key={index} cx={cx} cy={cy} r={0} />;
              }}
              activeDot={{ r: 4, strokeWidth: 2, fill: 'hsl(224, 20%, 12%)', stroke: 'hsl(var(--primary))' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="flex items-center gap-1.5 mt-2 text-[10px] font-medium" style={{ color: 'hsl(51, 100%, 62%)' }}>
        <Star className="w-3 h-3" />
        Peak focus: {data[peakIdx].label} ({data[peakIdx].score}%)
      </div>
    </div>
  );
};

/* ─── AI Acceptance Card ─── */

const AcceptanceCard: React.FC = () => {
  const { suggestionsAccepted, suggestionsTotal, categoryAcceptance } = weeklyInsights;
  const acceptRate = Math.round((suggestionsAccepted / suggestionsTotal) * 100);

  return (
    <div className="ios-card p-4">
      <div className="flex items-baseline justify-between mb-3">
        <div>
          <div className="text-sm font-semibold text-foreground">AI Suggestion Rate</div>
          <div className="text-[10px] text-muted-foreground mt-0.5">You accepted {acceptRate}% of AI suggestions</div>
        </div>
        <span className="text-lg font-bold text-primary">{acceptRate}%</span>
      </div>
      <div className="space-y-2">
        {categoryAcceptance.map((cat) => {
          const rate = Math.round((cat.accepted / cat.total) * 100);
          const barColor = rate >= 70 ? 'hsl(155, 100%, 50%)' : rate >= 50 ? 'hsl(32, 100%, 50%)' : 'hsl(350, 100%, 62%)';
          return (
            <div key={cat.category} className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground w-24 truncate">{cat.category}</span>
              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${rate}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: barColor }}
                />
              </div>
              <div className="flex items-center gap-0.5 w-10 justify-end">
                {rate >= 70 ? <CheckCircle2 className="w-3 h-3" style={{ color: 'hsl(155, 100%, 50%)' }} /> : <XCircle className="w-3 h-3 text-muted-foreground" />}
                <span className="text-[10px] font-medium text-foreground">{rate}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ─── Weekly Comparison ─── */

const WeeklyComparison: React.FC = () => {
  const comparisons = [
    { label: 'Study time', diff: '+2.5 hrs', positive: true },
    { label: 'Break time', diff: '-30 min', positive: false },
    { label: 'Meals planned', diff: '+2', positive: true },
    { label: 'Conflicts', diff: '-1', positive: true },
  ];

  return (
    <div className="ios-card p-4">
      <div className="text-sm font-semibold text-foreground mb-3">vs. Last Week</div>
      <div className="grid grid-cols-2 gap-2">
        {comparisons.map((c) => (
          <div key={c.label} className="flex items-center gap-2 bg-muted/40 rounded-lg px-3 py-2">
            {c.positive ? (
              <TrendingUp className="w-3.5 h-3.5 shrink-0" style={{ color: 'hsl(155, 100%, 50%)' }} />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 shrink-0" style={{ color: 'hsl(350, 100%, 62%)' }} />
            )}
            <div>
              <div className="text-[10px] text-muted-foreground">{c.label}</div>
              <div className="text-xs font-semibold text-foreground">{c.diff}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ─── Main InsightsView ─── */

const InsightsView: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange>('week');
  const [showStudyPlanner, setShowStudyPlanner] = useState(false);
  const [showMealPlanner, setShowMealPlanner] = useState(false);
  const [insightsTab, setInsightsTab] = useState<'overview' | 'study' | 'meals'>('overview');
  const [healthExpanded, setHealthExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const { healthScore } = weeklyInsights;

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 600);
    return () => clearTimeout(t);
  }, []);

  const healthBreakdown = [
    { label: 'Balance', value: 8, color: 'hsl(var(--primary))' },
    { label: 'Breaks', value: 6.5, color: 'hsl(51, 100%, 62%)' },
    { label: 'Focus', value: 8.5, color: 'hsl(32, 100%, 50%)' },
    { label: 'Social', value: 7, color: 'hsl(276, 100%, 69%)' },
  ];

  return (
    <div className="h-[100dvh] max-w-md lg:max-w-3xl mx-auto bg-background flex flex-col">
      <header className="px-4 pt-safe-top pb-3 bg-card/90 backdrop-blur-xl sticky top-0 z-30 border-b border-border/40">
        <div className="pt-12 mb-3">
          <h1 className="text-xl font-bold tracking-tight text-foreground">Your Insights</h1>
          <p className="text-[11px] text-muted-foreground">AI-powered productivity analytics</p>
        </div>
        <div className="flex items-center justify-between">
          <DateRangePills value={dateRange} onChange={setDateRange} />
        </div>
        {/* Sub-tab switcher */}
        <div className="flex gap-1 mt-3 bg-muted rounded-xl p-0.5 relative">
          {(['overview', 'study', 'meals'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setInsightsTab(tab)}
              className={`flex-1 text-xs font-medium py-2 rounded-lg relative z-10 transition-colors capitalize ${
                insightsTab === tab ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              {insightsTab === tab && (
                <motion.div
                  layoutId="insights-tab-pill"
                  className="absolute inset-0 bg-card rounded-lg shadow-sm"
                  style={{ zIndex: -1 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                />
              )}
              {tab === 'study' && <BookOpen className="w-3 h-3 inline mr-1" />}
              {tab === 'meals' && <UtensilsCrossed className="w-3 h-3 inline mr-1" />}
              {tab === 'overview' && <Sparkles className="w-3 h-3 inline mr-1" />}
              {tab}
            </button>
          ))}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto pb-28 px-4 py-4 space-y-3">
        {/* Skeleton loading */}
        {loading ? (
          <div className="space-y-3">
            {[180, 120, 160, 100].map((h, i) => (
              <div key={i} className="ios-card shimmer" style={{ height: h }} />
            ))}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {insightsTab === 'study' ? (
              <motion.div key="study" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
                <StudyDashboard onPlanNew={() => setShowStudyPlanner(true)} />
              </motion.div>
            ) : insightsTab === 'meals' ? (
              <motion.div key="meals" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
                <MealDashboard onPlanNew={() => setShowMealPlanner(true)} />
              </motion.div>
            ) : (
              <motion.div key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                <div className="space-y-3">
                  {/* Health Score Card */}
                  <motion.div
                    data-tour="health-score"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="ios-card p-5"
                  >
                    <div className="text-xs text-muted-foreground font-medium mb-3">Schedule Health Score</div>
                    <div className="flex items-center gap-5">
                      <HealthRing score={healthScore} />
                      <div className="flex-1">
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-2">
                          <Sparkles className="w-3 h-3 text-primary" />
                          AI Insight
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          You're overloading Tuesdays — consider moving a study block to Wednesday for better balance.
                        </p>
                      </div>
                    </div>

                    {/* Expand toggle */}
                    <button
                      onClick={() => setHealthExpanded(!healthExpanded)}
                      className="flex items-center gap-1 mt-3 text-[10px] text-primary font-medium"
                    >
                      {healthExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                      {healthExpanded ? 'Hide' : 'Show'} breakdown
                    </button>

                    <AnimatePresence>
                      {healthExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-3 space-y-2 overflow-hidden"
                        >
                          {healthBreakdown.map((item) => (
                            <div key={item.label} className="flex items-center gap-2">
                              <span className="text-[10px] text-muted-foreground w-14">{item.label}</span>
                              <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${(item.value / 10) * 100}%` }}
                                  transition={{ duration: 0.8, ease: 'easeOut' }}
                                  className="h-full rounded-full"
                                  style={{ backgroundColor: item.color }}
                                />
                              </div>
                              <span className="text-[10px] font-semibold text-foreground w-6 text-right">{item.value}</span>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>

                  {/* Donut Chart */}
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                    <DonutChart />
                  </motion.div>

                  {/* Productivity Chart */}
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                    <ProductivityChart />
                  </motion.div>

                  {/* AI Acceptance Rate */}
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                    <AcceptanceCard />
                  </motion.div>

                  {/* Weekly Comparison */}
                  <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                    <WeeklyComparison />
                  </motion.div>

                  {/* Daily Study Hours */}
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25 }}
                    className="ios-card p-4"
                  >
                    <div className="text-sm font-semibold text-foreground mb-3">Daily Study Hours</div>
                    <div className="flex items-end gap-1.5 h-28">
                      {weeklyInsights.dailyStudyHours.map((v, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1">
                          <motion.div
                            initial={{ height: 0 }}
                            animate={{ height: `${(v / 4.5) * 100}%` }}
                            transition={{ delay: 0.3 + i * 0.06, duration: 0.6, ease: 'easeOut' }}
                            className="w-full rounded-t-md min-h-0"
                            style={{
                              minHeight: v > 0 ? 4 : 0,
                              backgroundColor: 'hsl(var(--primary))',
                              opacity: 0.8,
                              boxShadow: '0 0 6px hsl(191 100% 50% / 0.3)',
                            }}
                          />
                          <span className="text-[9px] text-muted-foreground font-medium">
                            {['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
        {/* Differentiator Card — shows once */}
        {!localStorage.getItem('smartcal-diff-dismissed') && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mx-4 mb-6 p-4 rounded-xl relative"
            style={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
          >
            <button
              onClick={() => {
                localStorage.setItem('smartcal-diff-dismissed', 'true');
                // Force re-render by using a dummy state update via parent
                window.dispatchEvent(new Event('storage'));
              }}
              className="absolute top-3 right-3 text-muted-foreground hover:text-foreground text-xs"
            >
              ✕
            </button>
            <div className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              What SmartCal does that others can't
            </div>
            <p className="text-xs leading-relaxed" style={{ color: 'hsl(var(--muted-foreground))' }}>
              Unlike generic calendars, SmartCal knows your campus walking distances, schedules study time between your classes (not at random), and rebalances your entire day when one thing changes.
            </p>
          </motion.div>
        )}
      </div>

      <StudyPlannerSheet open={showStudyPlanner} onClose={() => setShowStudyPlanner(false)} />
      <MealPlannerSheet open={showMealPlanner} onClose={() => setShowMealPlanner(false)} />
    </div>
  );
};

export default InsightsView;
