import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { api } from '../api/axios';
import { 
  Search, 
  Bell, 
  LayoutGrid, 
  Users, 
  ArrowRight,
  ChevronDown,
  LogOut,
  Terminal,
  GraduationCap,
  ShieldCheck,
  Check,
  Sun,
  Moon
} from 'lucide-react';

export function LandingPage() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showSignInDropdown, setShowSignInDropdown] = useState(false);
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  
  // Real-time public contests state
  const [contests, setContests] = useState<any[]>([]);
  const [contestsLoading, setContestsLoading] = useState(true);
  const [timerTick, setTimerTick] = useState(0);

  // Load public contests
  useEffect(() => {
    async function fetchPublicContests() {
      try {
        const { data } = await api.get('/contests/public/contests');
        setContests(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load public contests', err);
      } finally {
        setContestsLoading(false);
      }
    }
    fetchPublicContests();
  }, []);

  // Set up second-by-second countdown timer ticks
  useEffect(() => {
    const interval = setInterval(() => {
      setTimerTick(t => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatCountdown = (endTimeStr: string, startTimeStr: string, isLive: boolean) => {
    const end = new Date(endTimeStr).getTime();
    const start = new Date(startTimeStr).getTime();
    const now = new Date().getTime();
    
    let diff = isLive ? end - now : start - now;
    if (diff < 0) return '00:00:00';
    
    const months = Math.floor(diff / (1000 * 60 * 60 * 24 * 30));
    if (months > 0) return `${months} month${months > 1 ? 's' : ''}`;

    const weeks = Math.floor(diff / (1000 * 60 * 60 * 24 * 7));
    if (weeks > 0) return `${weeks} week${weeks > 1 ? 's' : ''}`;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days > 0) return `${days} day${days > 1 ? 's' : ''}`;

    const hrs = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diff % (1000 * 60)) / 1000);
    
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };
  
  // Typing animation hooks
  const [typedText, setTypedText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [loopNum, setLoopNum] = useState(0);
  const [typingSpeed, setTypingSpeed] = useState(150);

  const words = ['Compile.', 'Compete.', 'Conquer.'];

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const handleType = () => {
      const i = loopNum % words.length;
      const fullText = words[i];

      if (isDeleting) {
        setTypedText(fullText.substring(0, typedText.length - 1));
        setTypingSpeed(75);
      } else {
        setTypedText(fullText.substring(0, typedText.length + 1));
        setTypingSpeed(150);
      }

      if (!isDeleting && typedText === fullText) {
        timer = setTimeout(() => setIsDeleting(true), 1500); // Hold word
        return;
      }

      if (isDeleting && typedText === '') {
        setIsDeleting(false);
        setLoopNum(loopNum + 1);
        timer = setTimeout(() => {}, 500); // Pause before next word
        return;
      }
    };

    timer = setTimeout(handleType, typingSpeed);
    return () => clearTimeout(timer);
  }, [typedText, isDeleting, loopNum, typingSpeed]);

  return (
    <div className="min-h-screen bg-[#050814] text-white flex flex-col justify-between grid-bg relative overflow-x-hidden">
      
      {/* Decorative glowing gradient backdrops */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-[#00d8ff]/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-[#ec4899]/5 rounded-full blur-[140px] pointer-events-none" />

      {/* Navigation header */}
      <header className="sticky top-0 z-50 w-full bg-[#050814]/85 backdrop-blur-md border-b border-gray-800/40">
        <div className="max-w-7xl mx-auto px-6 h-20 flex justify-between items-center">
          
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <span className="font-black text-2xl tracking-wider text-white select-none">
              TERMINAL<span className="text-[#00d8ff]">.CORE</span>
            </span>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            <Link to="/app/practice" className="text-white border-b-2 border-[#00d8ff] pb-1 transition-all">Practice</Link>
            <Link to="/app/contests" className="hover:text-white transition-colors pb-1">Contests</Link>
            <Link to="/app/leaderboard" className="hover:text-white transition-colors pb-1">Leaderboard</Link>
            <span className="hover:text-white cursor-pointer transition-colors pb-1">Academy</span>
          </nav>

          {/* Search bar & Right actions */}
          <div className="flex items-center gap-4">
            
            {/* Search Input */}
            <div className="relative hidden lg:block">
              <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">
                <Search size={16} />
              </span>
              <input 
                type="text" 
                placeholder="Search problems..."
                className="bg-[#0b1329]/80 border border-gray-800 text-gray-300 rounded-lg py-2 pl-9 pr-4 text-xs w-64 focus:outline-none focus:border-[#00d8ff]/50 transition-all font-medium"
              />
            </div>

            {/* Notification Bell */}
            <button className="relative p-2 text-gray-400 hover:text-white transition-colors">
              <Bell size={18} />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#00d8ff] rounded-full" />
            </button>

            {/* Layout Icon */}
            <button className="p-2 text-gray-400 hover:text-white transition-colors hidden sm:block">
              <LayoutGrid size={18} />
            </button>

            {/* Sign In Options */}
            <div className="relative">
              {user ? (
                <>
                  <button 
                    onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                    onBlur={() => setTimeout(() => setShowProfileDropdown(false), 200)}
                    className="flex items-center gap-2 bg-[#0b1329] border border-gray-800 hover:border-gray-700 px-3 py-1.5 rounded-lg transition-all"
                  >
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt="Avatar" className="w-6 h-6 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-6 h-6 bg-gradient-to-br from-[#00d8ff] to-[#0077b6] rounded-full flex items-center justify-center font-bold text-black text-xs uppercase shrink-0">
                        {user.name.substring(0, 2)}
                      </div>
                    )}
                    <span className="text-xs font-semibold hidden md:inline text-gray-300">{user.name}</span>
                    <ChevronDown size={14} className="text-gray-500" />
                  </button>

                  {/* Profile Dropdown */}
                  {showProfileDropdown && (
                    <div className="absolute right-0 mt-2 w-48 bg-[#0b1329] border border-gray-850 rounded-xl shadow-xl py-2 z-50 backdrop-blur-lg">
                      <Link 
                        to="/app"
                        className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-gray-300 hover:bg-[#1a233d] hover:text-white transition-colors"
                      >
                        <Terminal size={14} /> Student Dashboard
                      </Link>
                      <hr className="border-gray-800 my-1" />
                      <button 
                        onClick={logout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors text-left"
                      >
                        <LogOut size={14} /> Sign Out
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <button 
                    onClick={() => setShowSignInDropdown(!showSignInDropdown)}
                    onBlur={() => setTimeout(() => setShowSignInDropdown(false), 200)}
                    className="bg-[#00d8ff] hover:bg-[#00b4d8] text-black font-extrabold px-5 py-2 rounded-lg text-xs sm:text-sm tracking-wide transition-all shadow-md shadow-[#00d8ff]/10 flex items-center gap-1.5"
                  >
                    Sign In <ChevronDown size={14} />
                  </button>

                  {/* Sign In Dropdown */}
                  {showSignInDropdown && (
                    <div className="absolute right-0 mt-2 w-56 bg-[#0b1329] border border-gray-800 rounded-xl shadow-xl py-2 z-50 backdrop-blur-lg">
                      <div className="px-4 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Select Portal</div>
                      <Link 
                        to="/auth/login"
                        className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-gray-300 hover:bg-[#1a233d] hover:text-white transition-colors"
                      >
                        <Terminal size={14} className="text-[#00d8ff]" /> Student Developer
                      </Link>
                    </div>
                  )}
                </>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* Hero section */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-12 flex flex-col justify-center gap-16 z-10">
        
        {/* Pitch Title */}
        <div className="text-center space-y-6 max-w-4xl mx-auto">
          
          {/* Status Pill */}
          <div className="inline-flex items-center gap-2 bg-[#00d8ff]/5 border border-[#00d8ff]/20 px-4 py-1.5 rounded-full text-xs font-bold tracking-widest text-[#00d8ff] uppercase font-mono">
            <span className="w-1.5 h-1.5 bg-[#10b981] rounded-full animate-ping" />
            SYSTEM ONLINE: V2.0.4_STABLE
          </div>

          <h1 className="text-5xl sm:text-7xl font-black tracking-tight leading-none text-white select-none">
            Level Up Your <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-[#00d8ff] via-[#3b82f6] to-[#ec4899] bg-clip-text text-transparent">
              Coding Rank.
            </span>
          </h1>

          {/* Typing caret animation */}
          <div className="h-10 flex items-center justify-center">
            <span className="text-xl sm:text-2xl font-mono text-[#00d8ff] font-semibold bg-[#0b1329]/50 border border-gray-800/80 px-4 py-1 rounded-lg">
              {typedText}
              <span className="inline-block w-0.5 h-5 ml-1 bg-[#00d8ff] align-middle animate-pulse">|</span>
            </span>
          </div>

          <p className="text-gray-400 text-base sm:text-lg font-medium leading-relaxed max-w-2xl mx-auto pt-2">
            The elite ecosystem for competitive programming. Master complex algorithms, outpace the competition in high-stakes arenas, and claim your spot on the global leaderboard.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4">
            <Link 
              to={user ? "/app/contests" : "/auth/login"}
              className="w-full sm:w-auto px-8 py-3.5 bg-[#00d8ff] hover:bg-[#00b4d8] text-black font-extrabold rounded-lg shadow-lg shadow-[#00d8ff]/20 text-center transition-all select-none"
            >
              Join a Contest
            </Link>
            <Link 
              to={user ? "/app/practice" : "/auth/login"}
              className="w-full sm:w-auto px-8 py-3.5 border border-gray-800 hover:border-gray-500 hover:bg-white/5 text-white font-semibold rounded-lg text-center transition-all select-none"
            >
              Explore Problems
            </Link>
          </div>
        </div>

        {/* Feature stats strip */}
        <div className="border-y border-gray-800/40 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto w-full text-center">
          <div className="md:border-r border-gray-800/40 pr-4">
            <p className="text-xs text-gray-500 font-black uppercase tracking-widest">Students Engaged</p>
            <span className="text-4xl sm:text-5xl font-black text-white block mt-2">12,400</span>
          </div>
          <div className="md:border-r border-gray-800/40 px-4">
            <p className="text-xs text-gray-500 font-black uppercase tracking-widest">Total Contests</p>
            <span className="text-4xl sm:text-5xl font-black text-white block mt-2">340</span>
          </div>
          <div className="pl-4">
            <p className="text-xs text-gray-500 font-black uppercase tracking-widest">Submissions Processed</p>
            <span className="text-4xl sm:text-5xl font-black text-white block mt-2">98,000</span>
          </div>
        </div>

        {/* Live Contests Section */}
        <div className="max-w-6xl mx-auto w-full space-y-8">
          <div className="flex justify-between items-center border-b border-gray-800/30 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse shadow-md shadow-red-500/50" />
              <h2 className="text-xl sm:text-2xl font-black tracking-widest text-white uppercase select-none">
                LIVE CONTESTS
              </h2>
            </div>
            <Link 
              to={user ? "/app/contests" : "/auth/login"} 
              className="text-xs font-bold text-[#00d8ff] hover:text-[#00b4d8] transition-colors flex items-center gap-1"
            >
              View Schedule <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {contests.map((contest) => {
              const countdown = formatCountdown(contest.endTime, contest.startTime, contest.isLive);
              return (
                <div key={contest.id} className="bg-[#0b1329]/40 backdrop-blur-md border border-gray-800/80 rounded-2xl p-6 flex flex-col justify-between hover:border-[#00d8ff]/40 hover:shadow-2xl hover:shadow-[#00d8ff]/5 transition-all group duration-300">
                  <div>
                    <div className="flex justify-between items-center mb-6">
                      <span className={`font-extrabold text-[10px] tracking-wider px-3 py-1 rounded-md uppercase border ${
                        contest.isLive 
                          ? 'bg-red-500/10 border-red-500/20 text-red-500 animate-pulse'
                          : 'bg-green-500/10 border-green-500/20 text-green-500'
                      }`}>
                        {contest.isLive ? 'LIVE' : 'UPCOMING'}
                      </span>
                      <div className="flex items-center gap-1.5 text-xs text-gray-400 font-semibold">
                        <Users size={14} /> {contest.attendeesCount}
                      </div>
                    </div>
                    
                    <h3 className="text-lg font-black text-white leading-snug group-hover:text-[#00d8ff] transition-colors mb-2">
                      {contest.title}
                    </h3>
                    <p className="text-xs text-gray-500 font-semibold mb-6 flex items-center gap-1">
                      {contest.collegeName}
                    </p>

                    <div className="grid grid-cols-2 gap-4 border-t border-gray-800/30 pt-4 mb-6">
                      <div>
                        <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                          {contest.isLive ? 'Ending In' : 'Starts In'}
                        </span>
                        <p className="text-sm font-bold text-white mt-1 font-mono tracking-wide">{countdown}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Difficulty</span>
                        <p className={`text-sm font-bold mt-1 font-mono tracking-wide ${
                          contest.difficulty === 'HARD' ? 'text-red-500' :
                          contest.difficulty === 'MEDIUM' ? 'text-blue-400' :
                          'text-green-400'
                        }`}>{contest.difficulty}</p>
                      </div>
                    </div>
                  </div>
                  <Link 
                    to={user ? `/app/contests/${contest.id}/arena` : "/auth/login"} 
                    className="w-full text-center py-3 bg-[#0b1329]/80 border border-gray-800 group-hover:border-[#00d8ff]/40 text-[#00d8ff] group-hover:bg-[#00d8ff]/5 hover:!bg-[#00d8ff] hover:!text-black transition-all rounded-xl font-bold text-sm"
                  >
                    Join Now
                  </Link>
                </div>
              );
            })}

            {contests.length === 0 && !contestsLoading && (
              <div className="col-span-full py-16 text-center text-gray-500 border border-dashed border-gray-800 rounded-3xl bg-[#0b1329]/10">
                No active or upcoming contests found at this moment. Check back later!
              </div>
            )}

          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="py-8 border-t border-gray-800/30 text-center text-xs text-gray-600">
        &copy; {new Date().getFullYear()} TERMINAL.CORE. Powered by Node.js, React, Tailwind, and Supabase.
      </footer>

    </div>
  );
}
