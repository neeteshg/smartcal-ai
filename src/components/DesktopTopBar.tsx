import React from 'react';
import { Search, User, LogOut, PanelRight, PanelRightClose, Sparkles, CheckSquare } from 'lucide-react';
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
      className="h-14 flex items-center justify-between px-3 md:px-6 border-b border-border/40 shrink-0"
      style={{ backgroundColor: 'hsl(var(--card))' }}
    >
      {/* Left: Logo + Sidebar toggle */}
      <div className="flex items-center gap-2 md:gap-6">
        <h1 className="text-lg md:text-xl font-black tracking-tight text-primary">SmartCal</h1>
        {onToggleSidebar && (
          <button
            onClick={onToggleSidebar}
            className={`flex items-center gap-2 px-2.5 md:px-4 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-bold transition-all duration-200 ${
              sidebarOpen 
                ? 'bg-primary/10 text-primary hover:bg-primary/20' 
                : 'bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80 shadow-sm'
            }`}
            title={sidebarOpen ? 'Hide tasks' : 'Show tasks'}
          >
            <CheckSquare className="w-4 h-4" />
            <span className="hidden lg:inline">{sidebarOpen ? 'Hide Tasks' : 'To-Do List'}</span>
          </button>
        )}
      </div>

      {/* Center: View toggle */}
      <div className="flex items-center gap-2 md:gap-4 absolute left-1/2 -translate-x-1/2 md:static md:translate-x-0">
        <ViewToggle />
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 md:gap-4">
        {onToggleAISidebar && (
          <button
            onClick={onToggleAISidebar}
            className={`flex items-center gap-2 px-2.5 md:px-4 py-1.5 md:py-2 rounded-full text-xs md:text-sm font-bold transition-all duration-300 ${
              aiSidebarOpen 
                ? 'bg-[hsl(191,100%,50%,0.15)] text-[hsl(191,100%,45%)] ring-1 ring-[hsl(191,100%,50%,0.3)] hover:bg-[hsl(191,100%,50%,0.2)]' 
                : 'bg-gradient-to-r from-[hsl(191,100%,50%)] to-[hsl(210,100%,60%)] text-white shadow-[0_4px_14px_rgba(0,212,255,0.3)] hover:shadow-[0_6px_20px_rgba(0,212,255,0.4)] hover:-translate-y-0.5'
            }`}
            title={aiSidebarOpen ? 'Hide AI suggestions' : 'Show AI suggestions'}
          >
            <Sparkles className="w-4 h-4" />
            <span className="hidden lg:inline">{aiSidebarOpen ? 'Close AI' : 'Smart Suggestions'}</span>
          </button>
        )}

        {/* Profile */}
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-1.5 md:px-3 py-1.5 rounded-lg text-sm transition-colors ${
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
