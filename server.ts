/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Full-Stack Server
 *
 * Runs Express with Vite middleware in development, and serves static build in production.
 * Provides server-side proxy route for Supabase connectivity verification to avoid browser CORS issues.
 */

import express from 'express';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json());

// Target project URL from ClinicOS architecture specification
const DEFAULT_SUPABASE_URL = 'https://exptnponzfjjrqfpcpkz.supabase.co';

/**
 * Helper to mask sensitive keys for safe diagnostic logging (e.g., "eyJh...89xQ")
 */
function maskKey(key: string): string {
  if (!key || key.length < 8) return 'None';
  return `${key.substring(0, 6)}...${key.substring(key.length - 4)}`;
}

// Explicit middleware ensuring all /api requests have JSON content type
app.use('/api', (_req: Request, res: Response, next) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-ClinicOS-API', 'active');
  next();
});

/**
 * Server-side endpoint: GET /api/supabase-health
 *
 * Requirements:
 * 1. Reads SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY from server environment variables.
 * 2. Sends GET request to ${SUPABASE_URL}/auth/v1/health from Node.js (bypasses browser CORS).
 * 3. Includes apikey header, Authorization Bearer header, and Accept: application/json.
 * 4. Applies a 6000ms timeout via AbortController.
 * 5. Returns upstream HTTP status code and clean diagnostic message.
 * 6. Never returns raw secret or publishable credentials.
 * 7. Never queries patient records or arbitrary database tables.
 * 8. Only connects to the configured Supabase project URL (prevents arbitrary URL proxying).
 * 9. Returns application/json always. Uses proxy-safe HTTP statuses to prevent Nginx from intercepting with HTML warmup pages.
 */
