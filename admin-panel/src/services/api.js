import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://carrental-application-z49a.onrender.com/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

// Request interceptor for adding auth token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers['Authorization'] = `Bearer ${token}`;
    console.log(`[API] ${config.method?.toUpperCase()} ${config.baseURL}${config.url} with token: ${token.substring(0, 20)}...`);
  } else {
    console.log(`[API] ${config.method?.toUpperCase()} ${config.baseURL}${config.url} - NO TOKEN`);
  }
  return config;
});

// Response interceptor for handling 401 errors
api.interceptors.response.use(
  response => {
    console.log(`[API Response] Status ${response.status} from ${response.config.url}`);
    return response;
  },
  error => {
    // Ignore cancellation errors (these are expected when component unmounts)
    if (error.code === 'ERR_CANCELED' || error.message === 'canceled') {
      console.log(`[API Canceled] Request was canceled (expected on unmount)`);
      return Promise.reject(error);
    }

    const fullUrl = `${error.config?.baseURL || ''}${error.config?.url || ''}`;
    console.error(`[API Error] ${error.config?.method?.toUpperCase()} ${fullUrl}`);
    console.error(`  Status: ${error.response?.status}`);
    console.error(`  Response: ${JSON.stringify(error.response?.data)}`);
    console.error(`  Error Message: ${error.message}`);

    if (error.response && error.response.status === 401) {
      console.error('  Unauthorized - clearing tokens and redirecting to login');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// High-Performance In-Memory Cache & In-Flight Request Deduplication
const cacheStore = new Map();
const inFlightRequests = new Map();

/**
 * Perform a cached GET request with automatic deduplication.
 * @param {string} url 
 * @param {object} config - Axios config + optional { ttlMs: number, forceRefresh: boolean }
 */
api.getCached = async (url, config = {}) => {
  const { ttlMs = 15000, forceRefresh = false, params, signal, ...axiosConfig } = config;
  const cacheKey = `${url}?${params ? JSON.stringify(params) : ''}`;

  // 1. Return valid cached data if available and not forced
  if (!forceRefresh && cacheStore.has(cacheKey)) {
    const cached = cacheStore.get(cacheKey);
    if (Date.now() < cached.expiresAt) {
      console.log(`[Cache Hit] ${url}`);
      return cached.data;
    }
    cacheStore.delete(cacheKey);
  }

  // 2. Share in-flight request if already pending
  if (inFlightRequests.has(cacheKey)) {
    console.log(`[In-Flight] Reusing pending request for ${url}`);
    return inFlightRequests.get(cacheKey);
  }

  // 3. Fetch from network (note: not using signal to avoid immediate cancellation)
  const promise = api.get(url, { ...axiosConfig, params })
    .then(response => {
      if (ttlMs > 0) {
        cacheStore.set(cacheKey, {
          data: response,
          expiresAt: Date.now() + ttlMs
        });
        console.log(`[Cached] ${url} for ${ttlMs}ms`);
      }
      return response;
    })
    .catch(error => {
      console.error(`[Request Failed] ${url}:`, error.message);
      throw error;
    })
    .finally(() => {
      inFlightRequests.delete(cacheKey);
    });

  inFlightRequests.set(cacheKey, promise);
  return promise;
};

/**
 * Clear cached entries by URL prefix or pattern.
 */
api.clearCache = (prefix = '') => {
  if (!prefix) {
    cacheStore.clear();
    return;
  }
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix) || key.includes(prefix)) {
      cacheStore.delete(key);
    }
  }
};

export default api;
