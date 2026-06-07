import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/axios';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Loader2 } from 'lucide-react';

interface PlatformContestGraphCardProps {
  platform: 'leetcode' | 'codeforces' | 'codechef';
  rating: number;
  globalRank?: number | string;
  attended?: number;
  color?: string;
}

export function PlatformContestGraphCard({ platform, rating, globalRank, attended, color = '#ffa116' }: PlatformContestGraphCardProps) {
  const { data: history = [], isLoading } = useQuery({
    queryKey: ['rating-history', platform],
    queryFn: async () => {
      const res = await api.get(`/platforms/${platform}/rating-history`);
      return res.data || [];
    }
  });

  const hasData = history.length > 0;

  // Custom Tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-surface border border-outline-variant p-2 rounded-lg shadow-lg text-xs">
          <p className="text-white font-medium mb-1">{data.contestName}</p>
          <p className="text-on-surface-variant">{data.date}</p>
          <p className="text-on-surface font-bold mt-1">Rating: {data.rating}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-surface rounded-xl p-4 lg:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.3)] flex flex-col w-full h-72">
      <div className="flex justify-between items-start text-xs text-on-surface-variant mb-6">
        <div>
          <div className="mb-1 text-sm font-medium">Contest Rating</div>
          <div className="text-2xl font-bold text-on-surface">{rating || '-'}</div>
        </div>
        <div>
          <div className="mb-1">Global Ranking</div>
          <div className="text-on-surface font-bold">{globalRank || '-'}</div>
        </div>
        <div>
          <div className="mb-1">Attended</div>
          <div className="text-on-surface font-bold">{attended || history.length || '-'}</div>
        </div>
      </div>

      <div className="flex-1 w-full min-h-0 relative">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="animate-spin text-[#8B4513]" size={24} />
          </div>
        ) : hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id={`color-${platform}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.2}/>
                  <stop offset="95%" stopColor={color} stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="date" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#eff2f699', fontSize: 10 }}
                tickFormatter={(val) => {
                  const d = new Date(val);
                  return `${d.toLocaleString('default', { month: 'short' })} ${d.getFullYear()}`;
                }}
                minTickGap={50}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area 
                type="monotone" 
                dataKey="rating" 
                stroke={color} 
                strokeWidth={2}
                fillOpacity={1} 
                fill={`url(#color-${platform})`} 
                activeDot={{ r: 4, fill: '#fff', stroke: color, strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-on-surface-variant text-sm">
            No contest history found.
          </div>
        )}
      </div>
    </div>
  );
}
