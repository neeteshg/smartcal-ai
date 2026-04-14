import React from 'react';
import { Search, User, LogOut, PanelLeft, PanelLeftClose, PanelRight, PanelRightClose, Sparkles } from 'lucide-react';
import { useProfileStore } from '@/store/useProfileStore';
import { useCalendarStore } from '@/store/useCalendarStore';
import ViewToggle from './ViewToggle';

interface Props {
  onOpenNotifications: () => void;
  onOpenAI: () => void;
  onToggleSidebar?: () => void;
  sidebarOpen?: boolean;
  onToggleAISidebar?: () => void;
  aiSidebarOpen?: boolean;
}

const DesktopTopBar: React.FC<Props> = ({ onToggleSidebar, sidebarOpen, onToggleAISidebar, aiSidebarOpen }) => {
  const profile = useProfileStore((s) => s.profile);
  const { activeTab, setActiveTab } = useCalendarStore();

  return (
    <header
      className="h-14 flex items-center justify-between px-6 border-b border-border/40 shrink-0"
      style={{ backgroundColor: 'hsl(var(--card))' }}
    >
      {/* Left: Logo + Sidebar toggle */}
      <div className="flex items-center gap-3">
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
            title={sidebarOpen ? 'Hide tasks' : 'Show tasks'}
          >
            {sidebarOpen ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeft className="w-4 h-4" />
            )}
          </button>
        )}
        <h1 className="text-lg font-bold tracking-tight">SmartCal</h1>
      </div>

      {/* Center: View toggle */}
      <div className="flex items-center gap-4">
        <ViewToggle />
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-3">
        {onToggleAISidebar && (
          <button
            onClick={onToggleAISidebar}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors ${
              aiSidebarOpen ? 'bg-primary/10 text-primary' : 'hover:bg-muted text-muted-foreground hover:text-foreground'
            }`}
            title={aiSidebarOpen ? 'Hide AI suggestions' : 'Show AI suggestions'}
          >
            <Sparkles className="w-4 h-4" />
            <span className="text-[11px] font-semibold hidden lg:inline">AI</span>
          </button>
        )}
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-muted-foreground"
          style={{ backgroundColor: 'hsl(var(--muted))' }}
        >
          <Search className="w-4 h-4" />
          <span className="text-xs hidden lg:inline">Search...</span>
          <kbd className="hidden lg:inline text-[9px] px-1.5 py-0.5 rounded border border-border/50 text-muted-foreground/60 ml-2">⌘K</kbd>
        </div>

        {/* Profile */}
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors ${
            activeTab === 'profile' ? 'bg-primary/15 text-primary' : 'hover:bg-muted text-muted-foreground'
          }`}
        >
          <span className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-sm">
            {profile.avatarEmoji}
          </span>
          <span className="text-xs font-medium hidden lg:inline">Profile</span>
        </button>
      </div>
    </header>
  );
};

export default DesktopTopBar;
