import axios from 'axios';
import * as cheerio from 'cheerio';

async function fetchLeetCodeRatingHistory(username: string): Promise<any[]> {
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

async function fetchCodeforcesRatingHistory(handle: string): Promise<any[]> {
    try {
      const res = await axios.get(`https://codeforces.com/api/user.rating?handle=${handle}`);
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

async function fetchCodeChefRatingHistory(username: string): Promise<any[]> {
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

async function main() {
    console.log("LeetCode:");
    console.log((await fetchLeetCodeRatingHistory('harshtri11')).slice(-2));
    console.log("Codeforces:");
    console.log((await fetchCodeforcesRatingHistory('harshkoli1255')).slice(-2));
    console.log("CodeChef:");
    console.log((await fetchCodeChefRatingHistory('codebysayak')).slice(-2));
}

main().catch(console.error);
