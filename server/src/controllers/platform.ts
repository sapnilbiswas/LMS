import { Request, Response } from 'express';
import * as fs from 'fs';
import { PlatformSyncService } from '../services/platformSync';
import { prisma } from '../config/prisma';
import { invalidateLeaderboardCache } from '../utils/cache';

export class PlatformController {

  static extractUsername(input: string, platform: string): string {
    let parsedUsername = input.trim();
    try {
      const url = new URL(parsedUsername);
      if (platform === 'leetcode' && url.hostname.includes('leetcode.com')) {
        const match = url.pathname.match(/\/u\/([^\/]+)/);
        if (match) parsedUsername = match[1];
      } else if (platform === 'codeforces' && url.hostname.includes('codeforces.com')) {
        const match = url.pathname.match(/\/profile\/([^\/]+)/);
        if (match) parsedUsername = match[1];
      } else if (platform === 'codechef' && url.hostname.includes('codechef.com')) {
        const match = url.pathname.match(/\/users\/([^\/]+)/);
        if (match) parsedUsername = match[1];
      }
    } catch (e) {
      // Not a URL, use as is
    }
    if (parsedUsername.includes('leetcode.com/u/')) {
        const match = parsedUsername.match(/leetcode\.com\/u\/([^\/]+)/);
        if (match) parsedUsername = match[1];
    } else if (parsedUsername.includes('codeforces.com/profile/')) {
        const match = parsedUsername.match(/codeforces\.com\/profile\/([^\/]+)/);
        if (match) parsedUsername = match[1];
    } else if (parsedUsername.includes('codechef.com/users/')) {
        const match = parsedUsername.match(/codechef\.com\/users\/([^\/]+)/);
        if (match) parsedUsername = match[1];
    }
    return parsedUsername;
  }

  static async connectLeetCode(req: Request, res: Response) {
    try {
      const { username } = req.body;
      if (!username) return res.status(400).json({ error: 'Username required' });
      
      const parsedUsername = PlatformController.extractUsername(username, 'leetcode');
      const profile = await PlatformSyncService.syncLeetCodeProfile(req.user!.id, parsedUsername);
      PlatformSyncService.syncDailyStatsBackground(req.user!.id); // Fire and forget
      await invalidateLeaderboardCache(req.user!.collegeId || null);
      res.json({ message: 'LeetCode connected successfully', profile });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  static async disconnectLeetCode(req: Request, res: Response) {
    try {
      await prisma.leetCodeProfile.delete({ where: { userId: req.user!.id } });
      await invalidateLeaderboardCache(req.user!.collegeId || null);
      res.json({ message: 'Disconnected successfully' });
    } catch (error) {
      res.status(400).json({ error: 'Failed to disconnect' });
    }
  }

  static async connectCodeforces(req: Request, res: Response) {
    try {
      const { username } = req.body;
      if (!username) return res.status(400).json({ error: 'Handle required' });
      
      const parsedUsername = PlatformController.extractUsername(username, 'codeforces');
      const profile = await PlatformSyncService.syncCodeforcesProfile(req.user!.id, parsedUsername);
      PlatformSyncService.syncDailyStatsBackground(req.user!.id); // Fire and forget
      await invalidateLeaderboardCache(req.user!.collegeId || null);
      res.json({ message: 'Codeforces connected successfully', profile });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  static async disconnectCodeforces(req: Request, res: Response) {
    try {
      await prisma.codeforcesProfile.delete({ where: { userId: req.user!.id } });
      await invalidateLeaderboardCache(req.user!.collegeId || null);
      res.json({ message: 'Disconnected successfully' });
    } catch (error) {
      res.status(400).json({ error: 'Failed to disconnect' });
    }
  }

  static async connectCodeChef(req: Request, res: Response) {
    try {
      const { username } = req.body;
      if (!username) return res.status(400).json({ error: 'Username required' });
      
      const parsedUsername = PlatformController.extractUsername(username, 'codechef');
      const profile = await PlatformSyncService.syncCodeChefProfile(req.user!.id, parsedUsername);
      PlatformSyncService.syncDailyStatsBackground(req.user!.id); // Fire and forget
      await invalidateLeaderboardCache(req.user!.collegeId || null);
      res.json({ message: 'CodeChef connected successfully', profile });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }

  static async disconnectCodeChef(req: Request, res: Response) {
    try {
      await prisma.codeChefProfile.delete({ where: { userId: req.user!.id } });
      await invalidateLeaderboardCache(req.user!.collegeId || null);
      res.json({ message: 'Disconnected successfully' });
    } catch (error) {
      res.status(400).json({ error: 'Failed to disconnect' });
    }
  }

  static async getConnectedProfiles(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          leetCodeProfile: true,
          codeforcesProfile: true,
          codeChefProfile: true,
        }
      });
      const responseData = {
        leetcode: user?.leetCodeProfile,
        codeforces: user?.codeforcesProfile,
        codechef: user?.codeChefProfile,
      };
      console.log(`[GET PROFILES] User ID: ${userId}, Data:`, JSON.stringify(responseData));
      fs.appendFileSync('/tmp/mirai_profiles.log', `[GET PROFILES] Time: ${new Date().toISOString()}, User ID: ${userId}, Data: ${JSON.stringify(responseData)}\n`);
      res.json(responseData);
    } catch (error) {
      console.error('[GET PROFILES ERROR]', error);
      res.status(500).json({ error: 'Failed to fetch profiles' });
    }
  }

  static async getHeatmap(req: Request, res: Response) {
    try {
      const userId = req.user!.id;
      const { platform } = req.params;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          leetCodeProfile: true,
          codeforcesProfile: true,
          codeChefProfile: true,
        }
      });

