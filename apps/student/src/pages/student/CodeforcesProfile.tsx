import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/axios';
import { ArrowLeft, Loader2, Activity } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PlatformHeatmap } from './PlatformHeatmap';
import { PlatformContestGraphCard } from './PlatformContestGraphCard';

export function CodeforcesProfile({ username }: { username?: string }) {
  const { data: profiles, isLoading } = useQuery({
    queryKey: ['platform-profiles'],
    queryFn: async () => {
      const res = await api.get('/platforms/profiles');
      return res.data;
    }
  });

  const cf = profiles?.codeforces;

  if (isLoading) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-[#3b82f6]" size={32} /></div>;
  }

  if (!cf) {
    return (
      <div className="p-8 text-center text-gray-400">
        <h2 className="text-2xl font-bold mb-4">Codeforces Not Connected</h2>
        <Link to="/student/dashboard" className="text-[#3b82f6] hover:underline">Go to Dashboard to Connect</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-6">
        <Link to="/student/dashboard" className="text-gray-400 hover:text-white transition-colors">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold text-white flex items-center gap-3">
          <div className="w-8 h-8 bg-[#3b82f6]/20 rounded-md flex items-center justify-center text-[#3b82f6]">C</div>
          Codeforces Profile
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: User Card */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-surface rounded-2xl p-6 border border-outline-variant">
            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${cf.username}`} className="w-24 h-24 rounded-2xl mx-auto mb-4 bg-surface-container-low" alt="Avatar" />
            <h2 className="text-xl font-bold text-center text-white">@{cf.username}</h2>
            <div className="text-center text-sm font-bold capitalize text-gray-400 mb-6" style={{ color: getCfColor(cf.rating) }}>{cf.rank}</div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Rating</span>
                <span className="font-bold" style={{ color: getCfColor(cf.rating) }}>{cf.rating}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Max Rating</span>
                <span className="font-bold" style={{ color: getCfColor(cf.maxRating) }}>{cf.maxRating}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Total Solved</span>
                <span className="font-bold text-white">{cf.totalSolved}</span>
              </div>
            </div>
            <a 
              href={`https://codeforces.com/profile/${cf.username}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="mt-6 block w-full py-2 bg-[#3b82f6]/10 text-[#3b82f6] text-center rounded-xl font-bold hover:bg-[#3b82f6]/20 transition-colors"
            >
              View on Codeforces
            </a>
          </div>
        </div>

        {/* Right Column: Stats & Heatmap */}
        <CodeforcesPanel cf={cf} />
      </div>
    </div>
  );
}

export function CodeforcesPanel({ cf }: { cf: any }) {
  // Single-color donut for total solved
  const circ = 2 * Math.PI * 42;
  const solved = cf.totalSolved || 0;
  const solvedArc = solved > 0 ? Math.min(circ, circ * 0.75) : 0; // visual proportion

  return (
    <div className="lg:col-span-9 flex flex-col gap-4 lg:gap-6">
      {/* Top Grid: Contest Stats + Problem Ring */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">

        {/* Contest Rating Card — matches LMS layout */}
        <div className="bg-surface rounded-xl p-4 flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
          <div className="flex justify-between items-start text-xs text-on-surface-variant mb-4">
            <div>
              <div className="mb-1 text-sm font-medium">Contest Rating</div>
              <div className="text-2xl font-bold text-on-surface">{cf.rating}</div>
            </div>
            <div>
              <div className="mb-1">Max Rating</div>
              <div className="text-on-surface font-bold">{cf.maxRating}</div>
            </div>
            <div>
              <div className="mb-1">Contests</div>
              <div className="text-on-surface font-bold">{cf.contestCount}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 mt-auto">
            <div className="bg-surface-container-low p-3 rounded-xl">
              <div className="text-gray-400 text-xs mb-1">Rank</div>
              <div className="text-sm font-bold capitalize" style={{ color: getCfColor(cf.rating) }}>{cf.rank}</div>
            </div>
            <div className="bg-surface-container-low p-3 rounded-xl flex justify-between items-center">
              <div>
                <div className="text-gray-400 text-xs mb-1">Streak</div>
                <div className="text-sm font-bold text-white">{cf.streak || 0} <span className="text-xs text-gray-400 font-normal">days</span></div>
              </div>
              <Activity className="text-[#3b82f6] opacity-50" size={20} />
            </div>
          </div>
        </div>

        {/* Problem Solving Card — simple donut like LMS */}
        <div className="bg-surface rounded-xl p-4 flex items-center shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
          <div className="flex flex-1 items-center justify-center relative w-32 h-32">
            <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" stroke="#3e3e3e" strokeWidth="3" fill="transparent" />
              {solvedArc > 0 && <circle cx="50" cy="50" r="42" stroke="#3b82f6" strokeWidth="4" fill="transparent" strokeDasharray={`${solvedArc} ${circ}`} strokeLinecap="round" />}
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-on-surface leading-none">{solved}</span>
              <span className="text-[10px] text-on-surface-variant mt-0.5 border-t border-outline-variant pt-0.5 px-1 font-medium">Solved</span>
            </div>
          </div>

          {/* Stat breakdown */}
          <div className="flex-1 flex flex-col gap-3 justify-center text-xs px-2">
            <div className="flex flex-col gap-1 w-full">
              <div className="flex justify-between font-medium">
                <span className="text-[#3b82f6]">Rating</span>
                <span className="text-on-surface font-bold">{cf.rating}</span>
              </div>
              <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                <div className="h-full bg-[#3b82f6] rounded-full" style={{ width: `${Math.min(100, (cf.rating / 3000) * 100)}%` }}></div>
              </div>
            </div>
            <div className="flex flex-col gap-1 w-full">
              <div className="flex justify-between font-medium">
                <span className="text-[#60a5fa]">Max Rating</span>
                <span className="text-on-surface font-bold">{cf.maxRating}</span>
              </div>
              <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                <div className="h-full bg-[#60a5fa] rounded-full" style={{ width: `${Math.min(100, (cf.maxRating / 3000) * 100)}%` }}></div>
              </div>
            </div>
            <div className="flex flex-col gap-1 w-full">
              <div className="flex justify-between font-medium">
                <span className="text-[#93c5fd]">Contests</span>
                <span className="text-on-surface font-bold">{cf.contestCount}</span>
              </div>
              <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                <div className="h-full bg-[#93c5fd] rounded-full" style={{ width: `${Math.min(100, (cf.contestCount / 100) * 100)}%` }}></div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Contest Rating Graph */}
      <PlatformContestGraphCard 
        platform="codeforces" 
        rating={cf.rating} 
        globalRank={cf.rank} 
        attended={cf.contestCount}
        color="#3b82f6" 
      />

      {/* Activity Heatmap */}
      <PlatformHeatmap
        platform="codeforces"
        statRight={<>Streak: <span className="text-on-surface">{cf.streak || 0}</span></>}
        colors={['#1e3a8a', '#1d4ed8', '#3b82f6', '#60a5fa']}
      />
    </div>
  );
}

export function getCfColor(rating: number) {
  if (rating >= 2400) return '#ff0000'; // Grandmaster
  if (rating >= 2100) return '#ff8c00'; // Master
  if (rating >= 1900) return '#aa00aa'; // Candidate Master
  if (rating >= 1600) return '#0000ff'; // Expert
  if (rating >= 1400) return '#03a89e'; // Specialist
  if (rating >= 1200) return '#008000'; // Pupil
  return '#808080'; // Newbie
}
