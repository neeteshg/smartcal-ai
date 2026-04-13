import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Check, XCircle, BookOpen, UtensilsCrossed, Car, Coffee, AlertTriangle, Clock } from 'lucide-react';
import { aiSuggestions, AISuggestion, SuggestionCategory, CalEvent, formatTime } from '@/lib/data';
import { useCalendarStore } from '@/store/useCalendarStore';

const categoryConfig: Record<SuggestionCategory, { icon: React.ElementType; colorVar: string }> = {
  travel: { icon: Car, colorVar: '--cal-purple' },
  meal: { icon: UtensilsCrossed, colorVar: '--cal-green' },
  study: { icon: BookOpen, colorVar: '--cal-orange' },
  break: { icon: Coffee, colorVar: '--cal-yellow' },
  conflict: { icon: AlertTriangle, colorVar: '--destructive' },
};

const DesktopRightPanel: React.FC = () => {
  const { events, addEvent } = useCalendarStore();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const visible = aiSuggestions
    .filter((s) => !dismissed.has(s.id))
    .sort((a, b) => b.priority - a.priority);

  const handleAccept = (s: AISuggestion) => {
    const typeMap: Record<SuggestionCategory, CalEvent['type']> = {
      travel: 'travel', meal: 'meal', study: 'study', break: 'break', conflict: 'class',
    };
    addEvent({
      id: `ai-${Date.now()}`,
      title: s.title,
      startHour: s.startHour ?? 16,
      startMin: s.startMin ?? 0,
      endHour: s.endHour ?? 17,
      endMin: s.endMin ?? 0,
      type: typeMap[s.category],
      aiGenerated: true,
      aiNote: s.detail,
    });
    setDismissed((d) => new Set(d).add(s.id));
  };

  // Upcoming events (next 5)
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const upcoming = events
    .filter((e) => e.startHour * 60 + e.startMin > currentMinutes)
    .sort((a, b) => (a.startHour * 60 + a.startMin) - (b.startHour * 60 + b.startMin))
    .slice(0, 5);

  return (
    <div
      className="w-[280px] shrink-0 border-l border-border/40 h-full overflow-y-auto flex flex-col"
      style={{ backgroundColor: 'hsl(var(--card))' }}
    >
      {/* AI Suggestions */}
      <div className="p-4">
        <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-3">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          AI Suggestions
        </h3>

        <div className="space-y-2">
          <AnimatePresence mode="popLayout">
            {visible.map((s, idx) => {
              const config = categoryConfig[s.category];
              const Icon = config.icon;
              return (
                <motion.div
                  key={s.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: idx * 0.04 }}
                  className="rounded-xl p-3 hover:border-primary/30 transition-all cursor-default group"
                  style={{
                    backgroundColor: 'hsl(var(--muted))',
                    borderLeft: `3px solid hsl(var(${config.colorVar}))`,
                    border: '1px solid hsl(var(--border))',
                    borderLeftWidth: '3px',
                    borderLeftColor: `hsl(var(${config.colorVar}))`,
                  }}
                >
                  <div className="flex gap-2">
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `hsl(var(${config.colorVar}) / 0.15)`,
                        color: `hsl(var(${config.colorVar}))`,
                      }}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-semibold text-foreground truncate">{s.title}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">{s.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5 mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleAccept(s)}
                      className="flex-1 flex items-center justify-center gap-1 text-[10px] font-medium py-1.5 rounded-md border transition-colors"
                      style={{ borderColor: 'hsl(var(--accent) / 0.4)', color: 'hsl(var(--accent))' }}
                    >
                      <Check className="w-3 h-3" /> Accept
                    </button>
                    <button
                      onClick={() => setDismissed((d) => new Set(d).add(s.id))}
                      className="flex items-center justify-center gap-1 text-[10px] font-medium py-1.5 px-3 rounded-md transition-colors"
                      style={{ backgroundColor: 'hsl(var(--muted))' }}
                    >
                      <XCircle className="w-3 h-3 text-muted-foreground" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {visible.length === 0 && (
            <div className="text-center py-6">
              <span className="text-2xl float-animation inline-block mb-2">✨</span>
              <p className="text-[11px] text-muted-foreground">All caught up!</p>
            </div>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="mx-4 border-t border-border/30" />

      {/* Upcoming Events */}
      <div className="p-4">
        <h3 className="text-xs font-semibold text-foreground flex items-center gap-1.5 mb-3">
          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
          Upcoming
        </h3>

        <div className="space-y-1.5">
          {upcoming.length === 0 && (
            <p className="text-[11px] text-muted-foreground text-center py-4">No more events today</p>
          )}
          {upcoming.map((e) => (
            <div
              key={e.id}
              className="flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-muted/30 transition-colors"
            >
              <div
                className="w-1 h-8 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    e.type === 'class' ? 'hsl(var(--cal-blue))' :
                    e.type === 'study' ? 'hsl(var(--cal-orange))' :
                    e.type === 'meal' ? 'hsl(var(--cal-green))' :
                    e.type === 'travel' ? 'hsl(var(--cal-purple))' :
                    'hsl(var(--cal-yellow))',
                }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium truncate flex items-center gap-1">
                  {e.title}
                  {e.aiGenerated && <Sparkles className="w-2.5 h-2.5 text-primary" />}
                </p>
                <p className="text-[9px] text-muted-foreground">
                  {formatTime(e.startHour, e.startMin)} – {formatTime(e.endHour, e.endMin)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Keyboard shortcuts hint */}
      <div className="mt-auto p-4 border-t border-border/30">
        <h4 className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Shortcuts</h4>
        <div className="space-y-1">
          {[
            { key: 'N', label: 'New event' },
            { key: 'T', label: 'Today' },
            { key: '← →', label: 'Navigate days' },
          ].map((s) => (
            <div key={s.key} className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">{s.label}</span>
              <kbd className="text-[9px] px-1.5 py-0.5 rounded border border-border/50 text-muted-foreground/60">{s.key}</kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DesktopRightPanel;
