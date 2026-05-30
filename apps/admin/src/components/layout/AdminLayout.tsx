import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, LayoutDashboard, Database, Trophy, Users, Shield, ArrowRight } from 'lucide-react';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    window.location.href = 'http://localhost:3000';
  };

  const navItems = [
    { path: '/admin', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/admin/problems', label: 'Problem Bank', icon: Database },
    { path: '/admin/contests', label: 'Contests', icon: Trophy },
    { path: '/admin/leaderboard', label: 'Leaderboard', icon: Trophy },
  ];

  return (
    <div className="min-h-screen flex bg-background text-on-background">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-surface border-r border-outline-variant flex flex-col h-screen sticky top-0">
        <div className="p-6">
          <h1 className="font-headline-sm font-bold text-primary flex items-center gap-2">
            <Shield size={24} />
            College Admin
          </h1>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/admin' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-body-sm transition-colors ${
                  isActive 
                    ? 'bg-primary-container text-on-primary-container font-semibold' 
                    : 'text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface'
                }`}
              >
                <item.icon size={18} className={isActive ? 'text-primary' : 'text-on-surface-variant'} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container font-bold">
              {user?.name?.[0] || 'A'}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="font-body-sm font-semibold truncate">{user?.name}</span>
              <span className="font-code-sm text-[10px] text-on-surface-variant truncate">{user?.email}</span>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-2 text-error hover:bg-error-container/50 rounded-lg transition-colors font-body-sm"
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
