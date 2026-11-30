import { Request, Response } from 'express';
import { ExternalPlatform, PrismaClient } from '@prisma/client';
import { syncExternalProfile } from '../services/externalProfiles/sync.service';

const prisma = new PrismaClient();

// Extending express Request interface locally to handle user
interface AuthRequest extends Request {
  user?: {
    id: string;
    [key: string]: any;
  };
}

export async function connectProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { platform, username } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    if (!platform || !Object.values(ExternalPlatform).includes(platform) || !username) {
      res.status(400).json({ success: false, error: 'Invalid platform or username' });
      return;
    }

    // Sync profile directly which also creates it and validates the username
    const profile = await syncExternalProfile(userId, platform as ExternalPlatform, username);

    res.json({ success: true, profile });
  } catch (error: any) {
    res.status(400).json({ success: false, error: error.message });
  }
}

export async function syncProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const profiles = await prisma.externalProfile.findMany({ where: { userId } });
    if (!profiles.length) {
      res.status(404).json({ success: false, error: 'No connected profiles found' });
      return;
    }

    // Sync all connected platforms
    const synced = await Promise.all(
      profiles.map(p => syncExternalProfile(userId, p.platform, p.username).catch(e => null))
    );

    res.json({ success: true, profiles: synced.filter(Boolean) });
  } catch (error: any) {
    res.status(500).json({ success: false, error: 'Failed to sync profiles' });
  }
}

export async function getConnectedProfiles(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }

    const profiles = await prisma.externalProfile.findMany({ where: { userId } });
    res.json({ success: true, profiles });
  } catch (error: any) {
    res.status(500).json({ success: false, error: 'Failed to get profiles' });
  }
}

export async function disconnectProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { platform } = req.params;
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ success: false, error: 'Unauthorized' });
      return;
    }
    
    if (!platform || !Object.values(ExternalPlatform).includes(platform as ExternalPlatform)) {
      res.status(400).json({ success: false, error: 'Invalid platform' });
      return;
    }

    await prisma.externalProfile.delete({
      where: { userId_platform: { userId, platform: platform as ExternalPlatform } }
    });

    if (platform === 'LEETCODE') {
      await prisma.user.update({ where: { id: userId }, data: { leetcodeUsername: null } });
    } else if (platform === 'CODEFORCES') {
      await prisma.user.update({ where: { id: userId }, data: { codeforcesHandle: null } });
    }

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ success: false, error: 'Failed to disconnect profile' });
  }
}
