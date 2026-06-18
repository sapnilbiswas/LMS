import axios from 'axios';
import * as cheerio from 'cheerio';
import { prisma } from '../config/prisma';

export class PlatformSyncService {
  
  // LEETCODE
  static async fetchLeetCodeStats(username: string) {
    try {
      const query = `
        query getUserProfile($username: String!) {
          matchedUser(username: $username) {
            username
            profile {
              ranking
              realName
            }
            submitStats {
              acSubmissionNum {
                difficulty
                count
              }
            }
            userCalendar {
              streak
              totalActiveDays
              submissionCalendar
            }
          }
          userContestRanking(username: $username) {
            attendedContestsCount
            rating
            globalRanking
            topPercentage
          }
        }
      `;

      const response = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          query,
          variables: { username }
        })
      });

      const resData = await response.json();
      const data = resData.data;
      
      if (!data || !data.matchedUser) {
        throw new Error('User not found on LeetCode');
      }

      const stats = data.matchedUser.submitStats.acSubmissionNum;
      const getCount = (diff: string) => stats.find((s: any) => s.difficulty === diff)?.count || 0;

      let currentStreak = 0;
      if (data.matchedUser.userCalendar?.submissionCalendar) {
        try {
          const calendar = JSON.parse(data.matchedUser.userCalendar.submissionCalendar);
          const timestamps = Object.keys(calendar).map(Number).sort((a, b) => b - a);
          if (timestamps.length > 0) {
            const nowSeconds = Math.floor(Date.now() / 1000);
            const latest = timestamps[0];
            if (nowSeconds - latest <= 172800) {
              currentStreak = 1;
              let expected = latest - 86400;
              for (let i = 1; i < timestamps.length; i++) {
                if (timestamps[i] === expected) {
                  currentStreak++;
                  expected -= 86400;
                } else {
                  break;
                }
              }
            }
          }
        } catch (e) {
          currentStreak = data.matchedUser.userCalendar?.streak || 0;
        }
      } else {
        currentStreak = data.matchedUser.userCalendar?.streak || 0;
      }

      return {
        username: username,
        rating: Math.round(data.userContestRanking?.rating || 0),
        globalRank: data.userContestRanking?.globalRanking || 0,
        solvedEasy: getCount('Easy'),
        solvedMedium: getCount('Medium'),
        solvedHard: getCount('Hard'),
        totalSolved: getCount('All'),
        streak: currentStreak,
        realName: data.matchedUser.profile?.realName || '',
      };
    } catch (error: any) {
      console.error('LeetCode fetch error:', error.message);
      throw new Error('Failed to fetch LeetCode data. Check username.');
    }
  }

  static async syncLeetCodeProfile(userId: string, username: string) {
    const stats = await this.fetchLeetCodeStats(username);
    
    const existing = await prisma.leetCodeProfile.findUnique({ where: { username: stats.username } });
    if (existing && existing.userId !== userId) {
      if (existing.isVerified) {
        throw new Error(`The LeetCode profile '${stats.username}' is already verified by another account.`);
      } else {
        await prisma.leetCodeProfile.delete({ where: { id: existing.id } });
      }
    }

    return prisma.leetCodeProfile.upsert({
      where: { userId },
      update: {
        username: stats.username,
        rating: stats.rating,
        globalRank: stats.globalRank,
        solvedEasy: stats.solvedEasy,
        solvedMedium: stats.solvedMedium,
        solvedHard: stats.solvedHard,
        totalSolved: stats.totalSolved,
        streak: stats.streak,
        lastSync: new Date()
      },
      create: {
        userId,
        username: stats.username,
        rating: stats.rating,
        globalRank: stats.globalRank,
        solvedEasy: stats.solvedEasy,
        solvedMedium: stats.solvedMedium,
        solvedHard: stats.solvedHard,
        totalSolved: stats.totalSolved,
        streak: stats.streak,
      }
    });
  }

  // CODEFORCES
  static async cfApiGet(url: string, retries = 3): Promise<any> {
    for (let i = 0; i < retries; i++) {
      try {
        const res = await axios.get(url, { timeout: 10000 });
        if (res.data.status === 'FAILED' && res.data.comment?.includes('limit')) {
          const err = new Error('Rate limit');
          (err as any).isRateLimit = true;
          throw err;
        }
        return res;
      } catch (err: any) {
        const status = err.response?.status;
        if (status === 429 || (status >= 500 && status < 600) || err.isRateLimit || err.code === 'ECONNABORTED') {
          if (i === retries - 1) throw err;
          await new Promise(r => setTimeout(r, 2000 * (i + 1))); // Exponential backoff
        } else {
          throw err;
        }
      }
    }
  }

  static async fetchCodeforcesStats(handle: string) {
    try {
      const infoRes = await this.cfApiGet(`https://codeforces.com/api/user.info?handles=${handle}`);
      
      // Delay to respect 1 req/sec Codeforces limit
      await new Promise(r => setTimeout(r, 1000));
      const ratingRes = await this.cfApiGet(`https://codeforces.com/api/user.rating?handle=${handle}`).catch(() => ({ data: { result: [] } }));

      if (infoRes.data.status !== 'OK' || !infoRes.data.result || infoRes.data.result.length === 0) {
        throw new Error('User not found on Codeforces');
      }

      const info = infoRes.data.result[0];
      const ratingHistory = ratingRes.data.result || [];
      const contestCount = ratingHistory.length;

      // To get total solved, we need user.status. That can be heavy, but we'll try:
      await new Promise(r => setTimeout(r, 1000));
      const statusRes = await this.cfApiGet(`https://codeforces.com/api/user.status?handle=${handle}`).catch(() => ({ data: { result: [] } }));
      let totalSolved = 0;
      let cfStreak = 0;
      if (statusRes.data.status === 'OK') {
        const solvedMap = new Set();
        const activeDays = new Set<string>();
        statusRes.data.result.forEach((sub: any) => {
          if (sub.verdict === 'OK') {
            solvedMap.add(`${sub.problem.contestId}-${sub.problem.index}`);
            const d = new Date(sub.creationTimeSeconds * 1000);
            activeDays.add(d.toISOString().split('T')[0]);
          }
        });
        totalSolved = solvedMap.size;

        const sortedDays = Array.from(activeDays).sort((a, b) => b.localeCompare(a));
        if (sortedDays.length > 0) {
          const today = new Date();
          const yesterday = new Date(today.getTime() - 86400000);
          const todayStr = today.toISOString().split('T')[0];
          const yesterdayStr = yesterday.toISOString().split('T')[0];
          
          if (sortedDays[0] === todayStr || sortedDays[0] === yesterdayStr) {
            cfStreak = 1;
            const startStr = sortedDays[0];
            let current = new Date(startStr);
            for (let i = 1; i < sortedDays.length; i++) {
              current.setDate(current.getDate() - 1);
              if (sortedDays[i] === current.toISOString().split('T')[0]) {
                cfStreak++;
              } else {
                break;
              }
            }
          }
        }
      }

      return {
        username: info.handle,
        rating: info.rating || 0,
        maxRating: info.maxRating || 0,
        rank: info.rank || 'Unrated',
        maxRank: info.maxRank || 'Unrated',
        contestCount,
        totalSolved,
        streak: cfStreak,
        firstName: info.firstName || '',
        lastName: info.lastName || ''
      };

    } catch (error: any) {
      console.error('Codeforces fetch error:', error.message);
      throw new Error('Failed to fetch Codeforces data. Check handle.');
    }
  }

  static async syncCodeforcesProfile(userId: string, username: string) {
    const stats = await this.fetchCodeforcesStats(username);

    const existing = await prisma.codeforcesProfile.findUnique({ where: { username: stats.username } });
    if (existing && existing.userId !== userId) {
      if (existing.isVerified) {
        throw new Error(`The Codeforces profile '${stats.username}' is already verified by another account.`);
      } else {
        await prisma.codeforcesProfile.delete({ where: { id: existing.id } });
      }
    }

    return prisma.codeforcesProfile.upsert({
      where: { userId },
      update: {
        username: stats.username,
        rating: stats.rating,
        maxRating: stats.maxRating,
        rank: stats.rank,
        maxRank: stats.maxRank,
        totalSolved: stats.totalSolved,
        contestCount: stats.contestCount,
        streak: stats.streak,
        lastSync: new Date()
      },
      create: {
        userId,
        username: stats.username,
        rating: stats.rating,
        maxRating: stats.maxRating,
        rank: stats.rank,
        maxRank: stats.maxRank,
        totalSolved: stats.totalSolved,
        contestCount: stats.contestCount,
        streak: stats.streak,
      }
    });
  }

  // CODECHEF
  static async fetchCodeChefStats(username: string) {
    try {
      const res = await axios.get(`https://www.codechef.com/users/${username}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const $ = cheerio.load(res.data);
      
      const ratingStr = $('.rating-number').text().trim();
      const rating = ratingStr ? parseInt(ratingStr, 10) : 0;
      
      const highestRatingStr = $('.rating-header').text();
      const highestMatch = highestRatingStr.match(/Highest Rating (\d+)/);
      const highestRating = highestMatch ? parseInt(highestMatch[1], 10) : rating;
      
      let stars = $('.rating-star').text().trim() || '1★';
      stars = stars.replace('★', '*');
      
      const ranks = $('.inline-list li a strong');
      let globalRank = 0;
      let countryRank = 0;
      if (ranks.length >= 2) {
        globalRank = parseInt($(ranks[0]).text().trim(), 10) || 0;
        countryRank = parseInt($(ranks[1]).text().trim(), 10) || 0;
      }
      
      let totalSolved = 0;
      $('h5').each((i, el) => {
        const text = $(el).text();
        if (text.includes('Fully Solved')) {
          const match = text.match(/\((\d+)\)/);
          if (match) totalSolved = parseInt(match[1], 10);
        }
      });
      if (totalSolved === 0) {
        const totalText = $('h3').text();
        const tMatch = totalText.match(/Total Problems Solved:\s*(\d+)/i);
        if (tMatch) totalSolved = parseInt(tMatch[1], 10);
      }

      return {
        username,
        rating,
        highestRating,
        stars,
        globalRank,
        countryRank,
        totalSolved,
        name: $('.m-details header h1').text().trim() || $('.m-details header h2').text().trim() || $('.user-details-container header h2').text().trim() || ''
      };
    } catch (error: any) {
      console.error('CodeChef fetch error:', error.message);
      throw new Error('Failed to fetch CodeChef data.');
    }
  }

  static async syncCodeChefProfile(userId: string, username: string) {
    const stats = await this.fetchCodeChefStats(username);

    const existing = await prisma.codeChefProfile.findUnique({ where: { username: stats.username } });
    if (existing && existing.userId !== userId) {
      if (existing.isVerified) {
        throw new Error(`The CodeChef profile '${stats.username}' is already verified by another account.`);
      } else {
        await prisma.codeChefProfile.delete({ where: { id: existing.id } });
      }
    }

    return prisma.codeChefProfile.upsert({
      where: { userId },
      update: {
        username: stats.username,
        rating: stats.rating,
        highestRating: stats.highestRating,
        stars: stats.stars,
        globalRank: stats.globalRank,
        countryRank: stats.countryRank,
        totalSolved: stats.totalSolved,
        lastSync: new Date()
      },
      create: {
        userId,
        username: stats.username,
        rating: stats.rating,
        highestRating: stats.highestRating,
        stars: stats.stars,
        globalRank: stats.globalRank,
        countryRank: stats.countryRank,
        totalSolved: stats.totalSolved,
      }
    });
  }

  // ── HEATMAP DATA ──

  static async fetchLeetCodeHeatmap(username: string): Promise<Record<string, number>> {
    try {
      const query = `
        query userProfileCalendar($username: String!) {
          matchedUser(username: $username) {
            userCalendar {
              submissionCalendar
            }
          }
        }
      `;

      const response = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { username } })
      });

      const resData = await response.json();
      const calendarStr = resData?.data?.matchedUser?.userCalendar?.submissionCalendar;
      if (!calendarStr) return {};

      // calendarStr is a JSON string like {"1234567890": 3, ...}
      const calendar: Record<string, number> = JSON.parse(calendarStr);

      // Convert unix timestamps to YYYY-MM-DD keys
      const result: Record<string, number> = {};
      for (const [ts, count] of Object.entries(calendar)) {
        const date = new Date(parseInt(ts) * 1000);
        const key = date.toISOString().split('T')[0];
        result[key] = (result[key] || 0) + count;
      }
      return result;
    } catch (error: any) {
      console.error('LeetCode heatmap error:', error.message);
      return {};
    }
  }

  static async fetchCodeforcesHeatmap(handle: string): Promise<Record<string, number>> {
    try {
      const res = await this.cfApiGet(`https://codeforces.com/api/user.status?handle=${handle}`);
      if (res.data.status !== 'OK') return {};

      const result: Record<string, number> = {};
      for (const sub of res.data.result) {
        const date = new Date(sub.creationTimeSeconds * 1000);
        const key = date.toISOString().split('T')[0];
        result[key] = (result[key] || 0) + 1;
      }
      return result;
    } catch (error: any) {
      console.error('Codeforces heatmap error:', error.message);
      return {};
    }
  }

  static async fetchCodeChefHeatmap(username: string): Promise<Record<string, number>> {
    try {
      const res = await axios.get(`https://www.codechef.com/users/${username}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const $ = cheerio.load(res.data);

      // CodeChef embeds submission calendar data in a script tag
      const result: Record<string, number> = {};
      $('script').each((_, el) => {
        const text = $(el).html() || '';
        // Look for the submission activity calendar data
        const match = text.match(/var\s+userDailySubmissionsStats\s*=\s*(\[.*?\]);/s);
        if (match) {
          try {
            const activities = JSON.parse(match[1]);
            for (const act of activities) {
              if (act.date && act.value) {
                // Ensure date format is YYYY-MM-DD
                const parts = act.date.split('-');
                if (parts.length === 3) {
                   const y = parts[0];
                   const m = parts[1].padStart(2, '0');
                   const d = parts[2].padStart(2, '0');
                   result[`${y}-${m}-${d}`] = act.value;
                }
              }
            }
          } catch {}
        }
      });

      return result;
    } catch (error: any) {
      console.error('CodeChef heatmap error:', error.message);
      return {};
    }
  }

  // ── RATING HISTORY ──

  static async fetchLeetCodeRatingHistory(username: string): Promise<any[]> {
    try {
      const query = `
        query userContestRankingHistory($username: String!) {
          userContestRankingHistory(username: $username) {
            attended
            rating
            contest {
              title
              startTime
            }
          }
        }
      `;
      const response = await fetch("https://leetcode.com/graphql", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, variables: { username } })
      });
      const resData = await response.json();
      const history = resData?.data?.userContestRankingHistory || [];
      
      return history
        .filter((h: any) => h.attended)
        .map((h: any) => ({
          platform: 'leetcode',
          contestName: h.contest.title,
          rating: Math.round(h.rating),
          timestamp: h.contest.startTime,
          date: new Date(h.contest.startTime * 1000).toISOString().split('T')[0]
        }));
    } catch (error: any) {
      console.error('LeetCode rating history error:', error.message);
      return [];
    }
  }

  static async fetchCodeforcesRatingHistory(handle: string): Promise<any[]> {
    try {
      const res = await this.cfApiGet(`https://codeforces.com/api/user.rating?handle=${handle}`);
      if (res.data.status !== 'OK') return [];
      
      return res.data.result.map((h: any) => ({
        platform: 'codeforces',
        contestName: h.contestName,
        rating: h.newRating,
        timestamp: h.ratingUpdateTimeSeconds,
        date: new Date(h.ratingUpdateTimeSeconds * 1000).toISOString().split('T')[0]
      }));
    } catch (error: any) {
      console.error('Codeforces rating history error:', error.message);
      return [];
    }
  }

  static async fetchCodeChefRatingHistory(username: string): Promise<any[]> {
    try {
      const res = await axios.get(`https://www.codechef.com/users/${username}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const $ = cheerio.load(res.data);
      let result: any[] = [];
      $('script').each((_, el) => {
        const text = $(el).html() || '';
        const match = text.match(/var\s+all_rating\s*=\s*(\[.*?\]);/s);
        if (match) {
          try {
            const ratings = JSON.parse(match[1]);
            result = ratings.map((r: any) => {
               const dateStr = r.end_date || `${r.getyear}-${r.getmonth}-${r.getday}`;
               const ts = Math.floor(new Date(dateStr).getTime() / 1000);
               return {
                 platform: 'codechef',
                 contestName: r.name,
                 rating: parseInt(r.rating, 10),
                 timestamp: ts || 0,
                 date: dateStr.split(' ')[0]
               };
            });
          } catch {}
        }
      });
      return result;
    } catch (error: any) {
      console.error('CodeChef rating history error:', error.message);
      return [];
    }
  }

  // ── BACKGROUND STATS SYNC ──
  static async syncDailyStatsBackground(userId: string) {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { leetCodeProfile: true, codeforcesProfile: true, codeChefProfile: true }
      });
      if (!user) return;

      if (user.leetCodeProfile?.username) {
        const lcMap = await this.fetchLeetCodeHeatmap(user.leetCodeProfile.username).catch(() => ({}));
        for (const [dateStr, submissions] of Object.entries(lcMap)) {
          if (!submissions) continue;
          const d = new Date(dateStr);
          if (isNaN(d.getTime())) continue;
          await prisma.platformDailyStats.upsert({
            where: { userId_platform_date: { userId, platform: 'leetcode', date: d } },
            create: { userId, platform: 'leetcode', date: d, submissions },
            update: { submissions }
          });
        }
      }

      if (user.codeforcesProfile?.username) {
        const cfMap = await this.fetchCodeforcesHeatmap(user.codeforcesProfile.username).catch(() => ({}));
        for (const [dateStr, submissions] of Object.entries(cfMap)) {
          if (!submissions) continue;
          const d = new Date(dateStr);
          if (isNaN(d.getTime())) continue;
          await prisma.platformDailyStats.upsert({
            where: { userId_platform_date: { userId, platform: 'codeforces', date: d } },
            create: { userId, platform: 'codeforces', date: d, submissions },
            update: { submissions }
          });
        }
      }

      if (user.codeChefProfile?.username) {
        const ccMap = await this.fetchCodeChefHeatmap(user.codeChefProfile.username).catch(() => ({}));
        for (const [dateStr, submissions] of Object.entries(ccMap)) {
          if (!submissions) continue;
          const d = new Date(dateStr);
          if (isNaN(d.getTime())) continue;
          await prisma.platformDailyStats.upsert({
            where: { userId_platform_date: { userId, platform: 'codechef', date: d } },
            create: { userId, platform: 'codechef', date: d, submissions },
            update: { submissions }
          });
        }
      }
    } catch (error: any) {
      console.error('Background daily stats sync error:', error.message);
    }
  }
}
