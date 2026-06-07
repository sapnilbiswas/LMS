import React, { useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/axios';

interface PlatformHeatmapProps {
  platform: 'leetcode' | 'codeforces' | 'codechef';
  label?: string;
  statLeft?: string;
  statRight?: React.ReactNode;
  colors: string[]; // 4 intensity colors from low to high
}

export function PlatformHeatmap({ platform, label, statLeft, statRight, colors }: PlatformHeatmapProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: heatmap } = useQuery({
    queryKey: ['platform-heatmap', platform],
    queryFn: async () => {
      const res = await api.get(`/platforms/${platform}/heatmap`);
      return res.data as Record<string, number>;
    },
    staleTime: 5 * 60 * 1000, // cache for 5 min
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [heatmap]);

  const getSubmissionsForDay = (daysAgo: number): number => {
    if (!heatmap) return 0;
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    const key = d.toISOString().split('T')[0];
    return heatmap[key] || 0;
  };

  const totalSubmissions = heatmap
    ? Object.values(heatmap).reduce((a, b) => a + b, 0)
    : 0;

  const activeDays = heatmap
    ? Object.values(heatmap).filter(v => v > 0).length
    : 0;

  return (
    <div className="bg-surface rounded-xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.3)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full mb-6 gap-2 text-sm">
        <span className="text-on-surface">
          <span className="font-bold">{totalSubmissions.toLocaleString()}</span> submissions in the past one year
        </span>
        <span className="text-on-surface-variant text-xs font-medium">
          Total active days: <span className="text-on-surface">{activeDays}</span>
          {statRight && <>&nbsp;&nbsp;|&nbsp;&nbsp;{statRight}</>}
        </span>
      </div>

      <div className="w-full overflow-x-auto pb-2 scrollbar-thin" ref={scrollRef}>
        <div className="min-w-max pr-2">
          {/* Month labels */}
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
            {/* Day labels */}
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
                  if (val >= 1 && val <= 2) color = `bg-[${colors[0]}]`;
                  else if (val >= 3 && val <= 5) color = `bg-[${colors[1]}]`;
                  else if (val >= 6 && val <= 9) color = `bg-[${colors[2]}]`;
                  else if (val >= 10) color = `bg-[${colors[3]}]`;

                  const dd = new Date();
                  dd.setDate(dd.getDate() - daysAgo);
                  return (
                    <div
                      key={dayIndex}
                      className={`w-[14px] h-[14px] rounded-[3px] hover:ring-1 hover:ring-on-surface transition-all cursor-pointer ${val === 0 ? 'bg-surface-container-high' : ''}`}
                      style={val > 0 ? { backgroundColor: val <= 2 ? colors[0] : val <= 5 ? colors[1] : val <= 9 ? colors[2] : colors[3] } : undefined}
                      title={`${val} submissions on ${dd.toDateString()}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-between w-full gap-2 items-center text-[10px] mt-4 text-on-surface-variant min-w-max pr-4">
        <span>Learn</span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          <div className="w-3 h-3 rounded-[2px] bg-surface-container-high" />
          <div className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: colors[0] }} />
          <div className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: colors[1] }} />
          <div className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: colors[2] }} />
          <div className="w-3 h-3 rounded-[2px]" style={{ backgroundColor: colors[3] }} />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
