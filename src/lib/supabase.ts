/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Supabase Client Module
 *
 * Prepared for database integration while preserving existing localStorage demo architecture.
 * Uses public publishable/anon key only. Never exposes secret service_role keys to the browser.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Designated Supabase project URL for ClinicOS
export const DEFAULT_SUPABASE_URL = 'https://exptnponzfjjrqfpcpkz.supabase.co';

export type SupabaseErrorCategory =
  | 'NONE'
  | 'MISSING_KEY'
  | 'TIMEOUT'
  | 'CORS_OR_NETWORK'
  | 'NETWORK_ERROR'
  | 'AUTH_ERROR'
  | 'BAD_REQUEST'
  | 'NOT_FOUND'
  | 'SERVER_ERROR'
  | 'BACKEND_UNAVAILABLE'
  | 'UNKNOWN_ERROR';

export interface SupabaseConfigStatus {
  url: string;
  hasAnonKey: boolean;
  keySource: 'env' | 'local' | 'none';
  isConfigured: boolean;
  maskedKey?: string;
}

export interface SupabaseConnectionResult {
  success: boolean;
  statusCode?: number;
  statusText?: string;
  errorCategory: SupabaseErrorCategory;
  message: string;
  diagnosticDetails?: string;
  latencyMs?: number;
  timestamp: string;
  endpoint: string;
  headersTransmitted: string[];
  responsePreview?: string;
  clientInitialized: boolean;
}

/**
 * Resolves the Supabase URL from import.meta.env with fallback to default project URL.
 */
export const getSupabaseUrl = (): string => {
  const envUrl = import.meta.env.VITE_SUPABASE_URL;
  if (
    typeof envUrl === 'string' &&
    envUrl.trim().length > 0 &&
    !envUrl.includes('exptnponzfjfrqfpcpkz') // Guard against stale typo if stored in AI Studio secrets
  ) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  return DEFAULT_SUPABASE_URL;
};

/**
 * Resolves the Supabase anonymous/publishable key.
 * Checks import.meta.env.VITE_SUPABASE_ANON_KEY first,
 * then checks localStorage for a user-provided runtime key.
 */
export const getSupabaseAnonKey = (): { key: string; source: 'env' | 'local' | 'none' } => {
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (
    typeof envKey === 'string' &&
    envKey.trim().length > 0 &&
    envKey !== 'your-supabase-anon-key-here'
  ) {
    return { key: envKey.trim(), source: 'env' };
  }

  // Runtime user-provided key stored in browser localStorage
  try {
    const localKey = localStorage.getItem('clinicos_supabase_anon_key');
    if (localKey && localKey.trim().length > 0) {
      return { key: localKey.trim(), source: 'local' };
    }
  } catch {
    // Graceful fallback if localStorage is blocked
  }

  return { key: '', source: 'none' };
};

/**
 * Masks a key for safe display (e.g., "eyJh...89xQ")
 */
export const maskApiKey = (key: string): string => {
  if (!key || key.length < 8) return 'None';
  return `${key.substring(0, 6)}...${key.substring(key.length - 4)}`;
};

/**
 * Inspects current Supabase configuration status without exposing raw credentials.
 */
export const getSupabaseConfigStatus = (): SupabaseConfigStatus => {
  const url = getSupabaseUrl();
  const { key, source } = getSupabaseAnonKey();
  const isConfigured = Boolean(url && key && key.length > 10);

  return {
    url,
    hasAnonKey: Boolean(key && key.length > 0),
    keySource: source,
    isConfigured,
    maskedKey: key ? maskApiKey(key) : undefined,
  };
};

/**
 * Singleton Supabase Client instance.
 * Initialized using createClient(url, publishableKey).
 */
let supabaseClientInstance: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  const config = getSupabaseConfigStatus();
  if (!config.isConfigured) {
    return null;
  }

  if (!supabaseClientInstance) {
    const { key } = getSupabaseAnonKey();
    supabaseClientInstance = createClient(config.url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }

  return supabaseClientInstance;
};

/**
 * Reinitializes or resets the client (e.g. when an API key is updated).
 */
export const resetSupabaseClient = (): void => {
  supabaseClientInstance = null;
};

/**
 * Performs Supabase connectivity verification.
 *
 * Requirements:
 * 1. Verifies connection to the active Supabase Project URL (${SUPABASE_URL}/auth/v1/health).
 * 2. Uses @supabase/supabase-js client initialization in the browser.
 * 3. Sends authenticated request via server proxy endpoint or direct browser fetch.
 * 4. Strictly protects credentials and never queries patient tables.
 */
