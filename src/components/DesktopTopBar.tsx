import React from 'react';
import { Search } from 'lucide-react';
import { useProfileStore } from '@/store/useProfileStore';
import ViewToggle from './ViewToggle';

interface Props {
  onOpenNotifications: () => void;
  onOpenAI: () => void;
}

const DesktopTopBar: React.FC<Props> = () => {
  const profile = useProfileStore((s) => s.profile);

  return (
    <header
      className="h-14 flex items-center justify-between px-6 border-b border-border/40 shrink-0"
      style={{ backgroundColor: 'hsl(var(--card))' }}
    >
      {/* Left: Logo */}
      <div className="flex items-center gap-3">
        <h1 className="text-lg font-bold tracking-tight">SmartCal</h1>
      </div>

      {/* Center: View toggle */}
      <div className="flex items-center gap-4">
        <ViewToggle />
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-3">
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-muted-foreground"
          style={{ backgroundColor: 'hsl(var(--muted))' }}
        >
          <Search className="w-4 h-4" />
          <span className="text-xs hidden lg:inline">Search...</span>
          <kbd className="hidden lg:inline text-[9px] px-1.5 py-0.5 rounded border border-border/50 text-muted-foreground/60 ml-2">⌘K</kbd>
        </div>

        {/* Profile */}
        <button className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-base hover:bg-primary/20 transition-colors">
          {profile.avatarEmoji}
        </button>
      </div>
    </header>
  );
};

export default DesktopTopBar;
