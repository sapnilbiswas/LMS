import { prisma } from '../config/prisma';
import { redis } from '../config/redis';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';

export class AuthService {
  static async generateTokens(user: { id: string; role: string; collegeId: string | null }) {
    const roleMapped = user.role === 'USER' ? 'STUDENT' : user.role;
    const accessToken = jwt.sign(
      { sub: user.id, role: roleMapped, collegeId: user.collegeId },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: (process.env.ACCESS_TTL || '15m') as any }
    );

    const randomHex = crypto.randomBytes(40).toString('hex');
    const refreshToken = `${user.id}.${randomHex}`;
    const refreshHash = crypto.createHash('sha256').update(refreshToken).digest('hex');

    // Store in Redis (7 days = 604800 seconds)
    const ttlSeconds = 604800; // 7 days
    await redis.setex(`refresh:${user.id}:${refreshHash}`, ttlSeconds, '1');

    return { accessToken, refreshToken };
  }

  static async listColleges() {
    return prisma.college.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, name: true, slug: true }
    });
  }

  static async signup(data: { email: string; name: string; password: string; collegeCode?: string }) {
    let collegeId: string | null = null;

    if (data.collegeCode && data.collegeCode.trim() !== '') {
      const college = await prisma.college.findUnique({
        where: { slug: data.collegeCode.trim().toUpperCase() },
      });

      if (!college) {
        throw new Error('College not found');
      }
      if (college.status !== 'ACTIVE') {
        throw new Error('College is suspended');
      }
      collegeId = college.id;
    }

    const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) {
      throw new Error('Email already in use');
    }

    const passwordHash = await bcrypt.hash(data.password, 12);

    const approvalStatus = collegeId ? 'PENDING' : 'APPROVED';

    const user = await prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        passwordHash,
        approvalStatus,
        role: 'USER',
        ...(collegeId ? { college: { connect: { id: collegeId } } } : {})
      },
      include: { college: true }
    });

    if (approvalStatus === 'PENDING') {
      return { user, tokens: null, pending: true };
    }

    const tokens = await this.generateTokens(user);
    return { user, tokens };
  }

  static async login(data: { email: string; password: string }) {
    // DUMMY LOGIN BYPASS FOR TESTING WITHOUT DB
    const defaultAdminEmail = process.env.DEFAULT_ADMIN_EMAIL || 'admin@test.com';
    const defaultAdminPassword = process.env.DEFAULT_ADMIN_PASSWORD || 'adminsecret3666';
    const defaultSuperEmail = process.env.DEFAULT_SUPER_EMAIL || 'super@test.com';
    const defaultSuperPassword = process.env.DEFAULT_SUPER_PASSWORD || 'supersecret3333';

    if (data.email === 'student@test.com') {
      const dummyUser = { id: 'dummy-student-id', email: 'student@test.com', name: 'Dummy Student', role: 'USER' as any, collegeId: null, passwordHash: '', createdAt: new Date(), avatarUrl: null, bio: null, approvalStatus: 'APPROVED' as any };
      const tokens = await this.generateTokens(dummyUser);
      return { user: dummyUser, tokens };
    }
    if (data.email === defaultAdminEmail && data.password === defaultAdminPassword) {
      const dummyAdmin = { id: 'dummy-admin-id', email: defaultAdminEmail, name: 'Default College Admin', role: 'ADMIN' as any, collegeId: 'dummy-college-id', passwordHash: '', createdAt: new Date(), avatarUrl: null, bio: null, approvalStatus: 'APPROVED' as any };
      const tokens = await this.generateTokens(dummyAdmin);
      return { user: dummyAdmin, tokens };
    }
    if (data.email === defaultSuperEmail && data.password === defaultSuperPassword) {
      const dummySuper = { id: 'dummy-super-id', email: defaultSuperEmail, name: 'Platform Super Admin', role: 'SUPER_ADMIN' as any, collegeId: null, passwordHash: '', createdAt: new Date(), avatarUrl: null, bio: null, approvalStatus: 'APPROVED' as any };
      const tokens = await this.generateTokens(dummySuper);
      return { user: dummySuper, tokens };
    }

    const user = await prisma.user.findUnique({ 
      where: { email: data.email },
      include: { college: true }
    });
    
    if (!user) {
      throw new Error('Invalid credentials');
    }

    if (user.approvalStatus === 'PENDING') {
      throw new Error('Your account is pending approval from your college admin.');
    }
    if (user.approvalStatus === 'REJECTED') {
      throw new Error('Your account registration was rejected.');
    }

    const valid = await bcrypt.compare(data.password, user.passwordHash);
    if (!valid) {
      throw new Error('Invalid credentials');
    }

    const tokens = await this.generateTokens(user);
    return { user, tokens };
  }

  static async googleLogin(idToken: string) {
    const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    
    if (!payload || !payload.email) {
      throw new Error('Invalid Google Token');
    }

    const email = payload.email;
    const name = payload.name || 'Google User';
    const picture = payload.picture || null;

    let isNewUser = false;
    let user = await prisma.user.findUnique({
      where: { email },
      include: { college: true }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name,
          avatarUrl: picture,
          passwordHash: '', // No password for OAuth
          role: 'USER',
        },
        include: { college: true }
      });
      isNewUser = true;
    } else if (!user.avatarUrl && picture) {
      // Update avatar if they didn't have one
      user = await prisma.user.update({
        where: { email },
        data: { avatarUrl: picture },
        include: { college: true }
      });
    }

    if (!isNewUser) {
      if (user.approvalStatus === 'PENDING') {
        throw new Error('Your account is pending approval from your college admin.');
      }
      if (user.approvalStatus === 'REJECTED') {
        throw new Error('Your account registration was rejected.');
      }
    }

    const tokens = await this.generateTokens(user);
    return { user, tokens, isNewUser };
  }

  static async refresh(userId: string, oldRefreshToken: string) {
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { college: true } });
    if (!user) {
      throw new Error('User not found');
    }
    if (user.approvalStatus === 'PENDING') {
      throw new Error('Your account is pending approval from your college admin.');
    }
    if (user.approvalStatus === 'REJECTED') {
      throw new Error('Your account registration was rejected.');
    }

    const refreshHash = crypto.createHash('sha256').update(oldRefreshToken).digest('hex');
    const redisKey = `refresh:${userId}:${refreshHash}`;
    
    const exists = await redis.get(redisKey);
    if (!exists) {
      throw new Error('Invalid or expired refresh token');
    }

    // Generate ONLY a new access token to speed up the process and avoid concurrency issues
    const roleMapped = user.role === 'USER' ? 'STUDENT' : user.role;
    const accessToken = jwt.sign(
      { sub: user.id, role: roleMapped, collegeId: user.collegeId },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: (process.env.ACCESS_TTL || '15m') as any }
    );

    // Return the new access token, but keep using the old refresh token
    const tokens = { accessToken, refreshToken: oldRefreshToken };
    return { user, tokens };
  }

  static async logout(userId: string, refreshToken: string) {
    const refreshHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await redis.del(`refresh:${userId}:${refreshHash}`);
  }

  static async me(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { college: true },
    });
    if (!user) throw new Error('User not found');
    return user;
  }

  static async updateProfile(userId: string, data: { bio?: string; avatarUrl?: string; collegeCode?: string }) {
    let collegeId: string | null | undefined = undefined;
    let approvalStatus: any = undefined;

    if (data.collegeCode !== undefined) {
      if (data.collegeCode.trim() === '') {
        collegeId = null;
        approvalStatus = 'APPROVED';
      } else {
        const college = await prisma.college.findUnique({
          where: { slug: data.collegeCode.trim().toUpperCase() }
        });
        if (!college || college.status !== 'ACTIVE') {
          throw new Error('Invalid or suspended college code');
        }
        collegeId = college.id;
        approvalStatus = 'PENDING';
      }
    }

    const updateData: any = {
      bio: data.bio !== undefined ? data.bio : undefined,
      avatarUrl: data.avatarUrl !== undefined ? (data.avatarUrl || null) : undefined,
      approvalStatus: approvalStatus !== undefined ? approvalStatus : undefined,
    };

    if (collegeId !== undefined) {
      if (collegeId === null) {
        updateData.college = { disconnect: true };
      } else {
        updateData.college = { connect: { id: collegeId } };
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      include: { college: true },
    });
    return user;
  }
}
