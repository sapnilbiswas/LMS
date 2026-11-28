import { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { api } from '../../api/axios';
import { LogOut, LayoutDashboard, Building2, Globe, ShieldAlert, Users, Trophy, Code2, Sun, Moon, ChevronLeft, ChevronRight } from 'lucide-react';

export function SuperLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [collegeName, setCollegeName] = useState<string | null>(null);

  useEffect(() => {
    if (user?.collegeId) {
      api.get('/auth/colleges').then(({ data }) => {
        const myCollege = data.find((c: any) => c.id === user.collegeId);
        if (myCollege) setCollegeName(myCollege.name);
      }).catch(() => {});
    }
  }, [user?.collegeId]);

  const handleLogout = async () => {
    await logout();
    window.location.href = 'http://localhost:3000';
  };

  const navItems = [
    { path: '/super', label: 'Platform Analytics', icon: Globe },
    { path: '/super/colleges', label: 'Institutions', icon: Building2 },
    { path: '/super/admins', label: 'Platform Admins', icon: ShieldAlert },
    { path: '/super/problems', label: 'Global Problem Bank', icon: Code2 },
    { path: '/super/contests', label: 'Global Contests', icon: Trophy },
    { path: '/super/students', label: 'Students', icon: Users },
  ];

  return (
    <div className="min-h-screen flex bg-background text-on-background overflow-hidden relative">
      {/* Sleek Sidebar matching Theme */}
      <aside className={`shrink-0 bg-surface border-r border-outline-variant flex flex-col justify-between h-screen sticky top-0 z-50 shadow-sm transition-all duration-300 ${isCollapsed ? 'w-20' : 'w-68'}`}>
        
        {/* Branding & Logo */}
        <div className="p-6 border-b border-outline-variant flex items-center justify-between gap-3 overflow-hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 shrink-0 bg-surface-container-highest border border-outline-variant rounded-xl flex items-center justify-center">
              <ShieldAlert className="text-primary" size={24} />
            </div>
            {!isCollapsed && <span className="font-headline-sm font-bold tracking-tight text-primary truncate">{collegeName ? `${collegeName} SuperAdmin` : 'SuperAdmin'}</span>}
          </div>
        </div>

        {/* Dynamic Navigation Items */}
        <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto overflow-x-hidden">
          {navItems.map((item) => {
            return (
              <NavLink 
                key={item.path}
                to={item.path} 
                end={item.path === '/super'}
                title={isCollapsed ? item.label : undefined}
                className={({ isActive }) => 
                  `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                    isActive 
                      ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                      : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high'
                  } ${isCollapsed ? 'justify-center' : ''}`
                }
              >
                <item.icon size={20} className="shrink-0" />
                {!isCollapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Actions & User Card */}
        <div className="flex flex-col">
          {/* Toggle Sidebar Button */}
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="flex items-center justify-center py-3 bg-surface hover:bg-surface-container-high text-on-surface-variant transition-colors border-t border-outline-variant"
            title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>

          {/* User Card */}
          <div className="p-4 border-t border-outline-variant flex flex-col gap-3 bg-surface-container-lowest">
            <div className={`flex items-center ${isCollapsed ? 'justify-center p-2' : 'gap-3 px-3 py-2'} bg-surface-container-low rounded-xl border border-outline-variant`}>
              <div className="w-10 h-10 flex items-center justify-center bg-primary-container text-on-primary-container rounded-full shrink-0 ring-2 ring-primary font-bold">
                {user?.name?.[0] || 'S'}
              </div>
              {!isCollapsed && (
                <div className="flex flex-col min-w-0">
                  <span className="font-body-sm font-bold truncate text-on-surface">{user?.name || 'Super'}</span>
                  <span className="text-[10px] font-bold text-primary tracking-widest uppercase truncate">SUPER ADMIN</span>
                </div>
              )}
            </div>

            <div className={`flex ${isCollapsed ? 'flex-col' : ''} gap-2`}>
              <button 
                onClick={toggleTheme}
                className="flex items-center justify-center gap-2 flex-1 py-2.5 bg-surface-container hover:bg-surface-container-high rounded-xl transition-colors font-bold text-sm text-on-surface"
                title="Toggle Theme"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>
              <button 
                onClick={handleLogout} 
                className="flex items-center justify-center gap-2 flex-1 py-2.5 text-error hover:bg-error-container hover:text-on-error-container rounded-xl transition-colors font-bold text-sm"
                title="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 h-screen overflow-hidden flex flex-col min-h-0 relative z-10">
        <div className="flex-1 overflow-auto min-h-0 bg-transparent">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
