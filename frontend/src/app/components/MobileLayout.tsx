import { useState, useEffect } from 'react';
import { Outlet, useLocation, Link } from 'react-router';
import {
  Home,
  BookOpen,
  BarChart3,
  User,
  Users,
  Building2,
  Upload,
  LogOut,
  LayoutGrid,
  Settings,
  SchoolIcon,
  GraduationCap,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../contexts/AuthContext';
import { useAdminMode } from '../contexts/AdminContext';

const MOBILE_MQ = '(max-width: 767px)';

export function MobileLayout() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { adminMode, setAdminMode } = useAdminMode();

  // JS breakpoint — does not depend on Tailwind generating md: utilities
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia(MOBILE_MQ).matches;
  });

  useEffect(() => {
    const mq = window.matchMedia(MOBILE_MQ);
    const apply = () => setIsMobile(mq.matches);
    apply();
    mq.addEventListener('change', apply);
    window.addEventListener('resize', apply);
    return () => {
      mq.removeEventListener('change', apply);
      window.removeEventListener('resize', apply);
    };
  }, []);

  const studentNav = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/exams', icon: BookOpen, label: 'Practice' },
    { path: '/analytics', icon: BarChart3, label: 'Progress' },
    { path: '/profile', icon: User, label: 'Account' },
  ];

  const ownerNav = [
    { path: '/owner', icon: BarChart3, label: 'Stats' },
    { path: '/owner/universities', icon: Building2, label: 'Tenants' },
    { path: '/owner/library', icon: BookOpen, label: 'Library' },
    { path: '/admin/upload', icon: Upload, label: 'Import' },
    { path: '/profile', icon: User, label: 'Account' },
  ];

  const adminNav = [
    { path: '/admin/dashboard', icon: LayoutGrid, label: 'Admin' },
    { path: '/exams', icon: BookOpen, label: 'Practice' },
    { path: '/admin/vouchers', icon: Settings, label: 'Vouchers' },
    { path: '/admin/departments', icon: Users, label: 'Faculty' },
    { path: '/admin/upload', icon: Upload, label: 'Import' },
    { path: '/admin/classrooms', icon: SchoolIcon, label: 'Classes' },
    { path: '/profile', icon: User, label: 'Profile' },
  ];

  const isAdmin = user?.role === 'ADMIN';
  const host = window.location.hostname.toLowerCase();
  const rootHosts = new Set([
    'localhost',
    '127.0.0.1',
    'ec2-51-20-150-131.eu-north-1.compute.amazonaws.com',
    'ethioexitexamprep.xyz',
    'www.ethioexitexamprep.xyz',
  ]);
  const isRootHost = rootHosts.has(host) || !host.includes('.');
  const isOwner = Boolean(user?.is_superuser && isRootHost);

  let navItems = studentNav;
  if (isOwner) navItems = ownerNav;
  else if (isAdmin) navItems = adminMode ? adminNav : studentNav;

  const mobileNav = navItems.slice(0, 4);

  const isActive = (path: string) => {
    if (path === '/') {
      return location.pathname === '/' || location.pathname === '/dashboard';
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  return (
    <div
      className="flex app-canvas"
      style={{
        flexDirection: isMobile ? 'column' : 'row',
        height: '100dvh',
        maxHeight: '100dvh',
        width: '100%',
        position: 'relative',
      }}
    >
      {!isMobile && (
        <aside
          className="flex flex-col w-64 shrink-0 bg-primary text-primary-foreground shadow-2xl z-40 border-r border-white/10"
          style={{ height: '100%' }}
        >
          <div className="p-8 pb-10">
            <div className="flex items-center gap-3">
              <div
                className="p-2 bg-white rounded-2xl shrink-0 flex items-center justify-center w-12 h-12 overflow-hidden"
                style={{ boxShadow: '0 12px 30px var(--brand-glow)' }}
              >
                {user?.university_logo ? (
                  <img
                    src={user.university_logo}
                    alt="Logo"
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      e.currentTarget.src =
                        'https://cdn-icons-png.flaticon.com/512/8074/8074470.png';
                    }}
                  />
                ) : (
                  <GraduationCap className="text-primary w-6 h-6" strokeWidth={2.5} />
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-black tracking-tight leading-tight truncate">
                  {user?.university_name || 'EXIT EXAMINER'}
                </span>
                <span className="text-[9px] font-black text-primary-foreground/70 uppercase tracking-[0.2em] mt-1">
                  Official Portal
                </span>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all ${
                    active
                      ? 'brand-active-nav text-white'
                      : 'text-primary-foreground/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-semibold text-sm">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-4 border-t border-white/10 space-y-3">
            {isAdmin && !isOwner && (
              <button
                type="button"
                onClick={() => setAdminMode(!adminMode)}
                className={`w-full py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                  adminMode
                    ? 'border-white bg-white text-primary'
                    : 'border-white/30 text-white'
                }`}
              >
                {adminMode ? 'Admin view' : 'Student view'}
              </button>
            )}
            <div className="flex items-center gap-3 p-3 bg-white/10 rounded-2xl">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center font-black">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold truncate">{user?.full_name}</p>
                <p className="text-[10px] font-bold uppercase opacity-70 truncate">
                  {user?.department_name || user?.role || 'Staff'}
                </p>
              </div>
              <button type="button" onClick={logout} className="p-2 hover:text-rose-300 transition-colors" aria-label="Sign out">
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </aside>
      )}

      <div className="flex-1 flex flex-col min-h-0 min-w-0" style={{ position: 'relative' }}>
        {isMobile && (
          <header className="sticky top-0 bg-white/95 backdrop-blur-md border-b border-slate-100 px-4 py-3 flex items-center justify-between z-30">
            <span className="font-black tracking-tight text-primary">
              {user?.university_name || 'EXITPREP'}
            </span>
            {isAdmin && !isOwner && (
              <button
                type="button"
                onClick={() => setAdminMode(!adminMode)}
                className="text-[10px] font-black bg-primary text-primary-foreground px-3 py-1.5 rounded-full uppercase"
              >
                {adminMode ? 'Admin' : 'Student'}
              </button>
            )}
          </header>
        )}

        <main
          className="flex-1 overflow-y-auto overscroll-contain"
          style={{
            paddingBottom: isMobile ? 'calc(4.5rem + env(safe-area-inset-bottom, 0px))' : 0,
          }}
        >
          <Outlet />
        </main>

        {isMobile && (
          <nav
            aria-label="Primary navigation"
            style={{
              position: 'fixed',
              left: 0,
              right: 0,
              bottom: 0,
              zIndex: 9999,
              background: '#ffffff',
              borderTop: '1px solid #e2e8f0',
              boxShadow: '0 -8px 30px rgba(15, 23, 42, 0.1)',
              paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-around',
                alignItems: 'stretch',
                paddingTop: 4,
                paddingBottom: 4,
              }}
            >
              {mobileNav.map((item) => {
                const active = isActive(item.path);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    style={{ flex: 1, maxWidth: 88, textDecoration: 'none' }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '10px 4px',
                        borderRadius: 12,
                        margin: '0 2px',
                        background: active
                          ? 'color-mix(in srgb, var(--brand-hex, #10b981) 12%, transparent)'
                          : 'transparent',
                      }}
                    >
                      <Icon
                        size={22}
                        color={active ? 'var(--brand-hex, #10b981)' : '#94a3b8'}
                        strokeWidth={active ? 2.5 : 2}
                      />
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          marginTop: 4,
                          color: active ? 'var(--brand-hex, #10b981)' : '#94a3b8',
                        }}
                      >
                        {item.label}
                      </span>
                      {active && (
                        <motion.div
                          layoutId="mobileNavDot"
                          style={{
                            marginTop: 4,
                            width: 4,
                            height: 4,
                            borderRadius: 999,
                            background: 'var(--brand-hex, #10b981)',
                          }}
                        />
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}