app.get('/api/supabase-health', async (req: Request, res: Response) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-ClinicOS-API', 'active');

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    (process.env.VITE_SUPABASE_URL && !process.env.VITE_SUPABASE_URL.includes('exptnponzfjfrqfpcpkz') ? process.env.VITE_SUPABASE_URL : '') ||
    DEFAULT_SUPABASE_URL
  ).trim().replace(/\/+$/, '');

  // Check server environment secrets first, then allow optional header fallback for UI runtime testing
  const clientKeyHeader = typeof req.headers['x-supabase-key'] === 'string' ? req.headers['x-supabase-key'].trim() : '';

  const publishableKey = (
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    clientKeyHeader ||
    ''
  ).trim();

  const timestamp = new Date().toLocaleTimeString();
  const targetEndpoint = `${supabaseUrl}/auth/v1/health`;

  // Missing credential handling
  if (!publishableKey || publishableKey === 'your-supabase-publishable-key-here' || publishableKey === 'your-supabase-anon-key-here') {
    return res.status(200).json({
      success: false,
      statusCode: 400,
      statusText: 'Bad Request',
      errorCategory: 'MISSING_KEY',
      message: 'SUPABASE_PUBLISHABLE_KEY is not configured on the server runtime.',
      diagnosticDetails:
        'The server is ready to perform server-side health checks, but SUPABASE_PUBLISHABLE_KEY is missing. Configure SUPABASE_PUBLISHABLE_KEY in Google AI Studio Secrets or enter a publishable key in the Settings panel.',
      timestamp,
      endpoint: targetEndpoint,
      requestOrigin: 'server-side (Node.js)',
      headersTransmitted: ['Accept: application/json (apikey omitted)'],
    });
  }

  const startTime = performance.now();
  const controller = new AbortController();
  const timeoutMs = 6000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const masked = maskKey(publishableKey);
  const headersTransmitted = [
    `apikey: [configured: ${masked}]`,
    `Authorization: Bearer [configured: ${masked}]`,
    'Accept: application/json',
  ];

  try {
    const upstreamResponse = await fetch(targetEndpoint, {
      method: 'GET',
      headers: {
        apikey: publishableKey,
        Authorization: `Bearer ${publishableKey}`,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const latencyMs = Math.round(performance.now() - startTime);
    const rawText = await upstreamResponse.text();

    let parsedJson: any = null;
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      // not JSON
    }

    const responsePreview = rawText ? rawText.substring(0, 300) : undefined;

    // Upstream Success (HTTP 2xx)
    if (upstreamResponse.ok) {
      const serviceName = parsedJson?.name || 'GoTrue Auth';
      const serviceVersion = parsedJson?.version ? ` v${parsedJson.version}` : '';
      return res.status(200).json({
        success: true,
        statusCode: upstreamResponse.status,
        statusText: upstreamResponse.statusText || 'OK',
        errorCategory: 'NONE',
        message: `Successfully connected to Supabase endpoint via Node.js server (HTTP ${upstreamResponse.status} OK).`,
        diagnosticDetails: `Active service: ${serviceName}${serviceVersion}. Upstream server verified without browser CORS restriction in ${latencyMs}ms.`,
        latencyMs,
        timestamp,
        endpoint: targetEndpoint,
        requestOrigin: 'server-side (Node.js runtime)',
        headersTransmitted,
        responsePreview,
      });
    }

    // Upstream 401 / 403 Unauthorized (Return safe HTTP status so reverse proxies do not intercept with HTML)
    if (upstreamResponse.status === 401 || upstreamResponse.status === 403) {
      const serverMsg = parsedJson?.message || parsedJson?.error || rawText || 'Invalid API key';
      return res.status(200).json({
        success: false,
        statusCode: upstreamResponse.status,
        statusText: upstreamResponse.statusText || 'Unauthorized',
        errorCategory: 'AUTH_ERROR',
        message: `Authentication error (HTTP ${upstreamResponse.status}): Supabase gateway rejected the publishable key.`,
        diagnosticDetails: `Server response: "${serverMsg}". Verify that SUPABASE_PUBLISHABLE_KEY matches the public anon key from your Supabase Dashboard under Project Settings > API.`,
        latencyMs,
        timestamp,
        endpoint: targetEndpoint,
        requestOrigin: 'server-side (Node.js runtime)',
        headersTransmitted,
        responsePreview,
      });
    }

    // Upstream 404
    if (upstreamResponse.status === 404) {
      return res.status(200).json({
        success: false,
        statusCode: 404,
        statusText: 'Not Found',
        errorCategory: 'NOT_FOUND',
        message: `Endpoint not found (HTTP 404) at ${targetEndpoint}.`,
        diagnosticDetails: `Confirm that SUPABASE_URL points to an active Supabase project URL.`,
        latencyMs,
        timestamp,
        endpoint: targetEndpoint,
        requestOrigin: 'server-side (Node.js runtime)',
        headersTransmitted,
        responsePreview,
      });
    }

    // Upstream 5xx or other status
    return res.status(200).json({
      success: false,
      statusCode: upstreamResponse.status,
      statusText: upstreamResponse.statusText || 'Server Error',
      errorCategory: 'SERVER_ERROR',
      message: `Supabase server error (HTTP ${upstreamResponse.status} ${upstreamResponse.statusText}).`,
      diagnosticDetails: `The Supabase project backend may be paused or restarting. Check your Supabase project status dashboard.`,
      latencyMs,
      timestamp,
      endpoint: targetEndpoint,
      requestOrigin: 'server-side (Node.js runtime)',
      headersTransmitted,
      responsePreview,
    });
  } catch (error: any) {
    clearTimeout(timeoutId);
    const latencyMs = Math.round(performance.now() - startTime);

    if (error.name === 'AbortError') {
      return res.status(200).json({
        success: false,
        statusCode: 504,
        statusText: 'Gateway Timeout',
        errorCategory: 'TIMEOUT',
        message: `Connection timed out after ${timeoutMs}ms.`,
        diagnosticDetails: `The server-side request to ${targetEndpoint} did not receive a response within ${timeoutMs / 1000} seconds. The project may be dormant or paused.`,
        latencyMs,
        timestamp,
        endpoint: targetEndpoint,
        requestOrigin: 'server-side (Node.js runtime)',
        headersTransmitted,
      });
    }

    const cause = error?.cause;
    const causeCode = cause?.code || '';
    const causeMsg = cause?.message || error?.message || 'FetchError';
    const isDnsError = causeCode === 'ENOTFOUND' || causeCode === 'EAI_AGAIN' || causeMsg.includes('ENOTFOUND');

    let hostname = 'supabase.co';
    try {
      hostname = new URL(supabaseUrl).hostname;
    } catch {
      // keep fallback
    }

    return res.status(200).json({
      success: false,
      statusCode: 502,
      statusText: 'Bad Gateway',
      errorCategory: 'NETWORK_ERROR',
      message: isDnsError
        ? `DNS lookup failed for ${hostname} (${causeCode || 'ENOTFOUND'})`
        : `Server network error: ${causeMsg}`,
      diagnosticDetails: isDnsError
        ? `The server-side Node.js environment cannot resolve "${hostname}" (${causeCode || 'ENOTFOUND'}). The AI Studio preview container environment has outbound DNS/network restrictions. When deployed or when outbound internet is provisioned, this endpoint verifies connectivity seamlessly.`
        : `Underlying error: ${causeMsg} (${causeCode || 'NetworkError'}). Verify outbound network connectivity from the server runtime to ${supabaseUrl}.`,
      latencyMs,
      timestamp,
      endpoint: targetEndpoint,
      requestOrigin: 'server-side (Node.js runtime)',
      headersTransmitted,
    });
  }
});

// Catch-all for unknown /api/* routes: MUST return application/json 404 and NEVER fall through to HTML fallback
app.all('/api/*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    statusCode: 404,
    statusText: 'Not Found',
    errorCategory: 'NOT_FOUND',
    message: `API endpoint ${req.method} ${req.originalUrl} not found on ClinicOS backend.`,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Start the Express server
 */
async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClinicOS server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
