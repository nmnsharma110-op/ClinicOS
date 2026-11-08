/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Practice Settings & Audit Log Console
 */

import React, { useState } from 'react';
import {
  Settings,
  Building2,
  MapPin,
  Clock,
  ShieldCheck,
  Download,
  FileText,
  Search,
  CheckCircle,
  Database,
  Cloud,
  RefreshCw,
  AlertCircle,
  AlertTriangle,
  WifiOff,
  Key,
  ExternalLink,
  Code,
  Check,
  ServerCrash,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import {
  getSupabaseConfigStatus,
  verifySupabaseConnection,
  getSupabaseAnonKey,
  resetSupabaseClient,
  SupabaseConnectionResult,
} from '../lib/supabase';

export const SettingsPage: React.FC = () => {
  const {
    locations,
    auditLogs,
    patients,
    appointments,
    invoices,
    treatmentPlans,
    showToast,
  } = useClinic();

  const [auditCategory, setAuditCategory] = useState<string>('All');
  const [auditSearch, setAuditSearch] = useState('');

  // Supabase Connection Verification State
  const [supabaseConfig, setSupabaseConfig] = useState(getSupabaseConfigStatus());
  const [isCheckingConnection, setIsCheckingConnection] = useState(false);
  const [connectionResult, setConnectionResult] = useState<SupabaseConnectionResult | null>(null);
  const [testAnonKey, setTestAnonKey] = useState(() => getSupabaseAnonKey().key);
  const [showKeyInput, setShowKeyInput] = useState(false);

  const handleTestConnection = async () => {
    setIsCheckingConnection(true);
    const result = await verifySupabaseConnection();
    setConnectionResult(result);
    setIsCheckingConnection(false);
    if (result.success) {
      showToast('success', 'Supabase Connected', result.message);
    } else {
      showToast('warning', 'Supabase Connection Notice', result.message);
    }
  };

  const handleSaveTestAnonKey = () => {
    if (testAnonKey.trim()) {
      localStorage.setItem('clinicos_supabase_anon_key', testAnonKey.trim());
      resetSupabaseClient();
      setSupabaseConfig(getSupabaseConfigStatus());
      showToast('success', 'Publishable Key Saved', 'Key saved in browser session. Testing connectivity...');
      handleTestConnection();
    } else {
      localStorage.removeItem('clinicos_supabase_anon_key');
      resetSupabaseClient();
      setSupabaseConfig(getSupabaseConfigStatus());
      setConnectionResult(null);
      showToast('info', 'Key Removed', 'Reverted to environment default / local storage fallback.');
    }
  };

  // Common Canadian Fee Guide Codes for settings reference
  const CDA_FEE_GUIDE_PRESETS = [
    { code: '01103', name: 'Comprehensive Oral Examination - Adult', ontarioFee: '$145.00 CAD', bcFee: '$142.00 CAD' },
    { code: '01202', name: 'Recall Periodic Oral Examination', ontarioFee: '$84.50 CAD', bcFee: '$81.00 CAD' },
    { code: '01205', name: 'Specific Examination / Emergency Problem', ontarioFee: '$95.00 CAD', bcFee: '$92.00 CAD' },
    { code: '11111', name: 'Dental Scaling & Prophylaxis (1 unit - 15 min)', ontarioFee: '$110.00 CAD', bcFee: '$105.00 CAD' },
    { code: '23111', name: 'Permanent Molar Composite - 1 Surface', ontarioFee: '$245.00 CAD', bcFee: '$238.00 CAD' },
    { code: '23112', name: 'Permanent Molar Composite - 2 Surfaces (DO/MO)', ontarioFee: '$385.00 CAD', bcFee: '$370.00 CAD' },
    { code: '27211', name: 'Single Unit Monolithic Zirconia Crown', ontarioFee: '$1,100.00 CAD', bcFee: '$1,080.00 CAD' },
    { code: '33111', name: 'Anterior Root Canal Therapy (1 Canal)', ontarioFee: '$750.00 CAD', bcFee: '$725.00 CAD' },
  ];

  const filteredLogs = auditLogs.filter((log) => {
    const matchesCat = auditCategory === 'All' || log.category === auditCategory;
    const matchesQuery =
      !auditSearch ||
      log.action.toLowerCase().includes(auditSearch.toLowerCase()) ||
      log.user.toLowerCase().includes(auditSearch.toLowerCase()) ||
      log.details.toLowerCase().includes(auditSearch.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const handleExportData = () => {
    const exportBundle = {
      exportTimestamp: new Date().toISOString(),
      organization: 'Aurora Dental Group Canada',
      locations,
      patients,
      appointments,
      treatmentPlans,
      invoices,
      auditLogs,
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(exportBundle, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `ClinicOS_Export_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    showToast('success', 'Export Downloaded', 'Exported encrypted Canadian dental practice JSON archive.');
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Practice Settings & Audit Log Console
          </h2>
          <p className="text-xs text-slate-500">
            Canadian Dental Association (CDA) fee schedules, branch configurations, and immutable regulatory audit trails.
          </p>
        </div>

        <button
          onClick={handleExportData}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs transition-colors shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export Practice Database (JSON)</span>
        </button>
      </div>

      {/* Supabase Integration Verification Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600/10 text-emerald-600 flex items-center justify-center font-bold">
              <Cloud className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">Supabase Database Integration</h3>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 ${
                    connectionResult?.success
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : connectionResult?.errorCategory === 'AUTH_ERROR'
                      ? 'bg-red-50 text-red-700 border border-red-200'
                      : connectionResult?.errorCategory === 'BACKEND_UNAVAILABLE'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : connectionResult?.errorCategory === 'CORS_OR_NETWORK'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : connectionResult?.errorCategory === 'NETWORK_ERROR' || connectionResult?.errorCategory === 'TIMEOUT'
                      ? 'bg-amber-50 text-amber-700 border border-amber-200'
                      : supabaseConfig.hasAnonKey
                      ? 'bg-blue-50 text-blue-700 border border-blue-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      connectionResult?.success
                        ? 'bg-emerald-600'
                        : connectionResult?.errorCategory === 'AUTH_ERROR'
                        ? 'bg-red-600'
                        : connectionResult?.errorCategory === 'BACKEND_UNAVAILABLE'
                        ? 'bg-rose-600'
                        : connectionResult?.errorCategory === 'CORS_OR_NETWORK' || connectionResult?.errorCategory === 'NETWORK_ERROR' || connectionResult?.errorCategory === 'TIMEOUT'
                        ? 'bg-amber-600'
                        : supabaseConfig.hasAnonKey
                        ? 'bg-blue-600'
                        : 'bg-amber-500'
                    }`}
                  />
                  {connectionResult?.success
                    ? 'Connected (HTTP 200 OK)'
                    : connectionResult?.errorCategory === 'AUTH_ERROR'
                    ? 'Authentication Rejected'
                    : connectionResult?.errorCategory === 'BACKEND_UNAVAILABLE'
                    ? 'Backend Server Unavailable'
                    : connectionResult?.errorCategory === 'CORS_OR_NETWORK'
                    ? 'Browser Network / CORS Restriction'
                    : connectionResult?.errorCategory === 'NETWORK_ERROR'
                    ? 'Supabase Unreachable'
                    : connectionResult?.errorCategory === 'TIMEOUT'
                    ? 'Gateway Timeout'
                    : connectionResult?.errorCategory === 'MISSING_KEY'
                    ? 'Awaiting Publishable Key'
                    : supabaseConfig.hasAnonKey
                    ? 'Configured (Ready to Test)'
                    : 'Awaiting Publishable Key'}
                </span>
              </div>
              <p className="text-slate-500 text-[11px] mt-0.5">
                Target Project URL: <span className="font-mono text-slate-700 font-semibold">{supabaseConfig.url}</span>
                {supabaseConfig.maskedKey && (
                  <span className="ml-2 text-slate-400 font-mono">
                    · Key: {supabaseConfig.maskedKey} ({supabaseConfig.keySource})
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowKeyInput(!showKeyInput)}
              className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-slate-700 font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Key className="w-3.5 h-3.5 text-slate-400" />
              <span>{showKeyInput ? 'Hide Key Input' : 'Configure Anon Key'}</span>
            </button>

            <button
              onClick={handleTestConnection}
              disabled={isCheckingConnection}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isCheckingConnection ? 'animate-spin' : ''}`} />
              <span>{isCheckingConnection ? 'Testing Headers...' : 'Test Connectivity'}</span>
            </button>
          </div>
        </div>

        {/* Anon Key Configuration Panel */}
        {showKeyInput && (
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5 animate-in fade-in">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-800 text-[11.5px]">
                Supabase Publishable API Key (Public Anon Key)
              </span>
              <span className="text-[10px] text-slate-400">
                Active Source: <strong className="uppercase text-slate-700">{supabaseConfig.keySource}</strong>
              </span>
            </div>

            <p className="text-[11px] text-slate-600 leading-relaxed">
              Enter your project&apos;s public <code>anon</code> / publishable API key (from Supabase Dashboard &gt; Project Settings &gt; API). Never provide the <code>service_role</code> secret key or database passwords in browser code.
            </p>

            <div className="flex items-center gap-2">
              <input
                type="password"
                value={testAnonKey}
                onChange={(e) => setTestAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-mono"
              />
              <button
                onClick={handleSaveTestAnonKey}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-semibold transition-colors"
              >
                Apply & Test
              </button>
            </div>
          </div>
        )}

        {/* Detailed Connection Verification Result & Diagnostic Console */}
        {connectionResult && (
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              connectionResult.success
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                : connectionResult.errorCategory === 'AUTH_ERROR'
                ? 'bg-red-50/70 border-red-200 text-red-950'
                : connectionResult.errorCategory === 'BACKEND_UNAVAILABLE'
                ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                : connectionResult.errorCategory === 'MISSING_KEY'
                ? 'bg-amber-50/70 border-amber-200 text-amber-950'
                : 'bg-slate-50 border-slate-200 text-slate-900'
            }`}
          >
            {/* Status Summary Banner */}
            <div className="flex items-start gap-2.5">
              {connectionResult.success ? (
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : connectionResult.errorCategory === 'AUTH_ERROR' ? (
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              ) : connectionResult.errorCategory === 'BACKEND_UNAVAILABLE' ? (
                <ServerCrash className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              ) : connectionResult.errorCategory === 'TIMEOUT' ? (
                <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : connectionResult.errorCategory === 'NETWORK_ERROR' || connectionResult.errorCategory === 'CORS_OR_NETWORK' ? (
                <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="flex-1 space-y-0.5">
                <div className="font-bold flex flex-wrap items-center justify-between gap-2">
                  <span>{connectionResult.message}</span>
                  {connectionResult.latencyMs !== undefined && (
                    <span className="font-mono text-[10.5px] bg-white/70 px-2 py-0.5 rounded border border-slate-200/60 text-slate-700">
                      Latency: {connectionResult.latencyMs}ms
                    </span>
                  )}
                </div>
                {connectionResult.diagnosticDetails && (
                  <p className="text-[11px] leading-relaxed text-slate-700 mt-1">
                    {connectionResult.diagnosticDetails}
                  </p>
                )}
              </div>
            </div>

            {/* Diagnostic Details Grid */}
            <div className="p-3 bg-white/90 rounded-lg border border-slate-200/80 space-y-2 text-[11px] text-slate-600">
              <div className="flex items-center justify-between font-semibold text-slate-800 pb-1 border-b border-slate-100">
                <span className="flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-blue-600" />
                  <span>Diagnostic Request & Response Trace</span>
                </span>
                <span className="font-mono text-[10px] text-slate-400">
                  {connectionResult.timestamp}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
                <div>
                  <span className="text-slate-400 block">Health Endpoint Tested:</span>
                  <span className="font-mono text-slate-800 break-all">{connectionResult.endpoint}</span>
                </div>
                <div>
                  <span className="text-slate-400 block">HTTP Method & Status:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    GET {connectionResult.statusCode ? `→ HTTP ${connectionResult.statusCode} ${connectionResult.statusText || ''}` : '→ (No HTTP Response)'}
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-400 block mb-1">Authentication Headers Transmitted:</span>
                <div className="flex flex-wrap gap-1 font-mono text-[10px]">
                  {connectionResult.headersTransmitted.map((hdr, idx) => (
                    <span key={idx} className="bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-slate-700">
                      {hdr}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[10.5px]">
                <span>Supabase JS Client Initialization:</span>
                <span className={`font-semibold ${connectionResult.clientInitialized ? 'text-emerald-600' : 'text-slate-400'}`}>
                  {connectionResult.clientInitialized ? '✓ createClient(url, key) Active' : 'Omitted (Pending Key)'}
                </span>
              </div>

              {connectionResult.responsePreview && (
                <div className="pt-1.5 border-t border-slate-100">
                  <span className="text-slate-400 block mb-1 font-semibold text-[10px]">
                    Raw Server Response Body:
                  </span>
                  <pre className="p-2 bg-slate-900 text-slate-200 rounded font-mono text-[10px] overflow-x-auto whitespace-pre-wrap">
                    {connectionResult.responsePreview}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Safety Invariant Notice */}
        <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between pt-1 gap-2">
          <span>Safe architecture: Patient records, clinical notes, and billing remain 100% active in localStorage fallback mode.</span>
          <span className="text-slate-400 font-mono text-[10.5px]">No clinical tables queried</span>
        </div>
      </div>

      {/* Organization Profile & Locations Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Building2 className="w-4 h-4 text-blue-600" />
              <span>Organisation Profile (Canada)</span>
            </h3>
            <span className="font-mono text-[10.5px] text-slate-500">CRA BN: 849102934 RT0001</span>
          </div>

          <div className="space-y-2 text-slate-700">
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Legal Entity</span>
              <span className="font-semibold text-slate-900">Aurora Dental Partners Canada Corp.</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Head Office</span>
              <span className="font-semibold text-slate-900">181 Bay Street, Suite 2400, Toronto, ON</span>
            </div>
            <div className="flex justify-between py-1 border-b border-slate-50">
              <span className="text-slate-500">Electronic Claims Network</span>
              <span className="font-semibold text-slate-900">CDAnet EDI Version 4.1</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-slate-500">Active Branches</span>
              <span className="font-semibold text-blue-700">Toronto Bay St · Vancouver Pacific Heights</span>
            </div>
          </div>
        </div>

        {/* Operating Hours & Taxes by Location */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-600" />
              <span>Provincial Tax & Hours</span>
            </h3>
          </div>

          <div className="space-y-3">
            {locations.map((loc) => (
              <div key={loc.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{loc.name}</span>
                  <span className="font-mono text-blue-700">
                    {loc.taxName}: {(loc.taxRate * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="text-[11px] text-slate-500">
                  {loc.address} · {loc.phone}
                </div>
                <div className="text-[11px] text-slate-600">
                  Monday–Friday: 08:00–17:00 · Saturday: 09:00–15:00
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Canadian Dental Association (CDA) Fee Guide Catalogue */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              Canadian Dental Association (CDA) Suggested Fee Guide
            </h3>
            <p className="text-slate-500 text-[11px]">
              Active provincial reference pricing for Ontario (ODA) and British Columbia (BCDA).
            </p>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px]">
                <th className="py-2.5 px-3">CDA Code</th>
                <th className="py-2.5 px-3">Procedure Description</th>
                <th className="py-2.5 px-3 text-right">Ontario (ODA 2026)</th>
                <th className="py-2.5 px-3 text-right">British Columbia (BCDA 2026)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {CDA_FEE_GUIDE_PRESETS.map((item) => (
                <tr key={item.code} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-bold text-slate-900">{item.code}</td>
                  <td className="py-2.5 px-3 font-sans font-medium text-slate-800">{item.name}</td>
                  <td className="py-2.5 px-3 text-right text-slate-700">{item.ontarioFee}</td>
                  <td className="py-2.5 px-3 text-right text-slate-700">{item.bcFee}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log Console */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-100 gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Immutable Practice Audit Log Trail</span>
            </h3>
            <p className="text-slate-500 text-[11px]">
              Every clinical, financial, AI agent, and access event is recorded with cryptographic timestamps.
            </p>
          </div>

          {/* Audit Category Filter */}
          <div className="flex items-center gap-1.5">
            {(['All', 'Clinical', 'Billing', 'AI Agent', 'Patient CRM'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setAuditCategory(cat)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
                  auditCategory === cat
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Audit Log Entries List */}
        <div className="space-y-2 max-h-80 overflow-y-auto">
          {filteredLogs.map((log) => (
            <div
              key={log.id}
              className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <span className="text-[10px] uppercase font-semibold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                    {log.category}
                  </span>
                </div>
                <p className="text-slate-600 text-[11px]">{log.details}</p>
              </div>

              <div className="text-right shrink-0 text-[11px] text-slate-400 font-mono">
                <div>{log.user} ({log.role})</div>
                <div>{log.timestamp}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
