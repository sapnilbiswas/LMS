import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { 
  LogOut, 
  LayoutDashboard, 
  Code2, 
  Trophy, 
  User, 
  Clock,
  Award
} from 'lucide-react';

export function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isArena = location.pathname.includes('/arena');

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-[#0a0f1d] text-white overflow-hidden">
      {/* Sleek Dark Left Sidebar */}
      {!isArena && (
        <aside className="w-68 shrink-0 bg-[#0f172a] border-r border-[#1e293b] flex flex-col justify-between h-screen sticky top-0 z-50">
        
        {/* Branding & Logo */}
        <div className="p-6 border-b border-[#1e293b] flex items-center gap-3">
          <div className="p-2 bg-primary/20 border border-primary/40 rounded-xl">
            <Code2 className="text-primary-container" size={24} />
          </div>
          <span className="font-headline-sm font-bold tracking-tight text-white">AlgoNexus</span>
        </div>

        {/* Dynamic Navigation Items */}
        <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
          <NavLink 
            to="/app" 
            end
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-white hover:bg-[#1e293b]/60'
              }`
            }
          >
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink 
            to="/app/practice" 
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-white hover:bg-[#1e293b]/60'
              }`
            }
          >
            <Code2 size={20} />
            <span>Practice</span>
          </NavLink>

          <NavLink 
            to="/app/contests" 
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-white hover:bg-[#1e293b]/60'
              }`
            }
          >
            <Trophy size={20} />
            <span>Contests</span>
          </NavLink>

          <NavLink 
            to="/app/leaderboard" 
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-white hover:bg-[#1e293b]/60'
              }`
            }
          >
            <Award size={20} />
            <span>Leaderboard</span>
          </NavLink>

          <NavLink 
            to="/app/submissions" 
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-white hover:bg-[#1e293b]/60'
              }`
            }
          >
            <Clock size={20} />
            <span>My Submissions</span>
          </NavLink>

          <NavLink 
            to="/app/profile" 
            className={({ isActive }) => 
              `flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-body-md ${
                isActive 
                  ? 'bg-primary text-on-primary font-bold shadow-md shadow-primary/20' 
                  : 'text-on-surface-variant hover:text-white hover:bg-[#1e293b]/60'
              }`
            }
          >
            <User size={20} />
            <span>My Profile</span>
          </NavLink>
        </nav>

        {/* User Card & Logout Button */}
        <div className="p-4 border-t border-[#1e293b] flex flex-col gap-3 bg-[#0d1324]/40">
          <div className="flex items-center gap-3 px-3 py-2 bg-[#1e293b]/40 rounded-xl border border-[#1e293b]/60">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="Avatar" className="w-9 h-9 rounded-lg object-cover shrink-0" />
            ) : (
              <div className="p-2 bg-primary-container/20 rounded-lg text-primary-container shrink-0">
                <User size={18} />
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <span className="font-body-sm font-semibold truncate text-white">{user?.name || 'Student'}</span>
              <span className="text-[9px] font-bold text-primary-container tracking-widest uppercase">STUDENT</span>
            </div>
          </div>

          <button 
            onClick={handleLogout} 
            className="flex items-center gap-3 w-full px-4 py-2.5 text-error hover:bg-error/10 rounded-xl transition-colors font-bold text-sm"
            title="Logout"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
      )}

      {/* Main Content Area */}
      <main className="flex-1 h-screen overflow-hidden flex flex-col min-h-0">
        <div className="flex-1 overflow-hidden min-h-0">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
