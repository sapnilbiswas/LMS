import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { LogOut, LayoutDashboard, Building2, Globe, ShieldAlert, Users, Trophy } from 'lucide-react';

export function SuperLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    window.location.href = 'http://localhost:3000';
  };

  const navItems = [
    { path: '/super', label: 'Platform Analytics', icon: LayoutDashboard },
    { path: '/super/colleges', label: 'Institutions', icon: Building2 },
    { path: '/super/admins', label: 'Platform Admins', icon: ShieldAlert },
    { path: '/super/problems', label: 'Global Problem Bank', icon: Globe },
    { path: '/super/contests', label: 'Global Contests', icon: Trophy },
    { path: '/super/students', label: 'Students', icon: Users },
  ];

  return (
    <div className="min-h-screen flex bg-background text-on-background">
      {/* Sidebar */}
      <aside className="w-64 flex-shrink-0 bg-surface border-r border-outline-variant flex flex-col h-screen sticky top-0">
        <div className="p-6">
          <h1 className="font-headline-sm font-bold text-tertiary flex items-center gap-2">
            <ShieldAlert size={24} />
            Super Admin
          </h1>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || (item.path !== '/super' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg font-body-sm transition-colors ${
                  isActive 
                    ? 'bg-tertiary-container text-on-tertiary-container font-semibold' 
                    : 'text-on-surface-variant hover:bg-surface-variant/50 hover:text-on-surface'
                }`}
              >
                <item.icon size={18} className={isActive ? 'text-tertiary' : 'text-on-surface-variant'} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-8 h-8 rounded-full bg-tertiary-container flex items-center justify-center text-on-tertiary-container font-bold">
              {user?.name?.[0] || 'S'}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="font-body-sm font-semibold truncate">{user?.name}</span>
              <span className="font-code-sm text-[10px] text-on-surface-variant truncate">SUPER_ADMIN</span>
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
