const axios = require('axios');
const env = require('../config/env');

/**
 * WhatsApp Business API Service
 * Handles outbound WhatsApp notifications for account status updates (block/delete).
 */
class WhatsAppService {
  constructor() {
    this.accessToken = env.WHATSAPP_ACCESS_TOKEN;
    this.phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID;
    this.apiVersion = env.WHATSAPP_API_VERSION || 'v20.0';
    this.businessAccountId = env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  }

  /**
   * Format phone number to international standard (digits only without +, spaces, or dashes)
   * @param {string} phone
   * @returns {string} Clean digits
   */
  formatPhoneNumber(phone) {
    if (!phone) return '';
    let cleaned = phone.replace(/[^\d]/g, '');
    // If 10-digit Indian number without country code, prepend 91
    if (cleaned.length === 10) {
      cleaned = `91${cleaned}`;
    }
    return cleaned;
  }

  /**
   * Generate standard notification message text according to account type and action
   * @param {Object} params
   * @param {string} params.name - User/Host name
   * @param {'user'|'host'} params.accountType - Account type
   * @param {'block'|'delete'} params.action - Action performed
   * @param {string} params.reason - Admin reason
   * @returns {string}
   */
  buildMessageBody({ name, accountType, action, reason }) {
    const formattedName = name || (accountType === 'host' ? 'Host' : 'User');
    const safeReason = reason?.trim() || 'Administrative policy review';

    if (accountType === 'host') {
      if (action === 'block') {
        return (
          `Hello ${formattedName},\n\n` +
          `Your Host account has been blocked by the administrator.\n\n` +
          `Reason:\n${safeReason}\n\n` +
          `If you believe this action was taken incorrectly, please contact support.`
        );
      }
      if (action === 'delete') {
        return (
          `Hello ${formattedName},\n\n` +
          `Your Host account has been deleted by the administrator.\n\n` +
          `Reason:\n${safeReason}\n\n` +
          `Please contact support if you need further assistance.`
        );
      }
    }

    // Default: Customer / User
    if (action === 'block') {
      return (
        `Hello ${formattedName},\n\n` +
        `Your Car Rental account has been blocked by the administrator.\n\n` +
        `Reason:\n${safeReason}\n\n` +
        `If you believe this action was taken incorrectly, please contact support.`
      );
    }

    if (action === 'delete') {
      return (
        `Hello ${formattedName},\n\n` +
        `Your Car Rental account has been deleted by the administrator.\n\n` +
        `Reason:\n${safeReason}\n\n` +
        `Please contact support if you need further assistance.`
      );
    }

    return `Hello ${formattedName},\n\nYour account status has been updated.\n\nReason:\n${safeReason}`;
  }

  /**
   * Send WhatsApp notification for an account status change
   * @param {Object} options
   * @param {string} options.phone - Registered phone number
   * @param {string} options.name - User/Host name
   * @param {'user'|'host'} options.accountType - Type of account
   * @param {'block'|'delete'} options.action - Action performed
   * @param {string} options.reason - Reason entered by Admin
   * @returns {Promise<{ sent: boolean, message?: string, messageId?: string }>}
   */
  async sendAccountStatusNotification({ phone, name, accountType = 'user', action = 'block', reason = '' }) {
    const formattedPhone = this.formatPhoneNumber(phone);
    if (!formattedPhone) {
      console.warn('[WhatsApp Service] Warning: No valid registered phone number found for user notification.');
      return {
        sent: false,
        message: 'No valid registered phone number found for recipient'
      };
    }

    const messageText = this.buildMessageBody({ name, accountType, action, reason });

    // Check if WhatsApp Business API credentials are configured in backend environment
    if (!this.accessToken || !this.phoneNumberId || this.accessToken === 'mock-token' || this.accessToken === 'your-whatsapp-access-token') {
      console.log(`[WhatsApp Service] Notice: WhatsApp Business API credentials not configured in .env.`);
      console.log(`[WhatsApp Service] Simulated payload to [${formattedPhone}]:\n${messageText}`);
      return {
        sent: false,
        message: 'WhatsApp API credentials not configured in server environment'
      };
    }

    try {
      const url = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages`;
      
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedPhone,
        type: 'text',
        text: {
          preview_url: false,
          body: messageText
        }
      };

      const response = await axios.post(url, payload, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        timeout: 10000
      });

      const messageId = response.data?.messages?.[0]?.id;
      console.log(`[WhatsApp Service] Message successfully dispatched to ${formattedPhone}. Message ID: ${messageId}`);

      return {
        sent: true,
        messageId,
        message: 'WhatsApp notification sent successfully'
      };
    } catch (error) {
      const apiErrorMsg = error.response?.data?.error?.message || error.message;
      console.error(`[WhatsApp Service] Failed to send WhatsApp message to ${formattedPhone}:`, apiErrorMsg);
      
      return {
        sent: false,
        message: apiErrorMsg || 'Failed to send WhatsApp notification'
      };
    }
  }
}

module.exports = new WhatsAppService();
