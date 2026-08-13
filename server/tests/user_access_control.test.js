// user_access_control.test.js
const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const app = require('../src/app');
const { supabase } = require('../src/config/supabase');
const env = require('../src/config/env');

// Mock Supabase Client
jest.mock('../src/config/supabase', () => {
  const mockSingle = jest.fn();
  const mockMaybeSingle = jest.fn();

  const mockQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    upsert: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    single: mockSingle,
    maybeSingle: mockMaybeSingle,

    _data: null,
    _error: null,
    then(onFulfilled) {
      return Promise.resolve({ data: this._data, error: this._error }).then(onFulfilled);
    }
  };

  const mockAdmin = {
    listUsers: jest.fn(),
    createUser: jest.fn(),
    deleteUser: jest.fn()
  };

  return {
    supabase: {
      from: jest.fn(() => mockQueryBuilder),
      auth: {
        admin: mockAdmin
      }
    },
    supabaseAnon: {}
  };
});

describe('User & Host Access Control, Block & Delete Tests', () => {
  let builder;

  beforeEach(() => {
    jest.clearAllMocks();
    builder = supabase.from();
    builder.single.mockReset();
    builder.maybeSingle.mockReset();
    builder._data = null;
    builder._error = null;
  });

  const testUserId = 'a1111111-2222-3333-4444-555555555555';
  const testToken = jwt.sign(
    { sub: testUserId, role: 'authenticated' },
    env.JWT_SECRET || 'test_secret_key'
  );

  describe('1. Protected API Authorization Gate', () => {
    it('should allow active user access to /api/auth/me', async () => {
      builder.single.mockResolvedValueOnce({
        data: {
          id: testUserId,
          full_name: 'Active User',
          phone_number: '+919876543210',
          status: 'active',
          is_blocked: false,
          is_deleted: false,
          trust_score: 100
        },
        error: null
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${testToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.id).toBe(testUserId);
    });

    it('should reject blocked user with HTTP 403 ACCOUNT_BLOCKED', async () => {
      builder.single.mockResolvedValueOnce({
        data: {
          id: testUserId,
          full_name: 'Blocked User',
          phone_number: '+919876543210',
          status: 'blocked',
          is_blocked: true,
          block_reason: 'Policy violations',
          is_deleted: false,
          trust_score: 0
        },
        error: null
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${testToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('ACCOUNT_BLOCKED');
      expect(res.body.message).toContain('Your account has been blocked');
    });

    it('should reject deleted user with HTTP 403 ACCOUNT_DELETED', async () => {
      builder.single.mockResolvedValueOnce({
        data: {
          id: testUserId,
          full_name: 'Deleted User',
          phone_number: '+919876543210',
          status: 'deleted',
          is_blocked: false,
          is_deleted: true,
          trust_score: 0
        },
        error: null
      });

      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${testToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.code).toBe('ACCOUNT_DELETED');
      expect(res.body.message).toContain('This account is no longer available');
    });
  });

  describe('2. Login Access Gate (OTP Verification)', () => {
    it('should reject login attempt if user is blocked', async () => {
      const hashedOtp = await bcrypt.hash('123456', 10);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      builder._data = [{
        id: 'otp-id-1',
        otp_code: hashedOtp,
        expires_at: expiresAt,
        is_verified: false,
        attempts: 0
      }];

      builder.single.mockResolvedValueOnce({ error: null }); // otp verification update
      builder.maybeSingle.mockResolvedValueOnce({
        data: {
          id: testUserId,
          full_name: 'Blocked User',
          phone_number: '+919876543210',
          status: 'blocked',
          is_blocked: true,
          block_reason: 'Terms violation',
          is_deleted: false,
          trust_score: 0
        },
        error: null
      });

      const res = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          phoneNumber: '+919876543210',
          otp: '123456'
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Your account has been blocked');
    });

    it('should reject login attempt if user is deleted', async () => {
      const hashedOtp = await bcrypt.hash('123456', 10);
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      builder._data = [{
        id: 'otp-id-2',
        otp_code: hashedOtp,
        expires_at: expiresAt,
        is_verified: false,
        attempts: 0
      }];

      builder.single.mockResolvedValueOnce({ error: null }); // otp verification update
      builder.maybeSingle.mockResolvedValueOnce({
        data: {
          id: testUserId,
          full_name: 'Deleted User',
          phone_number: '+919876543210',
          status: 'deleted',
          is_blocked: false,
          is_deleted: true
        },
        error: null
      });

      const res = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          phoneNumber: '+919876543210',
          otp: '123456'
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('This account is no longer available');
    });
  });

  describe('3. Admin User & Host Management APIs', () => {
    it('POST /api/users - should create new user', async () => {
      builder.maybeSingle.mockResolvedValueOnce({ data: null, error: null }); // check existing
      supabase.auth.admin.listUsers.mockResolvedValueOnce({ data: { users: [] } });
      supabase.auth.admin.createUser.mockResolvedValueOnce({
        data: { user: { id: 'new-user-1' } },
        error: null
      });

      builder.single.mockResolvedValueOnce({
        data: {
          id: 'new-user-1',
          full_name: 'Rohit Kumar',
          phone_number: '+919123456789',
          city: 'Delhi',
          status: 'active',
          is_blocked: false,
          created_at: new Date().toISOString()
        },
        error: null
      });

      const res = await request(app)
        .post('/api/users')
        .set('Authorization', 'Bearer demo-admin-token-12345')
        .send({
          name: 'Rohit Kumar',
          phone: '+919123456789',
          city: 'Delhi',
          status: 'active'
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Rohit Kumar');
    });

    it('POST /api/users/:id/block - should block user and update status in database', async () => {
      builder.single
        .mockResolvedValueOnce({
          data: {
            id: testUserId,
            full_name: 'User to Block',
            phone_number: '+919876543210'
          },
          error: null
        }) // targetUser
        .mockResolvedValueOnce({
          data: {
            id: testUserId,
            full_name: 'User to Block',
            phone_number: '+919876543210',
            status: 'blocked',
            is_blocked: true,
            block_reason: 'Suspicious activities'
          },
          error: null
        }); // update

      builder._data = []; // vehicles check

      const res = await request(app)
        .post(`/api/users/${testUserId}/block`)
        .set('Authorization', 'Bearer demo-admin-token-12345')
        .send({ reason: 'Suspicious activities' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('blocked successfully');
    });

    it('POST /api/users/:id/unblock - should unblock user and restore active status', async () => {
      builder.single
        .mockResolvedValueOnce({
          data: {
            id: testUserId,
            full_name: 'User to Unblock',
            phone_number: '+919876543210'
          },
          error: null
        }) // targetUser
        .mockResolvedValueOnce({
          data: {
            id: testUserId,
            full_name: 'User to Unblock',
            phone_number: '+919876543210',
            status: 'active',
            is_blocked: false,
            trust_score: 100
          },
          error: null
        }); // update

      builder._data = []; // vehicles check

      const res = await request(app)
        .post(`/api/users/${testUserId}/unblock`)
        .set('Authorization', 'Bearer demo-admin-token-12345');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('activated successfully');
    });

    it('DELETE /api/users/:id - should soft delete user with reason', async () => {
      builder.single.mockResolvedValueOnce({
        data: {
          id: testUserId,
          full_name: 'User to Delete',
          phone_number: '+919876543210'
        },
        error: null
      }); // targetUser

      builder._data = []; // vehicles check

      const res = await request(app)
        .delete(`/api/users/${testUserId}`)
        .set('Authorization', 'Bearer demo-admin-token-12345')
        .send({ reason: 'Requested account removal' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('deleted successfully');
    });
  });
});
