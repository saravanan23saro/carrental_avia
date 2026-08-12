/**
 * Normalizes phone numbers for WhatsApp wa.me links.
 * Strips non-digits and ensures valid country code prefix (defaults to 91 for 10-digit Indian numbers).
 * 
 * Handles:
 * - '+919042730860' -> '919042730860'
 * - '919042730860'  -> '919042730860'
 * - '09042730860'   -> '919042730860'
 * - '9042730860'    -> '919042730860'
 * - '+91 90427-30860' -> '919042730860'
 * 
 * @param {string|number} phone
 * @returns {string} Normalized numeric phone string
 */
export const normalizePhoneNumber = (phone) => {
  if (!phone) return '';
  
  // 1. Convert to string and trim
  let cleaned = String(phone).trim();
  
  // 2. Remove all non-digit characters except leading +
  cleaned = cleaned.replace(/[^\d+]/g, '');
  
  // 3. Remove leading '+'
  if (cleaned.startsWith('+')) {
    cleaned = cleaned.substring(1);
  }
  
  // 4. Remove any remaining non-digit characters
  cleaned = cleaned.replace(/\D/g, '');
  
  if (!cleaned) return '';
  
  // 5. If it starts with '0' followed by a 10-digit mobile number (e.g. 09042730860) -> strip 0 and prepend 91
  if (cleaned.length === 11 && cleaned.startsWith('0')) {
    return `91${cleaned.substring(1)}`;
  }
  
  // 6. If it is a 10-digit Indian mobile number (e.g. 9042730860) -> prepend 91
  if (cleaned.length === 10) {
    return `91${cleaned}`;
  }
  
  // 7. If it already starts with 91 and has 12 digits (e.g. 919042730860) -> return as-is
  if (cleaned.length === 12 && cleaned.startsWith('91')) {
    return cleaned;
  }
  
  // 8. For any other international numbers with country code -> return digits as-is
  return cleaned;
};

/**
 * Builds the pre-filled message according to target user/host and action
 * @param {Object} params
 * @param {string} params.name - Target user or host name
 * @param {'user'|'host'} params.accountType - Account type
 * @param {'block'|'delete'} params.action - Action performed
 * @param {string} params.reason - Admin provided reason
 * @returns {string} Plain text message
 */
export const buildWhatsAppMessage = ({ name, accountType = 'user', action = 'block', reason = '' }) => {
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

/**
 * Generates the WhatsApp wa.me URL with the pre-filled message for the selected recipient.
 * @param {Object} params
 * @param {string} params.phone - Registered phone number
 * @param {string} params.name - Selected person's name
 * @param {'user'|'host'} params.accountType - Account type
 * @param {'block'|'delete'|'activate'|'unblock'} params.action - Action performed
 * @param {string} params.reason - Admin provided reason
 * @returns {string|null} WhatsApp URL or null if phone number is missing
 */
export const generateWhatsAppUrl = ({ phone, name, accountType = 'user', action = 'block', reason = '' }) => {
  const normalizedPhone = normalizePhoneNumber(phone);
  if (!normalizedPhone) return null;
  const message = buildWhatsAppMessage({ name, accountType, action, reason });
  return `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(message)}`;
};

/**
 * Opens WhatsApp in a new tab/window with pre-filled message for the selected recipient
 * @param {Object} params
 * @param {string} params.phone - Registered phone number
 * @param {string} params.name - Selected person's name
 * @param {'user'|'host'} params.accountType - Account type
 * @param {'block'|'delete'|'activate'|'unblock'} params.action - Action performed
 * @param {string} params.reason - Admin provided reason
 * @param {Function} [params.onError] - Error callback
 * @returns {boolean} Whether the chat was opened
 */
export const openWhatsAppChat = ({ phone, name, accountType = 'user', action = 'block', reason = '', onError }) => {
  const entityLabel = accountType === 'host' ? 'host' : 'user';
  const normalizedPhone = normalizePhoneNumber(phone);
  
  if (!normalizedPhone) {
    const errorMsg = `Registered mobile number is not available for this ${entityLabel}.`;
    if (typeof onError === 'function') {
      onError(errorMsg);
    } else if (typeof window !== 'undefined' && typeof window.alert === 'function') {
      window.alert(errorMsg);
    }
    return false;
  }

  const url = generateWhatsAppUrl({ phone: normalizedPhone, name, accountType, action, reason });
  if (url) {
    window.open(url, '_blank');
    return true;
  }
  return false;
};

