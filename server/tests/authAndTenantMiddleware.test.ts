import { describe, it, expect, vi, beforeEach } from 'vitest';
import jwt from 'jsonwebtoken';
import { requireAuth, requireRole } from '../src/middleware/auth';
import { withTenant } from '../src/middleware/tenant';

vi.mock('../src/config/prisma', () => ({
  prisma: { __unscoped: true },
  tenantScopedPrisma: vi.fn((collegeId: string | null) =>
    collegeId ? { __scopedTo: collegeId } : { __unscoped: true }
  ),
}));

function makeRes() {
  const res: any = {
    statusCode: 200,
    body: null,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: any) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('Auth & Tenant Middleware', () => {
  beforeEach(() => {
    process.env.JWT_ACCESS_SECRET = 'test-secret-key';
  });

  describe('requireAuth', () => {
    it('returns 401 when Authorization header is missing', () => {
      const req: any = { headers: {} };
      const res = makeRes();
      const next = vi.fn();

      requireAuth(req, res, next);

      expect(res.statusCode).toBe(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('returns 401 when JWT is invalid', () => {
      const req: any = { headers: { authorization: 'Bearer invalid.jwt.token' } };
      const res = makeRes();
      const next = vi.fn();

      requireAuth(req, res, next);

      expect(res.statusCode).toBe(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('attaches req.user and calls next() for a valid JWT', () => {
      const token = jwt.sign(
        { sub: 'user-123', role: 'ADMIN', collegeId: 'col-9' },
        process.env.JWT_ACCESS_SECRET!
      );
      const req: any = { headers: { authorization: `Bearer ${token}` } };
      const res = makeRes();
      const next = vi.fn();

      requireAuth(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.user).toEqual({ id: 'user-123', role: 'ADMIN', collegeId: 'col-9' });
    });
  });

  describe('requireRole', () => {
    it('returns 403 when user role is not in allowedRoles', () => {
      const middleware = requireRole(['ADMIN', 'SUPER_ADMIN']);
      const req: any = { user: { id: 'u1', role: 'USER', collegeId: 'col-1' } };
      const res = makeRes();
      const next = vi.fn();

      middleware(req, res, next);

      expect(res.statusCode).toBe(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('calls next() when user role is permitted', () => {
      const middleware = requireRole(['ADMIN', 'SUPER_ADMIN']);
      const req: any = { user: { id: 'u1', role: 'ADMIN', collegeId: 'col-1' } };
      const res = makeRes();
      const next = vi.fn();

      middleware(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
    });
  });

  describe('withTenant', () => {
    it('returns 401 when req.user is missing', () => {
      const req: any = { query: {} };
      const res = makeRes();
      const next = vi.fn();

      withTenant(req, res, next);

      expect(res.statusCode).toBe(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('strictly binds USER/ADMIN to JWT collegeId even if ?collegeId query is passed', () => {
      const req: any = {
        user: { id: 'u1', role: 'ADMIN', collegeId: 'col-jwt' },
        query: { collegeId: 'col-other' },
      };
      const res = makeRes();
      const next = vi.fn();

      withTenant(req, res, next);

      expect(next).toHaveBeenCalledTimes(1);
      expect(req.collegeId).toBe('col-jwt');
      expect(req.prisma).toEqual({ __scopedTo: 'col-jwt' });
    });

    it('grants SUPER_ADMIN unscoped access by default or scoped access via ?collegeId', () => {
      const reqUnscoped: any = {
        user: { id: 'sa1', role: 'SUPER_ADMIN', collegeId: null },
        query: {},
      };
      const next1 = vi.fn();
      withTenant(reqUnscoped, makeRes(), next1);
      expect(reqUnscoped.collegeId).toBeNull();
      expect(reqUnscoped.prisma).toEqual({ __unscoped: true });

      const reqScoped: any = {
        user: { id: 'sa1', role: 'SUPER_ADMIN', collegeId: null },
        query: { collegeId: 'col-target' },
      };
      const next2 = vi.fn();
      withTenant(reqScoped, makeRes(), next2);
      expect(reqScoped.collegeId).toBe('col-target');
      expect(reqScoped.prisma).toEqual({ __scopedTo: 'col-target' });
    });
  });
});
