// policies.test.js
const request = require('supertest');
const app = require('../src/app');
const { supabase } = require('../src/config/supabase');

// Mock Supabase Client
jest.mock('../src/config/supabase', () => {
  const mockSingle = jest.fn();
  const mockMaybeSingle = jest.fn();

  const mockQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    delete: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    single: mockSingle,
    maybeSingle: mockMaybeSingle,

    _data: null,
    _error: null,
    then(onFulfilled) {
      return Promise.resolve({ data: this._data, error: this._error }).then(onFulfilled);
    }
  };

  return {
    supabase: {
      from: jest.fn(() => mockQueryBuilder)
    },
    supabaseAnon: {}
  };
});

describe('Policies Module API Tests', () => {
  let builder;
  const adminToken = 'demo-admin-token-12345';

  const mockPoliciesList = [
    {
      id: 1,
      policy_type: 'privacy',
      title: 'Privacy Policy',
      content: 'Privacy policy description text',
      is_published: true,
      created_at: '2026-08-13T07:13:55.029Z',
      updated_at: '2026-08-13T07:13:55.029Z'
    },
    {
      id: 2,
      policy_type: 'terms',
      title: 'Terms & Conditions',
      content: 'Terms and conditions text',
      is_published: true,
      created_at: '2026-08-13T07:13:55.029Z',
      updated_at: '2026-08-13T07:13:55.029Z'
    },
    {
      id: 3,
      policy_type: 'cancellation',
      title: 'Cancellation Policy',
      content: 'Cancellation rules text',
      is_published: true,
      created_at: '2026-08-13T07:13:55.029Z',
      updated_at: '2026-08-13T07:13:55.029Z'
    },
    {
      id: 4,
      policy_type: 'refund',
      title: 'Refund Policy',
      content: 'Refund policy rules text',
      is_published: true,
      created_at: '2026-08-13T07:13:55.029Z',
      updated_at: '2026-08-13T07:13:55.029Z'
    }
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    builder = supabase.from();
    builder._data = null;
    builder._error = null;
  });

  describe('GET /api/policies', () => {
    it('should successfully return all policies', async () => {
      builder._data = mockPoliciesList;

      const res = await request(app).get('/api/policies');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(4);
      expect(res.body.data[0].policy_type).toBe('privacy');
    });

    it('should handle database error when fetching policies', async () => {
      builder._error = { message: 'Database query error' };

      const res = await request(app).get('/api/policies');

      expect(res.status).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Failed to fetch policies');
    });
  });

  describe('GET /api/policies/:policyType', () => {
    it('should return a specific policy by policyType', async () => {
      builder.single.mockResolvedValueOnce({
        data: mockPoliciesList[0],
        error: null
      });

      const res = await request(app).get('/api/policies/privacy');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.policy_type).toBe('privacy');
      expect(res.body.data.title).toBe('Privacy Policy');
    });

    it('should return 400 for invalid policy type', async () => {
      const res = await request(app).get('/api/policies/unknown_type');

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Invalid policy type');
    });

    it('should return 404 if policy is not found', async () => {
      builder.single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Row not found' }
      });

      const res = await request(app).get('/api/policies/privacy');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Policy not found');
    });
  });

  describe('PUT /api/policies/:policyType', () => {
    it('should update a policy successfully when authorized', async () => {
      const updatedMock = {
        ...mockPoliciesList[0],
        content: 'Updated Privacy Policy content',
        is_published: true,
        updated_at: '2026-08-13T16:30:00.000Z'
      };

      builder.single.mockResolvedValueOnce({
        data: updatedMock,
        error: null
      });

      const res = await request(app)
        .put('/api/policies/privacy')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          content: 'Updated Privacy Policy content',
          is_published: true
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Policy updated successfully');
      expect(res.body.data.content).toBe('Updated Privacy Policy content');
    });

    it('should reject empty policy content with 400 error', async () => {
      const res = await request(app)
        .put('/api/policies/privacy')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          content: '   '
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Policy content cannot be empty');
    });

    it('should reject invalid policy type with 400 error', async () => {
      const res = await request(app)
        .put('/api/policies/invalid_name')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          content: 'Some valid content'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Invalid policy type');
    });

    it('should require authentication to update policy in test/production environment', async () => {
      const res = await request(app)
        .put('/api/policies/privacy')
        .send({
          content: 'Attempted update without token'
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
