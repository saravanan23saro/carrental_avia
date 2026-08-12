// user_whatsapp_notification.test.js
const request = require('supertest');
const app = require('../src/app');
const { supabase } = require('../src/config/supabase');
const whatsappService = require('../src/services/whatsappService');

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
    order: jest.fn().mockReturnThis(),
    single: mockSingle,
    maybeSingle: mockMaybeSingle,
    _data: null,
    _error: null,
    then(onFulfilled) {
      return Promise.resolve({ data: this._data, error: this._error }).then(onFulfilled);
    }
  };

  const mockAdmin = {
    deleteUser: jest.fn().mockResolvedValue({ error: null })
  };

  return {
    supabase: {
      from: jest.fn(() => mockQueryBuilder),
      auth: {
        admin: mockAdmin
      }
    }
  };
});

describe('WhatsApp Notification & Block/Delete Tests', () => {
  const dummyUserId = '11111111-2222-3333-4444-555555555555';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('WhatsAppService Unit Tests', () => {
    test('formats Indian 10-digit phone number with 91 country code', () => {
      expect(whatsappService.formatPhoneNumber('9876543210')).toBe('919876543210');
      expect(whatsappService.formatPhoneNumber('+91 98765-43210')).toBe('919876543210');
    });

    test('builds correct message template for customer block', () => {
      const msg = whatsappService.buildMessageBody({
        name: 'Aarav Sharma',
        accountType: 'user',
        action: 'block',
        reason: 'Multiple policy violations'
      });
      expect(msg).toContain('Hello Aarav Sharma,');
      expect(msg).toContain('Your Car Rental account has been blocked by the administrator.');
      expect(msg).toContain('Multiple policy violations');
      expect(msg).toContain('please contact support');
    });

    test('builds correct message template for customer delete', () => {
      const msg = whatsappService.buildMessageBody({
        name: 'Aarav Sharma',
        accountType: 'user',
        action: 'delete',
        reason: 'User requested account deletion'
      });
      expect(msg).toContain('Hello Aarav Sharma,');
      expect(msg).toContain('Your Car Rental account has been deleted by the administrator.');
      expect(msg).toContain('User requested account deletion');
    });

    test('builds correct message template for host block', () => {
      const msg = whatsappService.buildMessageBody({
        name: 'Rajesh Kumar',
        accountType: 'host',
        action: 'block',
        reason: 'Vehicle inspection failure'
      });
      expect(msg).toContain('Hello Rajesh Kumar,');
      expect(msg).toContain('Your Host account has been blocked by the administrator.');
      expect(msg).toContain('Vehicle inspection failure');
    });

    test('builds correct message template for host delete', () => {
      const msg = whatsappService.buildMessageBody({
        name: 'Rajesh Kumar',
        accountType: 'host',
        action: 'delete',
        reason: 'Fraudulent documents'
      });
      expect(msg).toContain('Hello Rajesh Kumar,');
      expect(msg).toContain('Your Host account has been deleted by the administrator.');
      expect(msg).toContain('Fraudulent documents');
    });

    test('returns clear notice when credentials are not configured instead of pretending delivery succeeded', async () => {
      const result = await whatsappService.sendAccountStatusNotification({
        phone: '+919876543210',
        name: 'Aarav',
        accountType: 'user',
        action: 'block',
        reason: 'Terms violation'
      });

      expect(result.sent).toBe(false);
      expect(result.message).toContain('WhatsApp API credentials not configured');
    });

    test('successfully sends WhatsApp message when credentials are provided', async () => {
      const axios = require('axios');
      const axiosPostSpy = jest.spyOn(axios, 'post').mockResolvedValueOnce({
        status: 200,
        data: {
          messages: [{ id: 'wamid.HBgLMOTE5ODc2NTQzMjEwFQIAERgSR...' }]
        }
      });

      whatsappService.accessToken = 'valid-test-access-token';
      whatsappService.phoneNumberId = '123456789012345';

      const result = await whatsappService.sendAccountStatusNotification({
        phone: '+919876543210',
        name: 'Rajesh Kumar',
        accountType: 'host',
        action: 'block',
        reason: 'Vehicle document issue'
      });

      expect(result.sent).toBe(true);
      expect(result.messageId).toContain('wamid');
      expect(axiosPostSpy).toHaveBeenCalledTimes(1);

      // Restore credentials to default
      whatsappService.accessToken = undefined;
      whatsappService.phoneNumberId = undefined;
      axiosPostSpy.mockRestore();
    });
  });

  describe('API Endpoints - Block and Delete User/Host', () => {
    test('POST /api/users/:id/block rejects empty reason with 400', async () => {
      const res = await request(app)
        .post(`/api/users/${dummyUserId}/block`)
        .set('Authorization', 'Bearer demo-admin-token-123')
        .send({});

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Reason is required');
    });

    test('POST /api/users/:id/block succeeds with reason and returns whatsapp status', async () => {
      const mockQueryBuilder = supabase.from();
      mockQueryBuilder.single.mockResolvedValueOnce({
        data: {
          id: dummyUserId,
          full_name: 'Aarav Sharma',
          phone_number: '+919876543210',
          trust_score: 100
        },
        error: null
      }); // targetUser fetch

      mockQueryBuilder.single.mockResolvedValueOnce({
        data: {
          id: dummyUserId,
          trust_score: 0
        },
        error: null
      }); // update call

      const res = await request(app)
        .post(`/api/users/${dummyUserId}/block`)
        .set('Authorization', 'Bearer demo-admin-token-123')
        .send({ reason: 'Fraudulent transaction attempts' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.whatsappNotification).toBeDefined();
      expect(typeof res.body.whatsappNotification.sent).toBe('boolean');
    });

    test('DELETE /api/users/:id rejects empty reason with 400', async () => {
      const res = await request(app)
        .delete(`/api/users/${dummyUserId}`)
        .set('Authorization', 'Bearer demo-admin-token-123')
        .send({});

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Reason is required');
    });

    test('DELETE /api/users/:id succeeds with reason and returns whatsapp status', async () => {
      const mockQueryBuilder = supabase.from();
      mockQueryBuilder.single.mockResolvedValueOnce({
        data: {
          id: dummyUserId,
          full_name: 'Aarav Sharma',
          phone_number: '+919876543210'
        },
        error: null
      });

      const res = await request(app)
        .delete(`/api/users/${dummyUserId}`)
        .set('Authorization', 'Bearer demo-admin-token-123')
        .send({ reason: 'Admin termination' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.whatsappNotification).toBeDefined();
    });
  });

  describe('Frontend WhatsApp Helper Tests (Dynamic Recipient & Normalization)', () => {
    // Exact frontend helper logic
    const normalizePhoneNumber = (phone) => {
      if (!phone) return '';
      let cleaned = String(phone).trim();
      cleaned = cleaned.replace(/[^\d+]/g, '');
      if (cleaned.startsWith('+')) {
        cleaned = cleaned.substring(1);
      }
      cleaned = cleaned.replace(/\D/g, '');
      if (!cleaned) return '';
      if (cleaned.length === 11 && cleaned.startsWith('0')) {
        return `91${cleaned.substring(1)}`;
      }
      if (cleaned.length === 10) {
        return `91${cleaned}`;
      }
      if (cleaned.length === 12 && cleaned.startsWith('91')) {
        return cleaned;
      }
      return cleaned;
    };

    const buildWhatsAppMessage = ({ name, accountType = 'user', action = 'block', reason = '' }) => {
      const formattedName = (name || '').trim() || (accountType === 'host' ? 'Host' : 'User');
      const accountLabel = accountType === 'host' ? 'Host' : 'User';
      const isActivation = action === 'activate' || action === 'unblock';

      if (isActivation) {
        if (accountType === 'host') {
          return `Host Account Reactivated – Car Rental

Hello ${formattedName},

Your host account has been successfully activated/unblocked by the admin. You can now continue hosting your vehicles and managing your rentals as usual.

Thank you for being part of our platform.
— Car Rental Admin Team`;
        }

        return `Account Reactivated – Car Rental

Hello ${formattedName},

Your account has been successfully unblocked/reactivated by the admin. You can now continue using our car rental services and make bookings as usual.

Thank you for using our service.
— Car Rental Admin Team`;
      }

      const actionLabel = action === 'delete' ? 'deleted' : 'blocked';
      const safeReason = (reason || '').trim() || 'Administrative policy review';

      return `Hello ${formattedName},

Your Car Rental ${accountLabel} account has been ${actionLabel} by the administrator.

Reason:
${safeReason}

If you believe this action was taken incorrectly, please contact our support team.

Car Rental Support Team`;
    };

    const generateWhatsAppUrl = ({ phone, name, accountType = 'user', action = 'block', reason = '' }) => {
      const normalizedPhone = normalizePhoneNumber(phone);
      if (!normalizedPhone) return null;
      const message = buildWhatsAppMessage({ name, accountType, action, reason });
      return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
    };

    const openWhatsAppChat = ({ phone, name, accountType = 'user', action = 'block', reason = '', onError }) => {
      const entityLabel = accountType === 'host' ? 'host' : 'user';
      const normalizedPhone = normalizePhoneNumber(phone);
      if (!normalizedPhone) {
        const errorMsg = `Registered mobile number is not available for this ${entityLabel}.`;
        if (typeof onError === 'function') onError(errorMsg);
        return false;
      }
      return true;
    };

    test('normalizes phone number with leading +91', () => {
      expect(normalizePhoneNumber('+919042730860')).toBe('919042730860');
    });

    test('normalizes phone number already in 91 format without duplicating country code', () => {
      expect(normalizePhoneNumber('919042730860')).toBe('919042730860');
    });

    test('normalizes 11-digit phone number starting with 0', () => {
      expect(normalizePhoneNumber('09042730860')).toBe('919042730860');
    });

    test('normalizes 10-digit raw mobile number by prepending 91', () => {
      expect(normalizePhoneNumber('9042730860')).toBe('919042730860');
    });

    test('normalizes required test cases accurately', () => {
      // Sruthi V: +919042730860 -> 919042730860
      expect(normalizePhoneNumber('+919042730860')).toBe('919042730860');
      // User 0281: +916374720281 -> 916374720281
      expect(normalizePhoneNumber('+916374720281')).toBe('916374720281');
      // Subha: +919080657571 -> 919080657571
      expect(normalizePhoneNumber('+919080657571')).toBe('919080657571');
      // Priya: +919345186140 -> 919345186140
      expect(normalizePhoneNumber('+919345186140')).toBe('919345186140');
    });

    test('builds Host Block message matching exact template', () => {
      const msg = buildWhatsAppMessage({
        name: 'Sruthi V',
        accountType: 'host',
        action: 'block',
        reason: 'Multiple customer complaints and repeated violations of rental policies.'
      });

      const expected = `Hello Sruthi V,

Your Car Rental Host account has been blocked by the administrator.

Reason:
Multiple customer complaints and repeated violations of rental policies.

If you believe this action was taken incorrectly, please contact our support team.

Car Rental Support Team`;

      expect(msg).toBe(expected);
    });

    test('builds Host Reactivation message matching exact template', () => {
      const msg = buildWhatsAppMessage({
        name: 'Sruthi V',
        accountType: 'host',
        action: 'activate'
      });

      const expected = `Host Account Reactivated – Car Rental

Hello Sruthi V,

Your host account has been successfully activated/unblocked by the admin. You can now continue hosting your vehicles and managing your rentals as usual.

Thank you for being part of our platform.
— Car Rental Admin Team`;

      expect(msg).toBe(expected);
    });

    test('builds User Reactivation message matching exact template', () => {
      const msg = buildWhatsAppMessage({
        name: 'User 0281',
        accountType: 'user',
        action: 'unblock'
      });

      const expected = `Account Reactivated – Car Rental

Hello User 0281,

Your account has been successfully unblocked/reactivated by the admin. You can now continue using our car rental services and make bookings as usual.

Thank you for using our service.
— Car Rental Admin Team`;

      expect(msg).toBe(expected);
    });

    test('builds User Block message matching exact template', () => {
      const msg = buildWhatsAppMessage({
        name: 'User 0281',
        accountType: 'user',
        action: 'block',
        reason: 'Fraudulent transaction attempts'
      });

      expect(msg).toContain('Hello User 0281,');
      expect(msg).toContain('Your Car Rental User account has been blocked by the administrator.');
      expect(msg).toContain('Fraudulent transaction attempts');
      expect(msg).toContain('Car Rental Support Team');
    });

    test('generates wa.me URL for Sruthi V Host Reactivation with registered mobile number and no admin number', () => {
      const url = generateWhatsAppUrl({
        phone: '+919042730860',
        name: 'Sruthi V',
        accountType: 'host',
        action: 'activate'
      });

      expect(url.startsWith('https://wa.me/919042730860?text=')).toBe(true);
      expect(url).toContain(encodeURIComponent('Host Account Reactivated – Car Rental'));
      expect(url).not.toContain('9626149938');
    });

    test('generates wa.me URL for User 0281 Reactivation with registered mobile number', () => {
      const url = generateWhatsAppUrl({
        phone: '+916374720281',
        name: 'User 0281',
        accountType: 'user',
        action: 'unblock'
      });

      expect(url.startsWith('https://wa.me/916374720281?text=')).toBe(true);
      expect(url).toContain(encodeURIComponent('Account Reactivated – Car Rental'));
      expect(url).not.toContain('9626149938');
    });

    test('returns null when generating URL with missing phone number', () => {
      const url = generateWhatsAppUrl({
        phone: '',
        name: 'No Phone User',
        accountType: 'user',
        action: 'block'
      });
      expect(url).toBeNull();
    });

    test('openWhatsAppChat handles missing phone number gracefully with error callback', () => {
      let capturedError = '';
      const result = openWhatsAppChat({
        phone: '',
        name: 'No Phone User',
        accountType: 'user',
        action: 'block',
        onError: (err) => { capturedError = err; }
      });

      expect(result).toBe(false);
      expect(capturedError).toBe('Registered mobile number is not available for this user.');
    });

    test('generates wa.me URL for Subha with registered mobile number', () => {
      const url = generateWhatsAppUrl({
        phone: '+919080657571',
        name: 'Subha',
        accountType: 'host',
        action: 'block',
        reason: 'Vehicle condition'
      });

      expect(url.startsWith('https://wa.me/919080657571?text=')).toBe(true);
      expect(url).not.toContain('9626149938');
    });

    test('generates wa.me URL for Priya with registered mobile number', () => {
      const url = generateWhatsAppUrl({
        phone: '+919345186140',
        name: 'Priya',
        accountType: 'host',
        action: 'delete',
        reason: 'Host requested deletion'
      });

      expect(url.startsWith('https://wa.me/919345186140?text=')).toBe(true);
      expect(url).not.toContain('9626149938');
    });
  });
});