export const verifySupabaseConnection = async (): Promise<SupabaseConnectionResult> => {
  const url = getSupabaseUrl();
  const { key } = getSupabaseAnonKey();
  const timestamp = new Date().toLocaleTimeString();
  const targetEndpoint = `${url}/auth/v1/health`;
  const serverProxyEndpoint = '/api/supabase-health';

  // Missing credential handling
  if (!key || key === 'your-supabase-anon-key-here' || key === 'your-supabase-publishable-key-here') {
    return {
      success: false,
      errorCategory: 'MISSING_KEY',
      message: 'Supabase publishable key is not configured.',
      diagnosticDetails: 'Please enter your public anon key in the Settings panel or configure VITE_SUPABASE_ANON_KEY.',
      timestamp,
      endpoint: targetEndpoint,
      headersTransmitted: ['Accept: application/json (apikey omitted)'],
      clientInitialized: false,
    };
  }

  // 1. Verify @supabase/supabase-js client initialization directly in the browser
  let clientInitialized = false;
  try {
    const client = getSupabaseClient();
    clientInitialized = client !== null;
  } catch {
    clientInitialized = false;
  }

  const startTime = performance.now();
  const controller = new AbortController();
  const timeoutMs = 8000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const masked = maskApiKey(key);
  const headersTransmitted = [
    `apikey: [configured: ${masked}]`,
    `Authorization: Bearer [configured: ${masked}]`,
    'Accept: application/json',
  ];

  // Try server-side verification endpoint first (/api/supabase-health)
  try {
    const response = await fetch(serverProxyEndpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'x-supabase-key': key,
      },
      signal: controller.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      if (data && typeof data.success === 'boolean') {
        clearTimeout(timeoutId);
        return {
          success: data.success,
          statusCode: data.statusCode || response.status,
          statusText: data.statusText || response.statusText,
          errorCategory: data.errorCategory || (data.success ? 'NONE' : 'SERVER_ERROR'),
          message: data.message || `Server responded with HTTP ${response.status}`,
          diagnosticDetails: data.diagnosticDetails || `Response from server endpoint ${serverProxyEndpoint}`,
          latencyMs: data.latencyMs || Math.round(performance.now() - startTime),
          timestamp: data.timestamp || timestamp,
          endpoint: data.endpoint || targetEndpoint,
          headersTransmitted: data.headersTransmitted || headersTransmitted,
          responsePreview: data.responsePreview,
          clientInitialized,
        };
      }
    }
  } catch {
    // Proceed to direct browser fetch if server proxy is unavailable
  }

  // Direct browser-to-Supabase fetch fallback
  try {
    const response = await fetch(targetEndpoint, {
      method: 'GET',
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const latencyMs = Math.round(performance.now() - startTime);
    const contentType = response.headers.get('content-type') || '';
    const rawText = await response.text();

    let parsedJson: any = null;
    if (contentType.includes('application/json')) {
      try {
        parsedJson = JSON.parse(rawText);
      } catch {
        // rawText was not valid JSON
      }
    }

    const responsePreview = rawText ? rawText.slice(0, 300) : undefined;

    // Upstream Success (HTTP 2xx)
    if (response.ok) {
      const serviceName = parsedJson?.name || 'GoTrue Auth';
      const serviceVersion = parsedJson?.version ? ` v${parsedJson.version}` : '';
      return {
        success: true,
        statusCode: response.status,
        statusText: response.statusText || 'OK',
        errorCategory: 'NONE',
        message: `Successfully connected to Supabase endpoint (HTTP ${response.status} OK).`,
        diagnosticDetails: `Active service: ${serviceName}${serviceVersion}. Verified in ${latencyMs}ms.`,
        latencyMs,
        timestamp,
        endpoint: targetEndpoint,
        headersTransmitted,
        responsePreview,
        clientInitialized,
      };
    }

    // Upstream 401 / 403 Unauthorized
    if (response.status === 401 || response.status === 403) {
      const serverMsg = parsedJson?.message || parsedJson?.error || rawText || 'Invalid API key';
      return {
        success: false,
        statusCode: response.status,
        statusText: response.statusText || 'Unauthorized',
        errorCategory: 'AUTH_ERROR',
        message: `Authentication error (HTTP ${response.status}): Supabase gateway rejected the publishable key.`,
        diagnosticDetails: `Server response: "${serverMsg}". Check that your publishable key matches the public anon key from your Supabase Dashboard under Project Settings > API.`,
        latencyMs,
        timestamp,
        endpoint: targetEndpoint,
        headersTransmitted,
        responsePreview,
        clientInitialized,
      };
    }

    // Upstream 404
    if (response.status === 404) {
      return {
        success: false,
        statusCode: 404,
        statusText: 'Not Found',
        errorCategory: 'NOT_FOUND',
        message: `Endpoint not found (HTTP 404) at ${targetEndpoint}.`,
        diagnosticDetails: 'Verify that the configured Supabase Project URL is active and correctly formatted.',
        latencyMs,
        timestamp,
        endpoint: targetEndpoint,
        headersTransmitted,
        responsePreview,
        clientInitialized,
      };
    }

    // Upstream 5xx or other status
    return {
      success: false,
      statusCode: response.status,
      statusText: response.statusText || 'Server Error',
      errorCategory: 'SERVER_ERROR',
      message: `Supabase server returned HTTP ${response.status} ${response.statusText}.`,
      diagnosticDetails: `Response preview: ${responsePreview || 'No response body'}`,
      latencyMs,
      timestamp,
      endpoint: targetEndpoint,
      headersTransmitted,
      responsePreview,
      clientInitialized,
    };
  } catch (error: any) {
    clearTimeout(timeoutId);
    const latencyMs = Math.round(performance.now() - startTime);

    if (error.name === 'AbortError') {
      return {
        success: false,
        statusCode: 408,
        statusText: 'Request Timeout',
        errorCategory: 'TIMEOUT',
        message: `Connection request timed out after ${timeoutMs}ms.`,
        diagnosticDetails: `Connection attempt to ${targetEndpoint} did not receive a response within ${timeoutMs / 1000} seconds.`,
        latencyMs,
        timestamp,
        endpoint: targetEndpoint,
        headersTransmitted,
        clientInitialized,
      };
    }

    const errorMsg = error?.message || 'Failed to fetch';
    const isFetchFailure = error instanceof TypeError || errorMsg.includes('Failed to fetch') || errorMsg.includes('NetworkError');

    return {
      success: false,
      errorCategory: isFetchFailure ? 'CORS_OR_NETWORK' : 'UNKNOWN_ERROR',
      message: `Connection failed: ${errorMsg}`,
      diagnosticDetails: isFetchFailure
        ? `Request to ${targetEndpoint} was blocked or unable to reach the host.`
        : `Unexpected exception: ${errorMsg}`,
      latencyMs,
      timestamp,
      endpoint: targetEndpoint,
      headersTransmitted,
      clientInitialized,
    };
  }
};