      let heatmap: Record<string, number> = {};

      if (platform === 'leetcode' && user?.leetCodeProfile) {
        heatmap = await PlatformSyncService.fetchLeetCodeHeatmap(user.leetCodeProfile.username);
      } else if (platform === 'codeforces' && user?.codeforcesProfile) {
        heatmap = await PlatformSyncService.fetchCodeforcesHeatmap(user.codeforcesProfile.username);
      } else if (platform === 'codechef' && user?.codeChefProfile) {
        heatmap = await PlatformSyncService.fetchCodeChefHeatmap(user.codeChefProfile.username);
      } else {
        return res.status(404).json({ error: 'Platform not connected' });
      }

      res.json(heatmap);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch heatmap' });
    }
  }

  static async getRatingHistory(req: Request, res: Response) {
    try {
      const { platform } = req.params;
      const userId = req.user!.id;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          leetCodeProfile: true,
          codeforcesProfile: true,
          codeChefProfile: true,
        }
      });

      let history: any[] = [];

      if (platform === 'leetcode' && user?.leetCodeProfile?.username) {
        history = await PlatformSyncService.fetchLeetCodeRatingHistory(user.leetCodeProfile.username);
      } else if (platform === 'codeforces' && user?.codeforcesProfile?.username) {
        history = await PlatformSyncService.fetchCodeforcesRatingHistory(user.codeforcesProfile.username);
      } else if (platform === 'codechef' && user?.codeChefProfile?.username) {
        history = await PlatformSyncService.fetchCodeChefRatingHistory(user.codeChefProfile.username);
      }

      res.json(history);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch rating history' });
    }
  }

  static async verifyPlatform(req: Request, res: Response) {
    try {
      const { platform } = req.params;
      const userId = req.user!.id;
      const expectedCode = `MIRAI-${userId.slice(-6).toUpperCase()}`;

      if (platform === 'leetcode') {
        const profile = await prisma.leetCodeProfile.findUnique({ where: { userId } });
        if (!profile) return res.status(404).json({ error: 'Profile not connected' });
        
        const stats = await PlatformSyncService.fetchLeetCodeStats(profile.username) as any;
        if (stats.realName && stats.realName.trim() === expectedCode) {
          await prisma.leetCodeProfile.update({ where: { userId }, data: { isVerified: true } });
          return res.json({ message: 'Verified successfully' });
        }
      } else if (platform === 'codeforces') {
        const profile = await prisma.codeforcesProfile.findUnique({ where: { userId } });
        if (!profile) return res.status(404).json({ error: 'Profile not connected' });
        
        const stats = await PlatformSyncService.fetchCodeforcesStats(profile.username) as any;
        if ((stats.firstName && stats.firstName.trim() === expectedCode) || (stats.lastName && stats.lastName.trim() === expectedCode)) {
          await prisma.codeforcesProfile.update({ where: { userId }, data: { isVerified: true } });
          return res.json({ message: 'Verified successfully' });
        }
      } else if (platform === 'codechef') {
        const profile = await prisma.codeChefProfile.findUnique({ where: { userId } });
        if (!profile) return res.status(404).json({ error: 'Profile not connected' });
        
        const stats = await PlatformSyncService.fetchCodeChefStats(profile.username) as any;
        if (stats.name && stats.name.trim() === expectedCode) {
          await prisma.codeChefProfile.update({ where: { userId }, data: { isVerified: true } });
          return res.json({ message: 'Verified successfully' });
        }
      }
      return res.status(400).json({ error: 'Verification code not found in profile' });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  }
}
