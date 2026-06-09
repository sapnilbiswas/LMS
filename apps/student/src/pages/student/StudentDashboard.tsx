import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../api/axios';
import { useQuery } from '@tanstack/react-query';
import {
  Trophy,
  CheckCircle2,
  TrendingUp,
  Code2,
  ArrowRight,
  Clock,
  GraduationCap,
  Camera,
  Edit2,
  Save,
  Loader2,
  Target,
  User,
  Mail,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { Link } from 'react-router-dom';
import React from 'react';
import { Skeleton } from '../../components/ui/Skeleton';
import { PlatformProfilesCard } from './PlatformProfilesCard';
import { LeetCodePanel } from './LeetCodeProfile';
import { CodeforcesPanel } from './CodeforcesProfile';
import { CodeChefPanel } from './CodeChefProfile';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, error: any }> {
  constructor(props: any) { super(props); this.state = { hasError: false, error: null }; }
  static getDerivedStateFromError(error: any) { return { hasError: true, error }; }
  render() {
    if (this.state.hasError) {
      return <div className="p-8 text-red-500 bg-black h-screen w-full font-mono text-xs overflow-auto"><h1>ERROR</h1><pre>{this.state.error?.message}</pre><pre>{this.state.error?.stack}</pre></div>;
    }
    return this.props.children;
  }
}

export function StudentDashboard() {
  return <ErrorBoundary><StudentDashboardContent /></ErrorBoundary>;
}

