import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/axios';
import { ArrowLeft, Loader2, Calendar } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PlatformHeatmap } from './PlatformHeatmap';
import { PlatformContestGraphCard } from './PlatformContestGraphCard';

export function LeetCodeProfile() {
  const { data: profiles, isLoading } = useQuery({
    queryKey: ['platform-profiles'],
    queryFn: async () => {
      const res = await api.get('/platforms/profiles');
      return res.data;
    }
  });

  const leetcode = profiles?.leetcode;

  if (isLoading) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-[#ffa116]" size={32} /></div>;
  }

  if (!leetcode) {
    return (
      <div className="p-8 text-center text-gray-400">
        <h2 className="text-2xl font-bold mb-4">LeetCode Not Connected</h2>
        <Link to="/student/dashboard" className="text-[#ffa116] hover:underline">Go to Dashboard to Connect</Link>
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
          <div className="w-8 h-8 bg-[#ffa116]/20 rounded-md flex items-center justify-center text-[#ffa116]">L</div>
          LeetCode Profile
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: User Card */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-surface rounded-2xl p-6 border border-outline-variant">
            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${leetcode.username}`} className="w-24 h-24 rounded-2xl mx-auto mb-4 bg-surface-container-low" alt="Avatar" />
            <h2 className="text-xl font-bold text-center text-white">@{leetcode.username}</h2>
            <div className="text-center text-sm text-gray-400 mb-6">Rank: {leetcode.globalRank || 'Unranked'}</div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Contest Rating</span>
                <span className="font-bold text-[#ffa116]">{leetcode.rating}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Total Solved</span>
                <span className="font-bold text-white">{leetcode.totalSolved}</span>
              </div>
            </div>
            <a 
              href={`https://leetcode.com/${leetcode.username}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="mt-6 block w-full py-2 bg-[#ffa116]/10 text-[#ffa116] text-center rounded-xl font-bold hover:bg-[#ffa116]/20 transition-colors"
            >
              View on LeetCode
            </a>
          </div>
        </div>

        {/* Right Column: Stats & Heatmap */}
        <LeetCodePanel leetcode={leetcode} />
      </div>
    </div>
  );
}

export function LeetCodePanel({ leetcode }: { leetcode: any }) {
  // Donut chart calculations
  const circ = 2 * Math.PI * 42;
  const total = leetcode.totalSolved > 0 ? leetcode.totalSolved : 1;

  const gap = 6;
  const activeSections = [leetcode.solvedEasy, leetcode.solvedMedium, leetcode.solvedHard].filter(c => c > 0).length;
  const totalGaps = Math.max(0, activeSections) * gap;
  const availableCirc = Math.max(0, circ - totalGaps);

  const easyBgL = leetcode.solvedEasy > 0 ? (leetcode.solvedEasy / total) * availableCirc : 0;
  const medBgL = leetcode.solvedMedium > 0 ? (leetcode.solvedMedium / total) * availableCirc : 0;
  const hardBgL = leetcode.solvedHard > 0 ? (leetcode.solvedHard / total) * availableCirc : 0;

  let currentOffset = 0;
  const easyOffset = currentOffset;
  if (easyBgL > 0) currentOffset -= (easyBgL + gap);
  const medOffset = currentOffset;
  if (medBgL > 0) currentOffset -= (medBgL + gap);
  const hardOffset = currentOffset;

  return (
    <div className="lg:col-span-9 flex flex-col gap-4 lg:gap-6">
      {/* Top Grid: Contest Stats + Problem Ring */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">

        {/* Contest Rating Card — matches LMS layout */}
        <div className="bg-surface rounded-xl p-4 flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
          <div className="flex justify-between items-start text-xs text-on-surface-variant mb-4">
            <div>
              <div className="mb-1 text-sm font-medium">Contest Rating</div>
              <div className="text-2xl font-bold text-on-surface">{leetcode.rating}</div>
            </div>
            <div>
              <div className="mb-1">Global Ranking</div>
              <div className="text-on-surface font-bold">{leetcode.globalRank ? leetcode.globalRank.toLocaleString() : '-'}</div>
            </div>
            <div>
              <div className="mb-1">Streak</div>
              <div className="text-on-surface font-bold">{leetcode.streak || 0}</div>
            </div>
          </div>

          <div className="bg-surface-container-low p-3 rounded-xl flex justify-between items-center mt-auto">
            <div>
              <div className="text-gray-400 text-xs mb-1">Current Streak</div>
              <div className="text-lg font-bold text-white">{leetcode.streak || 0} <span className="text-sm text-gray-400 font-normal">days</span></div>
            </div>
            <Calendar className="text-[#ffa116] opacity-50" size={28} />
          </div>
        </div>

        {/* Problem Solving Donut + Breakdown — matches LMS layout */}
        <div className="bg-surface rounded-xl p-4 flex items-center shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
          <div className="flex flex-1 items-center justify-center relative w-32 h-32">
            <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
              {easyBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#2cbb5d" opacity="0.15" strokeWidth="3" fill="transparent" strokeDasharray={`${easyBgL} ${circ}`} strokeDashoffset={easyOffset} strokeLinecap="round" />}
              {medBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#ffc01e" opacity="0.15" strokeWidth="3" fill="transparent" strokeDasharray={`${medBgL} ${circ}`} strokeDashoffset={medOffset} strokeLinecap="round" />}
              {hardBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#ef4743" opacity="0.15" strokeWidth="3" fill="transparent" strokeDasharray={`${hardBgL} ${circ}`} strokeDashoffset={hardOffset} strokeLinecap="round" />}

              {easyBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#2cbb5d" strokeWidth="4" fill="transparent" strokeDasharray={`${easyBgL} ${circ}`} strokeDashoffset={easyOffset} strokeLinecap="round" />}
              {medBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#ffc01e" strokeWidth="4" fill="transparent" strokeDasharray={`${medBgL} ${circ}`} strokeDashoffset={medOffset} strokeLinecap="round" />}
              {hardBgL > 0 && <circle cx="50" cy="50" r="42" stroke="#ef4743" strokeWidth="4" fill="transparent" strokeDasharray={`${hardBgL} ${circ}`} strokeDashoffset={hardOffset} strokeLinecap="round" />}
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-on-surface leading-none">{leetcode.totalSolved}</span>
              <span className="text-[10px] text-on-surface-variant mt-0.5 border-t border-outline-variant pt-0.5 px-1 font-medium">Solved</span>
            </div>
          </div>

          {/* Difficulty breakdown with progress bars */}
          <div className="flex-1 flex flex-col gap-3 justify-center text-xs px-2">
            <div className="flex flex-col gap-1 w-full">
              <div className="flex justify-between font-medium">
                <span className="text-[#2cbb5d]">Easy</span>
                <span><span className="text-on-surface font-bold">{leetcode.solvedEasy}</span></span>
              </div>
              <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                <div className="h-full bg-[#2cbb5d] rounded-full" style={{ width: `${Math.min(100, (leetcode.solvedEasy / (total || 1)) * 100)}%` }}></div>
              </div>
            </div>
            <div className="flex flex-col gap-1 w-full">
              <div className="flex justify-between font-medium">
                <span className="text-[#ffc01e]">Med.</span>
                <span><span className="text-on-surface font-bold">{leetcode.solvedMedium}</span></span>
              </div>
              <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                <div className="h-full bg-[#ffc01e] rounded-full" style={{ width: `${Math.min(100, (leetcode.solvedMedium / (total || 1)) * 100)}%` }}></div>
              </div>
            </div>
            <div className="flex flex-col gap-1 w-full">
              <div className="flex justify-between font-medium">
                <span className="text-[#ef4743]">Hard</span>
                <span><span className="text-on-surface font-bold">{leetcode.solvedHard}</span></span>
              </div>
              <div className="h-1.5 w-full bg-background rounded-full overflow-hidden">
                <div className="h-full bg-[#ef4743] rounded-full" style={{ width: `${Math.min(100, (leetcode.solvedHard / (total || 1)) * 100)}%` }}></div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Contest Rating Graph */}
      <PlatformContestGraphCard 
        platform="leetcode" 
        rating={leetcode.rating} 
        globalRank={leetcode.globalRank} 
        color="#ffa116" 
      />

      {/* Activity Heatmap */}
      <PlatformHeatmap
        platform="leetcode"
        statRight={<>Max streak: <span className="text-on-surface">{leetcode.streak || 0}</span></>}
        colors={['#5a3e00', '#8B6914', '#c99a2e', '#ffa116']}
      />
    </div>
  );
}
