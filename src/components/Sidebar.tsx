import {
  BookMarked,
  BookOpenCheck,
  Compass,
  FileUp,
  Info,
  LayoutDashboard,
  LogOut,
  Mail,
  Newspaper,
  Shield,
  UserCircle,
  X,
} from 'lucide-react';
import type { AppView, UserProfile } from '../types.ts';

interface SidebarProps {
  currentView: AppView;
  user: UserProfile;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (view: AppView) => void;
  onLogout: () => void;
}

export function Sidebar({
  currentView,
  user,
  mobileOpen,
  onCloseMobile,
  onNavigate,
  onLogout,
}: SidebarProps) {
  const navItems: { id: AppView; label: string; icon: typeof LayoutDashboard; adminOnly?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'search', label: 'Discover & Search', icon: Compass },
    { id: 'my-books', label: 'My Books & History', icon: BookMarked },
    { id: 'upload', label: 'Upload Authorized PDF', icon: FileUp },
    { id: 'profile', label: 'Profile & Sessions', icon: UserCircle },
    { id: 'admin', label: 'Admin Portal', icon: Shield, adminOnly: true },
  ];

  const editorialItems: { id: AppView; label: string; icon: typeof Info }[] = [
    { id: 'blog', label: 'Journal & Blog', icon: Newspaper },
    { id: 'about', label: 'About Us', icon: Info },
    { id: 'contact', label: 'Contact Us', icon: Mail },
  ];

  const handleSelect = (view: AppView) => {
    onNavigate(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#123B65] text-white w-64">
      <div>
        <div className="flex items-center justify-between px-5 py-5 border-b border-white/10">
          <button
            type="button"
            onClick={() => handleSelect('dashboard')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14B8A6] text-[#0D2B4A]">
              <BookOpenCheck className="h-5 w-5" />
            </div>
            <span className="font-editorial text-lg font-semibold tracking-tight text-white whitespace-nowrap">
              Kitab Shelf
            </span>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="px-3 py-5 space-y-1" aria-label="Primary Sidebar Navigation">
          {navItems
            .filter((item) => !item.adminOnly || user.role === 'admin')
            .map((item) => {
              const Icon = item.icon;
              const active =
                currentView === item.id ||
                ((currentView === 'book-detail' || currentView === 'reader') && item.id === 'search');

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-200 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#14B8A6]'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}

          <div className="my-4 border-t border-white/10 pt-4 space-y-1">
            {editorialItems.map((item) => {
              const Icon = item.icon;
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#2563EB] text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#14B8A6]'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      <div className="border-t border-white/10 p-4 space-y-3">
        <div className="px-2">
          <p className="text-sm font-semibold text-white truncate">{user.fullName}</p>
          <p className="text-xs text-slate-300 truncate">{user.email}</p>
          <p className="mt-1 text-[11px] font-medium text-[#14B8A6] uppercase tracking-wider">
            {user.role === 'admin' ? 'Administrator' : 'Library Member'}
          </p>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-100 hover:bg-white/15 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 border-r border-slate-200">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-900/50" onClick={onCloseMobile} aria-hidden="true" />
          <div className="relative z-10 flex h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
