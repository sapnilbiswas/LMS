import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/axios';
import { ArrowLeft, Loader2, Star, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PlatformHeatmap } from './PlatformHeatmap';
import { PlatformContestGraphCard } from './PlatformContestGraphCard';

export function CodeChefProfile() {
  const { data: profiles, isLoading } = useQuery({
    queryKey: ['platform-profiles'],
    queryFn: async () => {
      const res = await api.get('/platforms/profiles');
      return res.data;
    }
  });

  const cc = profiles?.codechef;

  if (isLoading) {
    return <div className="p-8 flex justify-center"><Loader2 className="animate-spin text-[#8B4513]" size={32} /></div>;
  }

  if (!cc) {
    return (
      <div className="p-8 text-center text-gray-400">
        <h2 className="text-2xl font-bold mb-4">CodeChef Not Connected</h2>
        <Link to="/student/dashboard" className="text-[#8B4513] hover:underline">Go to Dashboard to Connect</Link>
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
          <div className="w-8 h-8 bg-[#8B4513]/20 rounded-md flex items-center justify-center text-[#8B4513]">C</div>
          CodeChef Profile
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: User Card */}
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-surface rounded-2xl p-6 border border-outline-variant">
            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${cc.username}`} className="w-24 h-24 rounded-2xl mx-auto mb-4 bg-surface-container-low" alt="Avatar" />
            <h2 className="text-xl font-bold text-center text-white">@{cc.username}</h2>
            <div className="text-center text-sm font-bold text-[#ffa116] mb-6 flex justify-center items-center gap-1">
              {cc.stars} <Star size={14} fill="#ffa116" />
            </div>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Rating</span>
                <span className="font-bold text-white">{cc.rating}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Highest Rating</span>
                <span className="font-bold text-gray-300">{cc.highestRating}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Global Rank</span>
                <span className="font-bold text-white">{cc.globalRank || '-'}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Total Solved</span>
                <span className="font-bold text-white">{cc.totalSolved}</span>
              </div>
            </div>
            <a 
              href={`https://www.codechef.com/users/${cc.username}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="mt-6 block w-full py-2 bg-[#8B4513]/10 text-[#8B4513] text-center rounded-xl font-bold hover:bg-[#8B4513]/20 transition-colors"
            >
              View on CodeChef
            </a>
          </div>
        </div>

        {/* Right Column: Stats & Heatmap */}
        <CodeChefPanel cc={cc} />
      </div>
    </div>
  );
}

export function CodeChefPanel({ cc }: { cc: any }) {
  return (
    <div className="lg:col-span-9 flex flex-col gap-4 lg:gap-6">
      
      {/* Contest Stats Card */}
      <div className="bg-surface rounded-xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
        <h3 className="text-white font-bold mb-6 text-lg">CodeChef Statistics</h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/50">
            <div className="text-gray-400 text-xs mb-1">Current Rating</div>
            <div className="text-xl font-bold text-on-surface">{cc.rating}</div>
          </div>
          
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/50">
            <div className="text-gray-400 text-xs mb-1">Highest Rating</div>
            <div className="text-xl font-bold text-white">{cc.highestRating}</div>
          </div>
          
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/50">
            <div className="text-gray-400 text-xs mb-1">Stars</div>
            <div className="text-xl font-bold text-[#ffa116] flex items-center gap-1">
              {(cc.stars || '1*').replace('*', '')} <Star size={16} fill="#ffa116" />
            </div>
          </div>
          
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/50">
            <div className="text-gray-400 text-xs mb-1">Problems Solved</div>
            <div className="text-xl font-bold text-white">{cc.totalSolved}</div>
          </div>
          
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/50">
            <div className="text-gray-400 text-xs mb-1">Global Rank</div>
            <div className="text-xl font-bold text-on-surface">{cc.globalRank ? cc.globalRank.toLocaleString() : '-'}</div>
          </div>
          
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/50">
            <div className="text-gray-400 text-xs mb-1">Country Rank</div>
            <div className="text-xl font-bold text-on-surface">{cc.countryRank ? cc.countryRank.toLocaleString() : '-'}</div>
          </div>
          
          <div className="bg-surface-container-low p-4 rounded-xl border border-outline-variant/50">
            <div className="text-gray-400 text-xs mb-1">Badges Earned</div>
            <div className="text-xl font-bold text-white">0</div>
          </div>
        </div>
      </div>

      {/* Contest Rating Graph */}
      <PlatformContestGraphCard 
        platform="codechef" 
        rating={cc.rating} 
        globalRank={cc.globalRank} 
        color="#8B4513" 
      />

      {/* Activity Heatmap */}
      <PlatformHeatmap
        platform="codechef"
        statRight={<>Global Rank: <span className="text-on-surface">{cc.globalRank || '-'}</span></>}
        colors={['#5a2e0c', '#8B4513', '#a0522d', '#cd853f']}
      />
    </div>
  );
}
