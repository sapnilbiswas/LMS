import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthService } from '../services/auth';
import { toUserDto } from '../views';
import { cloudinary } from '../config/cloudinary';
import { invalidateLeaderboardCache } from '../utils/cache';

export class AuthController {
  static async signup(req: Request, res: Response) {
    try {
      const schema = z.object({
        email: z.string().email(),
        name: z.string().min(1),
        password: z.string().min(6),
        collegeCode: z.string().optional().or(z.literal('')),
      });
      const data = schema.parse(req.body);
      const result = await AuthService.signup(data) as any;
      if (result.pending) {
        return res.status(201).json({ user: toUserDto(result.user), pending: true });
      }

      const { user, tokens } = result;
      const { college, ...rest } = user as any;
      
      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
      });
      
      res.status(201).json({ user: toUserDto(rest), accessToken: tokens.accessToken, college });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async login(req: Request, res: Response) {
    try {
      const schema = z.object({
        email: z.string().email(),
        password: z.string().min(1),
      });
      const data = schema.parse(req.body);
      const { user, tokens } = await AuthService.login(data);
      const { college, ...rest } = user as any;

      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.json({ user: toUserDto(rest), accessToken: tokens.accessToken, college });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: err.message } });
    }
  }

  static async googleLogin(req: Request, res: Response) {
    try {
      const schema = z.object({
        idToken: z.string().min(1),
      });
      const { idToken } = schema.parse(req.body);
      const { user, tokens, isNewUser } = await AuthService.googleLogin(idToken);
      const { college, ...rest } = user as any;

      res.cookie('refreshToken', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      res.json({ user: toUserDto(rest), accessToken: tokens.accessToken, isNewUser, college });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: err.message } });
    }
  }

  static async refresh(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies?.refreshToken;
      if (!refreshToken) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing refresh token' } });
      }

      // Parse userId from refreshToken format "userId.randomHex"
      const parts = refreshToken.split('.');
      if (parts.length !== 2) {
        return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Invalid refresh token format' } });
      }
      
      const userId = parts[0];

      AuthService.refresh(userId, refreshToken).then(({ user, tokens }) => {
        const { college, ...rest } = user as any;
        res.cookie('refreshToken', tokens.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          maxAge: 7 * 24 * 60 * 60 * 1000
        });
        res.json({ user: toUserDto(rest), accessToken: tokens.accessToken, college });
      }).catch(err => {
        res.status(401).json({ error: { code: 'UNAUTHORIZED', message: err.message } });
      });
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async logout(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies?.refreshToken;
      if (req.user && refreshToken) {
        await AuthService.logout(req.user.id, refreshToken);
      }
      res.clearCookie('refreshToken');
      res.status(204).send();
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async me(req: Request, res: Response) {
    try {
      if (!req.user) {
         return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' }});
      }
      const user = await AuthService.me(req.user.id);
      const { college, ...rest } = user as any;
      res.json({ user: toUserDto(rest), college });
    } catch (err: any) {
      res.status(401).json({ error: { code: 'UNAUTHORIZED', message: err.message } });
    }
  }

  static async updateProfile(req: Request, res: Response) {
    try {
      if (!req.user) {
         return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' }});
      }
      const schema = z.object({
        bio: z.string().optional(),
        avatarUrl: z.string().url().optional().or(z.literal('')),
        collegeCode: z.string().optional().or(z.literal('')),
      });
      const data = schema.parse(req.body);
      const user = await AuthService.updateProfile(req.user.id, data);
      
      if (data.collegeCode !== undefined) {
        await invalidateLeaderboardCache(user.collegeId);
      }

      const { college, ...rest } = user as any;
      res.json({ user: toUserDto(rest), college });
    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: err.issues } });
      }
      res.status(400).json({ error: { code: 'BAD_REQUEST', message: err.message } });
    }
  }

  static async uploadAvatar(req: Request, res: Response) {
    try {
      if (!req.user) {
         return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Not authenticated' }});
      }
      if (!req.file) {
         return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'No image provided' }});
      }

      const uploadStream = cloudinary.uploader.upload_stream(
        { folder: 'avatars', resource_type: 'image' },
        async (error, result) => {
          if (error) {
            console.error('Cloudinary upload error:', error);
            return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to upload image to Cloudinary' }});
          }
          if (!result) {
            return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Cloudinary returned no result' }});
          }
          
          try {
            const user = await AuthService.updateProfile(req.user!.id, { avatarUrl: result.secure_url });
            const { college, ...rest } = user as any;
            return res.json({ user: toUserDto(rest), college });
          } catch (updateErr: any) {
            console.error('Update Profile Error:', updateErr);
            return res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Failed to update profile after upload' }});
          }
        }
      );

      uploadStream.end(req.file.buffer);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }

  static async listColleges(req: Request, res: Response) {
    try {
      const colleges = await AuthService.listColleges();
      res.json(colleges);
    } catch (err: any) {
      res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: err.message } });
    }
  }
}
