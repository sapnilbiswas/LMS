import { Request, Response } from 'express';
import * as fs from 'fs';
import { PlatformSyncService } from '../services/platformSync';
import { prisma } from '../config/prisma';
import { invalidateLeaderboardCache } from '../utils/cache';

export class PlatformController {

  static async connectLeetCode(req: Request, res: Response) {
    try {
      const { username } = req.body;
      if (!username) return res.status(400).json({ error: 'Username required' });
      
      const profile = await PlatformSyncService.syncLeetCodeProfile(req.user!.id, username);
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
      
      const profile = await PlatformSyncService.syncCodeforcesProfile(req.user!.id, username);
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
      
      const profile = await PlatformSyncService.syncCodeChefProfile(req.user!.id, username);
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
}
