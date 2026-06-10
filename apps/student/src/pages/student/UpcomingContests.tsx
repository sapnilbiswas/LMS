import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../api/axios';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';

interface UpcomingContestsProps {
  upcomingContests: any[];
  renderContestGrid: (contests: any[]) => React.ReactNode;
  typeFilter: 'ALL' | 'CONTEST' | 'ASSIGNMENT';
  upcomingSubTab: 'lms' | 'external';
  setUpcomingSubTab: (tab: 'lms' | 'external') => void;
}

export function UpcomingContests({
  upcomingContests,
  renderContestGrid,
  typeFilter,
  upcomingSubTab,
  setUpcomingSubTab,
}: UpcomingContestsProps) {
  const [externalPlatform, setExternalPlatform] = useState<string>('ALL');
  const [externalSearch, setExternalSearch] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());


  const { data: externalContests, isLoading: isExternalLoading } = useQuery({
    queryKey: ['externalContests'],
    queryFn: async () => {
      const res = await api.get('/contests/external');
      return res.data;
    },
    enabled: upcomingSubTab === 'external'
  });

  const filteredContests = (externalContests || []).filter((c: any) => {
    const matchesPlatform = externalPlatform === 'ALL' || c.platform === externalPlatform.toLowerCase();
    const matchesSearch = c.title.toLowerCase().includes(externalSearch.toLowerCase());
    return matchesPlatform && matchesSearch;
  });

  const getGroupTitle = (timestamp: number) => {
    const today = new Date();
    const dateVal = new Date(timestamp);
    if (today.toDateString() === dateVal.toDateString()) {
      return 'Today';
    }
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    if (tomorrow.toDateString() === dateVal.toDateString()) {
      return 'Tomorrow';
    }
    const d = String(dateVal.getDate()).padStart(2, '0');
    const m = String(dateVal.getMonth() + 1).padStart(2, '0');
    const y = dateVal.getFullYear();
    return `${d}/${m}/${y}`;
  };

  const formatTimeRange = (startMs: number, endMs: number) => {
    const start = new Date(startMs);
    const end = new Date(endMs);
    const pad = (n: number) => String(n).padStart(2, '0');
    const d = pad(start.getDate());
    const m = pad(start.getMonth() + 1);
    const formatTime = (date: Date) => {
      let hours = date.getHours();
      const minutes = pad(date.getMinutes());
      const ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12;
      hours = hours ? hours : 12;
      return `${hours}:${minutes} ${ampm}`;
    };
    return `${d}/${m}/${start.getFullYear()} ${formatTime(start)} - ${formatTime(end)}`;
  };

  const getDaysInMonthGrid = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const firstDayOfWeek = firstDay.getDay();
    const lastDay = new Date(year, month + 1, 0);
    const totalDays = lastDay.getDate();
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    const days: { date: Date; isCurrentMonth: boolean; key: string }[] = [];
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false,
        key: `prev-${prevMonthLastDay - i}`
      });
    }
    for (let i = 1; i <= totalDays; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true,
        key: `curr-${i}`
      });
    }
    const remainingCells = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remainingCells; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false,
        key: `next-${i}`
      });
    }
    while (days.length < 42) {
      const nextDayNum = days.length - (firstDayOfWeek + totalDays) + 1;
      days.push({
        date: new Date(year, month + 1, nextDayNum),
        isCurrentMonth: false,
        key: `next-pad-${nextDayNum}`
      });
    }
    return days;
  };

  const getGoogleCalendarUrl = (contest: any) => {
    const formatTime = (ms: number) => {
      return new Date(ms).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    };
    const start = formatTime(contest.startTime);
    const end = formatTime(contest.endTime);
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(contest.title)}&dates=${start}/${end}&details=${encodeURIComponent(contest.url)}`;
  };

  const getContestsForDay = (dayDate: Date) => {
    return filteredContests.filter((contest: any) => {
      const cDate = new Date(contest.startTime);
      return cDate.getFullYear() === dayDate.getFullYear() &&
             cDate.getMonth() === dayDate.getMonth() &&
             cDate.getDate() === dayDate.getDate();
    });
  };

  const renderExternalContestsView = () => {
    if (isExternalLoading) {
      return (
        <div className="flex flex-col lg:flex-row gap-6 w-full animate-fadeIn min-h-[400px]">
          {/* Left Panel Skeleton */}
          <div className="w-full lg:w-[350px] flex flex-col gap-4 shrink-0">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-surface border border-outline-variant rounded-xl p-4 animate-pulse flex flex-col gap-3">
                <div className="h-4 w-1/3 bg-surface-variant rounded" />
                <div className="h-6 w-3/4 bg-surface-variant rounded" />
                <div className="h-4 w-1/2 bg-surface-variant rounded" />
              </div>
            ))}
          </div>
          {/* Right Panel Calendar Skeleton */}
          <div className="flex-1 bg-surface border border-outline-variant rounded-xl p-6 animate-pulse flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <div className="h-6 w-24 bg-surface-variant rounded" />
              <div className="h-8 w-20 bg-surface-variant rounded" />
            </div>
            <div className="grid grid-cols-7 gap-2 flex-1">
              {Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="h-16 bg-surface-variant/40 rounded-lg" />
              ))}
            </div>
          </div>
        </div>
      );
    }
    
    // Group filtered contests by date
    const grouped: Record<string, any[]> = {};
    filteredContests.forEach((contest: any) => {
      const groupTitle = getGroupTitle(contest.startTime);
      if (!grouped[groupTitle]) {
        grouped[groupTitle] = [];
      }
      grouped[groupTitle].push(contest);
    });

    const monthName = currentDate.toLocaleString('default', { month: 'long' });
    const year = currentDate.getFullYear();
    const calendarDays = getDaysInMonthGrid(currentDate);

    // Filter selector options
    const platforms = [
      { id: 'ALL', name: 'All Platforms' },
      { id: 'CODEFORCES', name: 'Codeforces' },
      { id: 'CODECHEF', name: 'CodeChef' },
      { id: 'LEETCODE', name: 'LeetCode' },
      { id: 'ATCODER', name: 'AtCoder' }
    ];

    // Helper to get platform info
    const getPlatformInfo = (platform: string) => {
      switch (platform.toLowerCase()) {
        case 'codeforces':
          return {
            name: 'Codeforces',
            color: 'text-blue-400 bg-blue-400/10 border-blue-500/20',
            dotColor: 'bg-blue-500',
            badgeClass: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
            icon: 'https://upload.wikimedia.org/wikipedia/commons/b/b1/Codeforces_logo.svg'
          };
        case 'codechef':
          return {
            name: 'CodeChef',
            color: 'text-[#E7A372] bg-[#E7A372]/10 border-[#E7A372]/20',
            dotColor: 'bg-[#E7A372]',
            badgeClass: 'bg-[#E7A372]/10 text-[#E7A372] border-[#E7A372]/20',
            icon: 'https://cdn.codechef.com/images/cc-logo.svg'
          };
        case 'leetcode':
          return {
            name: 'LeetCode',
            color: 'text-[#ffa116] bg-[#ffa116]/10 border-[#ffa116]/20',
            dotColor: 'bg-[#ffa116]',
            badgeClass: 'bg-[#ffa116]/10 text-[#ffa116] border-[#ffa116]/20',
            icon: 'https://upload.wikimedia.org/wikipedia/commons/1/19/LeetCode_logo_black.png'
          };
        case 'atcoder':
          return {
            name: 'AtCoder',
            color: 'text-gray-300 bg-gray-500/15 border-gray-500/20',
            dotColor: 'bg-gray-400',
            badgeClass: 'bg-gray-500/10 text-gray-300 border-gray-500/20',
            icon: 'https://img.atcoder.jp/assets/logo.png'
          };
        default:
          return {
            name: 'Other',
            color: 'text-on-surface-variant bg-surface-variant border-outline-variant',
            dotColor: 'bg-on-surface-variant',
            badgeClass: 'bg-surface-variant text-on-surface-variant',
            icon: ''
          };
      }
    };

    return (
      <div className="flex flex-col gap-6 w-full animate-fadeIn">
        {/* Search & Filters Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-surface p-4 border border-outline-variant rounded-xl">
          {/* Search Input */}
          <div className="flex-1 min-w-[240px] relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </span>
            <input
              type="text"
              placeholder="Search Contests"
              value={externalSearch}
              onChange={(e) => setExternalSearch(e.target.value)}
              className="w-full bg-surface-container border border-outline-variant rounded-lg pl-10 pr-4 py-2 text-sm text-on-surface placeholder-on-surface-variant focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {/* Platform Dropdown */}
          <div className="relative shrink-0">
            <select
              value={externalPlatform}
              onChange={(e) => setExternalPlatform(e.target.value)}
              className="bg-surface-container border border-outline-variant text-sm font-semibold text-on-surface rounded-lg px-4 py-2 pr-8 focus:outline-none focus:border-primary cursor-pointer appearance-none"
            >
              {platforms.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <span className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-on-surface-variant">
              <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </span>
          </div>
        </div>

        {/* Dashboard Split View */}
        <div className="flex flex-col lg:flex-row gap-6 w-full">
          {/* Left panel: List view */}
          <div className="w-full lg:w-[380px] shrink-0 flex flex-col gap-4 overflow-y-auto max-h-[600px] pr-2 scrollbar-thin">
            {Object.keys(grouped).length === 0 ? (
              <div className="text-center text-on-surface-variant py-12 border border-dashed border-outline-variant rounded-xl bg-surface w-full">
                No contests found matching criteria.
              </div>
            ) : (
              Object.entries(grouped).map(([dateLabel, list]) => (
                <div key={dateLabel} className="flex flex-col gap-2">
                  <h4 className="text-xs font-bold text-on-surface-variant tracking-wider uppercase border-b border-outline-variant/30 pb-1 mt-2 font-mono">
                    {dateLabel}
                  </h4>
                  <div className="flex flex-col gap-2.5">
                    {list.map((contest, idx) => {
                      const info = getPlatformInfo(contest.platform);
                      return (
                        <div key={idx} className="bg-surface border border-outline-variant hover:border-primary/50 transition-all rounded-xl p-4 flex flex-col gap-2 hover:shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-on-surface-variant font-mono">
                              {formatTimeRange(contest.startTime, contest.endTime)}
                            </span>
                            <div className="flex gap-2 items-center">
                              <span className={`w-2 h-2 rounded-full ${info.dotColor}`} />
                              {info.icon && (
                                <img src={info.icon} alt={info.name} className="w-4 h-4 object-contain brightness-95" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                              )}
                            </div>
                          </div>
                          <h5 className="font-semibold text-sm text-on-surface leading-tight line-clamp-2">
                            {contest.title}
                          </h5>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t border-outline-variant/35">
                            <a
                              href={getGoogleCalendarUrl(contest)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-bold text-primary hover:text-primary/80 flex items-center gap-1 transition-colors"
                            >
                              <span className="text-base font-bold">+</span> Add to Calendar
                            </a>
                            {contest.url && (
                              <a
                                href={contest.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-on-surface-variant hover:text-on-surface transition-colors"
                                title="Go to Contest Site"
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Right panel: Calendar Grid */}
          <div className="flex-1 bg-surface border border-outline-variant rounded-xl p-6 flex flex-col min-h-[550px] shadow-sm">
            {/* Calendar Header */}
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-on-surface capitalize">
                {monthName} {year}
              </h3>
              <div className="flex gap-1">
                <button
                  onClick={() => {
                    const prev = new Date(currentDate);
                    prev.setMonth(prev.getMonth() - 1);
                    setCurrentDate(prev);
                  }}
                  className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-variant text-on-surface transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  onClick={() => {
                    const next = new Date(currentDate);
                    next.setMonth(next.getMonth() + 1);
                    setCurrentDate(next);
                  }}
                  className="p-1.5 rounded-lg border border-outline-variant hover:bg-surface-variant text-on-surface transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Weekdays */}
            <div className="grid grid-cols-7 gap-1 text-center font-bold text-xs text-on-surface-variant mb-2">
              <div>Sun</div>
              <div>Mon</div>
              <div>Tue</div>
              <div>Wed</div>
              <div>Thu</div>
              <div>Fri</div>
              <div>Sat</div>
            </div>

            {/* Day Cells Grid */}
            <div className="grid grid-cols-7 gap-1 flex-1 min-h-[420px] bg-outline-variant/20 rounded-lg overflow-hidden border border-outline-variant/30">
              {calendarDays.map((day, cellIdx) => {
                const dayContests = getContestsForDay(day.date);
                const isToday = new Date().toDateString() === day.date.toDateString();
                
                return (
                  <div
                    key={cellIdx}
                    className={`min-h-[70px] p-1.5 flex flex-col gap-1 select-none border border-outline-variant/10 ${
                      day.isCurrentMonth
                        ? 'bg-surface-container-low hover:bg-surface-container transition-colors'
                        : 'bg-surface-container-lowest/40 opacity-40'
                    } ${isToday ? 'border-primary ring-1 ring-primary/20' : ''}`}
                  >
                    <div className="flex justify-between items-center">
                      <span className={`text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full ${
                        isToday ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                      }`}>
                        {day.date.getDate()}
                      </span>
                    </div>

                    {/* Mini Contest Tags */}
                    <div className="flex flex-col gap-1 overflow-y-auto max-h-[80px] scrollbar-none">
                      {dayContests.slice(0, 3).map((contest: any, cIdx: number) => {
                        const info = getPlatformInfo(contest.platform);
                        let shortTitle = contest.title;
                        if (shortTitle.length > 20) {
                          shortTitle = shortTitle.slice(0, 18) + '...';
                        }
                        
                        return (
                          <a
                            key={cIdx}
                            href={contest.url}
                            target="_blank"
                            rel="noreferrer"
                            title={contest.title}
                            className={`text-[9px] font-semibold py-0.5 px-1 rounded flex items-center gap-1 truncate border ${info.badgeClass} hover:opacity-85 transition-opacity`}
                          >
                            {info.icon && (
                              <img src={info.icon} alt="" className="w-2.5 h-2.5 object-contain" />
                            )}
                            <span className="truncate">{shortTitle}</span>
                          </a>
                        );
                      })}
                      {dayContests.length > 3 && (
                        <div className="text-[8px] font-bold text-center text-on-surface-variant">
                          +{dayContests.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fadeIn">
      {/* Sub Tab Selection */}
      <div className="flex gap-2 border-b border-outline-variant/30 pb-3">
        <button
          onClick={() => setUpcomingSubTab('lms')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            upcomingSubTab === 'lms'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface hover:bg-surface-container border border-outline-variant text-on-surface-variant'
          }`}
        >
          LMS Contests
        </button>
        <button
          onClick={() => setUpcomingSubTab('external')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
            upcomingSubTab === 'external'
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface hover:bg-surface-container border border-outline-variant text-on-surface-variant'
          }`}
        >
          <Calendar size={14} />
          External Platforms
        </button>
      </div>

      {upcomingSubTab === 'lms' ? (
        upcomingContests.length > 0 ? (
          renderContestGrid(upcomingContests)
        ) : (
          <div className="bg-surface border border-dashed border-outline-variant rounded-xl p-10 text-center flex flex-col items-center justify-center gap-3 my-8">
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
              <Calendar size={24} />
            </div>
            <h3 className="font-headline-sm font-bold text-on-surface">Contests are being ready for you</h3>
            <p className="text-on-surface-variant font-body-sm max-w-md">We are preparing exciting challenges and assessments. Check back soon!</p>
          </div>
        )
      ) : (
        renderExternalContestsView()
      )}
    </div>
  );
}
