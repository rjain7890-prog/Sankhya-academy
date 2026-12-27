import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import type { AppRoute } from '../types/models';
import { PWAInstallButton } from './PWAInstallButton';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

const NAV_ITEMS: { id: AppRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'classes', label: 'Classes' },
  { id: 'notes', label: 'Notes' },
  { id: 'tests', label: 'Tests' },
  { id: 'dashboard', label: 'Dashboard' },
];

export function Navbar({ route, onNavigate }: NavbarProps) {
  const { user, isAdmin, signInWithGoogle, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id: AppRoute) => {
    onNavigate(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const firstName = user?.displayName?.split(' ')[0] || 'Account';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark + wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#0B2C59] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
        >
          <img
            src="/logo.png"
            alt="Sankhya Academy logo"
            className="w-8 h-8 rounded-lg object-cover shrink-0"
          />
          <span>Sankhya Academy</span>
        </button>

        {/* Zone 2: 5 clean single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded-sm ${
                  active
                    ? 'text-[#1D4ED8] border-[#1D4ED8]'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.id === 'dashboard' && isAdmin ? 'Teacher Desk' : item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => {
                if (route === 'dashboard') {
                  void logout();
                } else {
                  handleNav('dashboard');
                }
              }}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#0F2A56] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              {route === 'dashboard' ? 'Sign Out' : firstName}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#0F2A56] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              Sign In
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                  active ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.id === 'dashboard' && isAdmin ? 'Teacher Desk' : item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-slate-100 space-y-2">
            <div className="flex justify-center">
              <PWAInstallButton />
            </div>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void logout();
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F2A56] rounded-lg"
              >
                Sign Out ({firstName})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  void signInWithGoogle();
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg"
              >
                Sign In with Google
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
