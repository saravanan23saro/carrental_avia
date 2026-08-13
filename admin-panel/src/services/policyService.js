import api from './api';

export const policyService = {
  /**
   * Fetch all policies from backend / Supabase
   */
  async getPolicies() {
    const response = await api.get('/policies');
    return response.data?.policies || response.data?.data || [];
  },

  /**
   * Alias for getPolicies
   */
  async getAllPolicies() {
    return this.getPolicies();
  },

  /**
   * Fetch a single policy by policyType
   * @param {string} policyType - 'privacy' | 'security' | 'terms' | 'cancellation' | 'refund'
   */
  async getPolicy(policyType) {
    const response = await api.get(`/policies/${policyType}`);
    return response.data?.policy || response.data?.data || null;
  },

  /**
   * Alias for getPolicy
   */
  async getPolicyByType(policyType) {
    return this.getPolicy(policyType);
  },

  /**
   * Update an existing policy
   * @param {string} policyType - 'privacy' | 'security' | 'terms' | 'cancellation' | 'refund'
   * @param {string | { content?: string, is_published?: boolean, title?: string }} contentOrData
   */
  async updatePolicy(policyType, contentOrData) {
    const payload = typeof contentOrData === 'string'
      ? { content: contentOrData }
      : contentOrData;

    const response = await api.put(`/policies/${policyType}`, payload);
    return response.data?.policy || response.data?.data || null;
  }
};

export default policyService;