function StudentDashboardContent() {
  const { user, setUser } = useAuth();

  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'ac' | 'contests'>('ac');
  const [activeView, setActiveView] = useState<string>('lms');

  // Profile State
  const [isEditing, setIsEditing] = useState(false);
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [githubUrl, setGithubUrl] = useState(user?.githubUrl || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedinUrl || '');
  const [personalSiteUrl, setPersonalSiteUrl] = useState(user?.personalSiteUrl || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getDicebearAvatar = (name: string) => {
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(name)}`;
  };
  const currentAvatar = user?.avatarUrl || getDicebearAvatar(user?.name || 'Student');

  // Profile Handlers
  const handleSaveProfile = async () => {
    setIsSaving(true);
    try {
      const { data } = await api.put('/auth/me', {
        bio,
        avatarUrl: avatarUrl.trim() === '' ? undefined : avatarUrl,
        githubUrl: githubUrl.trim() === '' ? undefined : githubUrl,
        linkedinUrl: linkedinUrl.trim() === '' ? undefined : linkedinUrl,
        personalSiteUrl: personalSiteUrl.trim() === '' ? undefined : personalSiteUrl
      });
      setUser({ ...data.user, collegeName: data.college?.name });
      setIsEditing(false);
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEdit = () => {
    setBio(user?.bio || '');
    setAvatarUrl(user?.avatarUrl || '');
    setGithubUrl(user?.githubUrl || '');
    setLinkedinUrl(user?.linkedinUrl || '');
    setPersonalSiteUrl(user?.personalSiteUrl || '');
    setIsEditing(false);
  };

  const handleAvatarClick = () => {
    if (isEditing && !isUploadingAvatar) {
      fileInputRef.current?.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);
    const formData = new FormData();
    formData.append('avatar', file);

    try {
      const { data } = await api.post('/auth/upload-avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUser({ ...data.user, collegeName: data.college?.name });
      setAvatarUrl(data.user.avatarUrl || '');
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to upload image');
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const { data: stats, isLoading: statsLoading, isError: statsError } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const { data } = await api.get('/student/dashboard');
      return data;
    }
  });

  const { data: contests = [], isLoading: contestsLoading } = useQuery({
    queryKey: ['contests'],
    queryFn: async () => {
      const { data } = await api.get('/contests');
      return Array.isArray(data) ? data : (data?.data || []);
    }
  });

  const { data: profiles } = useQuery({
    queryKey: ['platform-profiles'],
    queryFn: async () => {
      const res = await api.get('/platforms/profiles');
      return res.data;
    }
  });

  useEffect(() => {
    if (scrollRef.current && stats) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [stats]);



  const getSubmissionsForDay = (daysAgo: number) => {
    if (!stats || !stats.activityMap) return 0;
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return stats.activityMap[d.toDateString()] || 0;
  };

  const now = new Date();
  const activeContests = contests.filter((c: any) => new Date(c.endTime) > now);

  const hasProfiles = profiles && (profiles.leetcode || profiles.codeforces || profiles.codechef);
  const isFullyVerified = profiles && 
    (!profiles.leetcode || profiles.leetcode.isVerified) && 
    (!profiles.codeforces || profiles.codeforces.isVerified) && 
    (!profiles.codechef || profiles.codechef.isVerified);
  const needsVerification = hasProfiles && !isFullyVerified;

  if (statsError) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background w-full h-full p-8 text-on-surface">
        <div className="bg-red-900/20 border border-red-500/50 p-8 rounded-xl text-center max-w-md">
          <h2 className="text-xl font-bold text-red-400 mb-2">Could not load dashboard</h2>
          <p className="text-sm text-gray-400">There was a problem communicating with the server. Please check your connection and try again.</p>
        </div>
      </div>
    );
  }

  const renderStatsSkeleton = () => (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 mt-4">
      <div className="lg:col-span-3 lg:col-start-1">
        <Skeleton className="w-full h-[600px] rounded-xl bg-surface" />
      </div>
      <div className="lg:col-span-9 lg:col-start-4 flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-[200px] rounded-xl bg-surface" />
          <Skeleton className="h-[200px] rounded-xl bg-surface" />
        </div>
        <Skeleton className="h-[200px] rounded-xl bg-surface" />
        <Skeleton className="h-[300px] rounded-xl bg-surface" />
      </div>
    </div>
  );

  return (
    <div className="flex-1 flex flex-col h-full overflow-y-auto bg-background w-full text-on-surface-variant">
      <div className="p-4 md:p-6 lg:p-8 max-w-[1200px] mx-auto w-full flex flex-col">

        {needsVerification && (
          <div className="mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-[#e8f5e9] border border-[#a5d6a7] p-4 rounded-xl shadow-sm">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="text-[#2cbb5d] shrink-0 mt-0.5" size={24} />
              <div>
                <h3 className="text-black font-bold text-lg mb-1">You aren't verified yet</h3>
                <p className="text-black/80 text-sm">Get verified to unlock your exclusive Mirai card — your stamp of authenticity and access your rankings on the leaderboard.</p>
              </div>
            </div>
            <button 
              onClick={() => {
                const el = document.getElementById('platform-profiles-section');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  // Add a brief highlight effect
                  el.classList.add('ring-4', 'ring-[#ffa116]', 'rounded-xl', 'transition-all', 'duration-500');
                  setTimeout(() => el.classList.remove('ring-4', 'ring-[#ffa116]'), 2000);
                }
              }}
              className="bg-black text-white hover:bg-black/80 px-6 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap transition-colors"
            >
              Verify Profile &rarr;
            </button>
          </div>
        )}

        {statsLoading ? renderStatsSkeleton() : !stats ? null : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">

            {/* Left Column: Profile Card (LeetCode Style) */}
            <div className="lg:col-span-3 flex flex-col gap-6">

              <div className="flex flex-col">
                <button onClick={() => setActiveView('lms')} className="text-left">
                  <div className="flex items-center gap-4 mb-4 hover:opacity-80 transition-opacity">
                  <div
                    className={`relative group ${isEditing ? 'cursor-pointer' : ''}`}
                    onClick={handleAvatarClick}
                  >
                    <img
                      src={isEditing && avatarUrl ? avatarUrl : currentAvatar}
                      alt="Profile"
                      className="w-20 h-20 rounded-xl object-cover bg-surface"
                      referrerPolicy="no-referrer"
                    />
                    {isEditing && (
                      <div className={`absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl transition-opacity ${isUploadingAvatar ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                        {isUploadingAvatar ? <Loader2 className="text-white animate-spin" size={20} /> : <Camera className="text-white" size={20} />}
                      </div>
                    )}
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      className="hidden"
                      accept="image/*"
                    />
                  </div>
                  <div className="flex flex-col">
                    <h1 className="text-xl font-bold text-on-surface leading-tight">{user?.name}</h1>
                    <span className="text-sm text-on-surface-variant">@{user?.name?.toLowerCase().replace(/\s+/g, '') || 'student'}</span>
                    <span className="text-xs font-semibold text-[#ffa116] mt-1 flex items-center gap-1">
                      Rank {stats.totalSolved >= 50 ? 'Expert' : stats.totalSolved >= 20 ? 'Intermediate' : 'Beginner'}
                    </span>
                  </div>
                </div>
                </button>

                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="w-full bg-[#2cbb5d]/10 text-[#2cbb5d] hover:bg-[#2cbb5d]/20 border border-[#2cbb5d]/30 font-semibold py-2 rounded-lg text-sm transition-colors mb-4 flex items-center justify-center gap-2"
                  >
                    Edit Profile
                  </button>
                ) : (
                  <div className="flex flex-col gap-3 mb-4">
                    <textarea
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Add a bio..."
                      rows={3}
                      className="w-full bg-surface border border-outline-variant focus:border-[#ffa116] rounded-lg p-2.5 text-sm text-on-surface transition-all resize-none outline-none"
                    />
                    <div className="flex gap-2">
                      <button onClick={handleCancelEdit} disabled={isSaving} className="flex-1 py-2 rounded-lg text-sm font-semibold bg-surface-container-high hover:bg-[#4a4a4a] text-white transition-colors">
                        Cancel
                      </button>
                      <button onClick={handleSaveProfile} disabled={isSaving} className="flex-1 py-2 rounded-lg text-sm font-semibold bg-[#2cbb5d] hover:bg-[#25a04e] text-white transition-colors flex items-center justify-center gap-2">
                        {isSaving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
                      </button>
                    </div>
                  </div>
                )}

                {!isEditing && (
                  <p className="text-sm text-on-surface-variant mb-6 whitespace-pre-wrap leading-relaxed">
                    {user?.bio || <span className="italic text-on-surface-variant">No bio provided.</span>}
                  </p>
                )}

                {/* Social Links */}
                {isEditing ? (
                  <div className="flex flex-col gap-3 text-xs mb-8 pb-6 border-b border-outline-variant">
                    <div className="flex items-center gap-3"><Target size={14} className="text-on-surface-variant" /> Earth</div>
                    <div className="flex items-center gap-3">
                      <Code2 size={14} className="text-on-surface-variant" />
                      <input type="text" value={githubUrl} onChange={e => setGithubUrl(e.target.value)} placeholder="github.com/username" className="flex-1 bg-surface border border-outline-variant focus:border-[#ffa116] rounded p-1.5 text-xs text-on-surface outline-none" />
                    </div>
                    <div className="flex items-center gap-3">
                      <User size={14} className="text-on-surface-variant" />
                      <input type="text" value={linkedinUrl} onChange={e => setLinkedinUrl(e.target.value)} placeholder="linkedin.com/in/username" className="flex-1 bg-surface border border-outline-variant focus:border-[#ffa116] rounded p-1.5 text-xs text-on-surface outline-none" />
                    </div>
                    <div className="flex items-center gap-3">
                      <ArrowRight size={14} className="text-on-surface-variant -rotate-45 transform" />
                      <input type="text" value={personalSiteUrl} onChange={e => setPersonalSiteUrl(e.target.value)} placeholder="personal-site.com" className="flex-1 bg-surface border border-outline-variant focus:border-[#ffa116] rounded p-1.5 text-xs text-on-surface outline-none" />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 text-xs mb-8 pb-6 border-b border-outline-variant">
                    <div className="flex items-center gap-3"><Target size={14} className="text-on-surface-variant" /> Earth</div>
                    {(githubUrl || !isEditing) && (
                      <a href={githubUrl.startsWith('http') ? githubUrl : `https://${githubUrl || 'github.com'}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-on-surface hover:text-[#ffa116] transition-colors">
                        <Code2 size={14} className="text-on-surface-variant" /> {githubUrl ? githubUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : 'github.com'}
                      </a>
                    )}
                    {(linkedinUrl || !isEditing) && (
                      <a href={linkedinUrl.startsWith('http') ? linkedinUrl : `https://${linkedinUrl || 'linkedin.com'}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-on-surface hover:text-[#ffa116] transition-colors">
                        <User size={14} className="text-on-surface-variant" /> {linkedinUrl ? linkedinUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : 'linkedin.com'}
                      </a>
                    )}
                    {(personalSiteUrl || !isEditing) && (
                      <a href={personalSiteUrl.startsWith('http') ? personalSiteUrl : `https://${personalSiteUrl || 'personal-site.com'}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-on-surface hover:text-[#ffa116] transition-colors">
                        <ArrowRight size={14} className="text-on-surface-variant -rotate-45 transform" /> {personalSiteUrl ? personalSiteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '') : 'personal-site.com'}
                      </a>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-4">
                  <h3 className="text-sm font-bold text-on-surface">Community Stats</h3>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2"><CheckCircle2 size={14} className="text-[#3ea8ff]" /> Solutions</span>
                    <span className="font-semibold text-on-surface">{stats?.totalSubmissions || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2"><Trophy size={14} className="text-[#ffa116]" /> Contests</span>
                    <span className="font-semibold text-on-surface">{stats?.contestsJoined || 0}</span>
                  </div>
                </div>

                <div id="platform-profiles-section" className="flex flex-col gap-4 mt-8 p-1">
                  <PlatformProfilesCard activeView={activeView} onSelectView={setActiveView} />
                </div>
              </div>

            </div>

            {/* Right Column: Main Content */}
            {activeView === 'lms' && (
              <div className="lg:col-span-9 flex flex-col gap-4 lg:gap-6">

              {/* Top Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">

                {/* Contest Rating & Classroom Card (Styled to look like LeetCode Rating Card) */}
                <div className="bg-surface rounded-xl p-4 flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                  <div>
                    <div className="flex justify-between items-start text-xs text-on-surface-variant mb-4">
                      <div>
                        <div className="mb-1 text-sm font-medium">Contest Rating</div>
                        <div className="text-2xl font-bold text-on-surface">
                          {profiles?.leetcode ? profiles.leetcode.rating : (profiles?.codeforces ? profiles.codeforces.rating : 'N/A')}
                        </div>
                      </div>
                      <div>
                        <div className="mb-1">Global Ranking</div>
                        <div className="text-on-surface font-bold">
                          {profiles?.leetcode?.globalRank ? profiles.leetcode.globalRank.toLocaleString() : '-'} 
                        </div>
                      </div>
                      <div>
                        <div className="mb-1">Attended</div>
                        <div className="text-on-surface font-bold">{stats.contestsJoined}</div>
                      </div>
                    </div>

                    <h3 className="text-sm font-bold text-on-surface mb-3 mt-6"><GraduationCap className="inline mr-1" size={16} /> College / Institution</h3>
                    <div className="flex gap-2 w-full bg-background border border-outline-variant rounded-lg px-4 py-2 text-on-surface font-medium text-sm truncate" title={user?.collegeName || 'Not specified'}>
                      {user?.collegeName || 'Not specified'}
                    </div>
                  </div>
                </div>

                {/* Problem Solving Circular Progress Card (Exact match to screenshot) */}
                <div className="bg-surface rounded-xl p-4 flex items-center shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                  <div className="flex flex-1 items-center justify-center relative w-32 h-32">
                    <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
                      {(() => {
                        const circ = 2 * Math.PI * 42;
                        const total = stats.grandTotalProblems > 0 ? stats.grandTotalProblems : 1;

                        const gap = 6;
                        const activeSections = [stats.totalEasyCount, stats.totalMediumCount, stats.totalHardCount].filter(c => c > 0).length;
                        const totalGaps = Math.max(0, activeSections) * gap;
                        const availableCirc = Math.max(0, circ - totalGaps);

                        const easyBgL = stats.totalEasyCount > 0 ? (stats.totalEasyCount / total) * availableCirc : 0;
                        const medBgL = stats.totalMediumCount > 0 ? (stats.totalMediumCount / total) * availableCirc : 0;
                        const hardBgL = stats.totalHardCount > 0 ? (stats.totalHardCount / total) * availableCirc : 0;

                        const easyL = stats.totalEasyCount > 0 ? (stats.easySolved / stats.totalEasyCount) * easyBgL : 0;
                        const medL = stats.totalMediumCount > 0 ? (stats.mediumSolved / stats.totalMediumCount) * medBgL : 0;
                        const hardL = stats.totalHardCount > 0 ? (stats.hardSolved / stats.totalHardCount) * hardBgL : 0;

                        let currentOffset = 0;
                        const easyOffset = currentOffset;
                        if (easyBgL > 0) currentOffset -= (easyBgL + gap);
                        const medOffset = currentOffset;
                        if (medBgL > 0) currentOffset -= (medBgL + gap);
                        const hardOffset = currentOffset;

                        return (
                          <>
                            {/* Background Arcs */}
                            {easyBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#2cbb5d" opacity="0.15" strokeWidth="3" fill="transparent" strokeDasharray={`${easyBgL} ${circ}`} strokeDashoffset={easyOffset} strokeLinecap="round" />}
                            {medBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#ffc01e" opacity="0.15" strokeWidth="3" fill="transparent" strokeDasharray={`${medBgL} ${circ}`} strokeDashoffset={medOffset} strokeLinecap="round" />}
                            {hardBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#ef4743" opacity="0.15" strokeWidth="3" fill="transparent" strokeDasharray={`${hardBgL} ${circ}`} strokeDashoffset={hardOffset} strokeLinecap="round" />}

                            {/* Foreground Arcs */}
                            {easyL > 0 && <circle cx="50" cy="50" r="42" stroke="#2cbb5d" strokeWidth="4" fill="transparent" strokeDasharray={`${easyL} ${circ}`} strokeDashoffset={easyOffset} strokeLinecap="round" />}
                            {medL > 0 && <circle cx="50" cy="50" r="42" stroke="#ffc01e" strokeWidth="4" fill="transparent" strokeDasharray={`${medL} ${circ}`} strokeDashoffset={medOffset} strokeLinecap="round" />}
                            {hardL > 0 && <circle cx="50" cy="50" r="42" stroke="#ef4743" strokeWidth="4" fill="transparent" strokeDasharray={`${hardL} ${circ}`} strokeDashoffset={hardOffset} strokeLinecap="round" />}
                          </>
                        );
                      })()}
                    </svg>
                    <div className="absolute flex flex-col items-center justify-center">
                      <span className="text-2xl font-bold text-on-surface leading-none">{stats.totalSolved}</span>
                      <span className="text-[10px] text-on-surface-variant mt-0.5 border-t border-outline-variant pt-0.5 px-1 font-medium">/{stats.grandTotalProblems}</span>
                    </div>
                  </div>

                  {/* Difficulty breakdown */}
                  <div className="flex-1 flex flex-col gap-3 justify-center text-xs px-2">
                    <div className="flex flex-col gap-1 w-full">
                      <div className="flex justify-between font-medium">
                        <span className="text-[#2cbb5d]">Easy</span>
                        <span><span className="text-on-surface font-bold">{stats.easySolved}</span><span className="text-on-surface-variant">/{stats.totalEasyCount}</span></span>
                      </div>
                      <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                        <div className="h-full bg-[#2cbb5d] rounded-full" style={{ width: `${(stats.easySolved / (stats.totalEasyCount || 1)) * 100}%` }}></div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 w-full">
                      <div className="flex justify-between font-medium">
                        <span className="text-[#ffc01e]">Med.</span>
                        <span><span className="text-on-surface font-bold">{stats.mediumSolved}</span><span className="text-on-surface-variant">/{stats.totalMediumCount}</span></span>
                      </div>
                      <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                        <div className="h-full bg-[#ffc01e] rounded-full" style={{ width: `${(stats.mediumSolved / (stats.totalMediumCount || 1)) * 100}%` }}></div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1 w-full">
                      <div className="flex justify-between font-medium">
                        <span className="text-[#ef4743]">Hard</span>
                        <span><span className="text-on-surface font-bold">{stats.hardSolved}</span><span className="text-on-surface-variant">/{stats.totalHardCount}</span></span>
                      </div>
                      <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                        <div className="h-full bg-[#ef4743] rounded-full" style={{ width: `${(stats.hardSolved / (stats.totalHardCount || 1)) * 100}%` }}></div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* 365 Days Activity Map */}
              <div className="bg-surface rounded-xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.3)] flex flex-col">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full mb-6 gap-2 text-sm">
                  <span className="text-on-surface">
                    <span className="font-bold">{Number(Object.values(stats?.activityMap || {}).reduce((a: number, b: unknown) => a + Number(b), 0))}</span> submissions in the past one year
                  </span>
                  <span className="text-on-surface-variant text-xs font-medium">
                    Total active days: <span className="text-on-surface">{Object.values(stats?.activityMap || {}).filter(v => Number(v) > 0).length}</span> &nbsp;&nbsp;|&nbsp;&nbsp; Max streak: <span className="text-on-surface">{stats?.currentStreak || 0}</span>
                  </span>
                </div>

                <div className="w-full overflow-x-auto pb-2 scrollbar-thin" ref={scrollRef}>
                  <div className="min-w-max pr-2">
                    <div className="flex gap-[6px] mb-1 ml-[32px]">
                      {Array.from({ length: 53 }).map((_, w) => {
                        const todayDayOfWeek = new Date().getDay();
                        const daysAgo = (52 - w) * 7 + (todayDayOfWeek - 3);
                        const d = new Date();
                        d.setDate(d.getDate() - daysAgo);

                        const prevWeekDaysAgo = (52 - (w - 1)) * 7 + (todayDayOfWeek - 3);
                        const prevD = new Date();
                        prevD.setDate(prevD.getDate() - prevWeekDaysAgo);

                        const isNewMonth = w === 0 || d.getMonth() !== prevD.getMonth();

                        return (
                          <div key={w} className="w-[14px] text-[10px] text-on-surface-variant font-medium overflow-visible whitespace-nowrap">
                            {isNewMonth ? d.toLocaleString('default', { month: 'short' }) : ''}
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex gap-[6px]">
                      <div className="flex flex-col gap-[6px] text-[10px] text-on-surface-variant font-medium pr-2">
                        {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((day, i) => (
                          <div key={i} className="h-[14px] flex items-center justify-end leading-none w-6">{day}</div>
                        ))}
                      </div>

                      {Array.from({ length: 53 }).map((_, weekIndex) => (
                        <div key={weekIndex} className="flex flex-col gap-[6px]">
                          {Array.from({ length: 7 }).map((_, dayIndex) => {
                            const todayDayOfWeek = new Date().getDay();
                            const daysAgo = (52 - weekIndex) * 7 + (todayDayOfWeek - dayIndex);
                            if (daysAgo < 0 || daysAgo >= 365) return <div key={dayIndex} className="w-[14px] h-[14px]" />;

                            const val = getSubmissionsForDay(daysAgo);
                            let color = 'bg-surface-container-high';
                            if (val >= 1 && val <= 2) color = 'bg-[#00441b]';
                            else if (val >= 3 && val <= 5) color = 'bg-[#006d2c]';
                            else if (val >= 6 && val <= 9) color = 'bg-[#2ca25f]';
                            else if (val >= 10) color = 'bg-[#2cbb5d]';

                            const d = new Date();
                            d.setDate(d.getDate() - daysAgo);
                            return (
                              <div
                                key={dayIndex}
                                className={`w-[14px] h-[14px] rounded-[3px] ${color} hover:ring-1 hover:ring-on-surface transition-all cursor-pointer`}
                                title={`${val} submissions on ${d.toDateString()}`}
                              />
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex justify-between w-full gap-2 items-center text-[10px] mt-4 text-on-surface-variant min-w-max pr-4">
                  <div className="flex items-center gap-1">
                    <span>Less</span>
                    <div className="w-3 h-3 rounded-[2px] bg-surface-container-high" />
                    <div className="w-3 h-3 rounded-[2px] bg-[#00441b]" />
                    <div className="w-3 h-3 rounded-[2px] bg-[#006d2c]" />
                    <div className="w-3 h-3 rounded-[2px] bg-[#2ca25f]" />
                    <div className="w-3 h-3 rounded-[2px] bg-[#2cbb5d]" />
                    <span>More</span>
                  </div>
                </div>
              </div>

              {/* Recent AC & Actions */}
              <div className="bg-surface rounded-xl shadow-[0_1px_3px_rgba(0,0,0,0.3)] flex flex-col overflow-hidden">
                <div className="flex border-b border-outline-variant px-2 pt-2 bg-surface-container-low">
                  <div 
                    onClick={() => setActiveTab('ac')}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold cursor-pointer transition-colors ${activeTab === 'ac' ? 'border-b-2 border-on-surface text-on-surface' : 'text-on-surface-variant hover:text-on-surface'}`}
                  >
                    <CheckCircle2 size={16} /> Recent AC
                  </div>
                  <div 
                    onClick={() => setActiveTab('contests')}
                    className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold cursor-pointer transition-colors ${activeTab === 'contests' ? 'border-b-2 border-on-surface text-on-surface' : 'text-on-surface-variant hover:text-on-surface'}`}
                  >
                    <Trophy size={16} /> Contests
                  </div>
                </div>

                {activeTab === 'ac' ? (
                  stats?.recentACs && stats.recentACs.length > 0 ? (
                    <div className="flex flex-col p-2">
                      {stats.recentACs.slice(0, 5).map((sub: { id: string, problem: { id: string, title: string }, createdAt: string }, idx: number) => {
                        const diff = now.getTime() - new Date(sub.createdAt).getTime();
                        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                        const hours = Math.floor(diff / (1000 * 60 * 60));
                        const minutes = Math.floor(diff / (1000 * 60));

                        let timeAgoStr = 'Just now';
                        if (days > 0) timeAgoStr = `${days} day${days > 1 ? 's' : ''} ago`;
                        else if (hours > 0) timeAgoStr = `${hours} hour${hours > 1 ? 's' : ''} ago`;
                        else if (minutes > 0) timeAgoStr = `${minutes} minute${minutes > 1 ? 's' : ''} ago`;

                        return (
                          <Link
                            key={sub.id}
                            to={`/app/practice/${sub.problem.id}`}
                            className={`flex items-center justify-between py-3.5 px-4 hover:bg-surface-container-high/30 transition-colors rounded-lg ${idx !== 4 ? 'border-b border-outline-variant' : ''}`}
                          >
                            <span className="font-medium text-sm text-on-surface hover:text-[#ffa116] transition-colors">
                              {sub.problem.title}
                            </span>
                            <span className="text-xs text-on-surface-variant">
                              {timeAgoStr}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-sm text-on-surface-variant">
                      No recent successful submissions.
                    </div>
                  )
                ) : (
                  stats?.recentContests && stats.recentContests.length > 0 ? (
                    <div className="flex flex-col p-2">
                      {stats.recentContests.map((c: any, idx: number) => {
                        const diff = now.getTime() - new Date(c.registeredAt).getTime();
                        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
                        let timeAgoStr = 'Just now';
                        if (days > 0) timeAgoStr = `${days} day${days > 1 ? 's' : ''} ago`;
                        
                        return (
                          <div key={c.id} className={`flex items-center justify-between py-3.5 px-4 hover:bg-surface-container-high/30 transition-colors rounded-lg ${idx !== stats.recentContests.length - 1 ? 'border-b border-outline-variant' : ''}`}>
                            <span className="font-medium text-sm text-on-surface">{c.title}</span>
                            <div className="flex items-center gap-4">
                              <span className="text-on-surface-variant text-xs font-semibold">Score: {c.score || 0}</span>
                              <span className="text-on-surface-variant text-xs min-w-[60px] text-right">{timeAgoStr}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-10 text-sm text-on-surface-variant">
                      No recent contests.
                    </div>
                  )
                )}
              </div>

              {/* Active Contests (if any) */}
              {activeContests.length > 0 && (
                <div className="bg-surface rounded-xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.3)] mt-2">
                  <h3 className="text-sm font-bold text-on-surface mb-3"><Clock className="inline mr-1 text-[#ffa116]" size={16} /> Active Contests</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {activeContests.map((contest: any) => {
                      const isLive = new Date(contest.startTime) <= now && new Date(contest.endTime) > now;
                      return (
                        <div key={contest.id} className="flex justify-between items-center p-3 bg-background rounded-lg border border-outline-variant">
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-on-surface">{contest.title}</span>
                            <span className="text-[10px] text-on-surface-variant flex items-center gap-1 mt-1">
                              {isLive ? <span className="text-red-500 flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" /> LIVE</span> : 'UPCOMING'} • {new Date(contest.startTime).toLocaleDateString()}
                            </span>
                          </div>
                          <Link to={`/app/contests/${contest.id}/arena`} className="bg-[#ffa116]/10 text-[#ffa116] hover:bg-[#ffa116]/20 px-3 py-1.5 rounded-md text-xs font-bold transition-colors">
                            Enter
                          </Link>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            )}
            {activeView === 'leetcode' && profiles?.leetcode && <LeetCodePanel leetcode={profiles.leetcode} />}
            {activeView === 'codeforces' && profiles?.codeforces && <CodeforcesPanel cf={profiles.codeforces} />}
            {activeView === 'codechef' && profiles?.codechef && <CodeChefPanel cc={profiles.codechef} />}
          </div>
        )}
      </div>
    </div>
  );
}