import React, { FormEvent, useCallback, useEffect, useState } from 'react';
import { getSupabaseClient, resetSupabaseClient } from '../../lib/supabase';

type Membership = {
  organisation_id: string;
  role: string;
  organisations: { id: string; name: string } | null;
};

type AuthUser = { id: string; email?: string };

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";
const buttonClass = "w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";

export const AuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [, setConfigVersion] = useState(0);
  const [publishableKey, setPublishableKey] = useState('');
  const supabase = getSupabaseClient();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [activeOrg, setActiveOrg] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [organisationName, setOrganisationName] = useState('');
  const [message, setMessage] = useState('');
  const [membershipError, setMembershipError] = useState('');
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [pendingConfirmation, setPendingConfirmation] = useState(false);

  const loadMemberships = useCallback(async (authUser: AuthUser) => {
    if (!supabase) return;
    setMembershipLoading(true);
    try {
      const { data, error } = await supabase
        .from('organisation_members')
        .select('organisation_id, role, organisations(id, name)')
        .eq('user_id', authUser.id);
      if (error) {
        setMembershipError(error.message || 'Unable to load clinic access.');
        return;
      }
      setMembershipError('');
      const rows = (data || []) as unknown as Membership[];
      setMemberships(rows);
      const selected = rows.length === 1 ? rows[0].organisation_id : rows.some(row => row.organisation_id === localStorage.getItem('clinicos_active_org')) ? localStorage.getItem('clinicos_active_org')! : '';
      if (selected) localStorage.setItem('clinicos_active_org', selected);
      else localStorage.removeItem('clinicos_active_org');
      setActiveOrg(selected);
    } catch (error) {
      setMembershipError(error instanceof Error ? error.message : 'Unable to load clinic access.');
    } finally {
      setMembershipLoading(false);
    }
  }, [supabase]);

  const acceptPendingInvitation = useCallback(async (authUser: AuthUser) => {
    if (!supabase || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const token = params.get('invite');
    if (!token) return;
    setBusy(true);
    setMessage('Accepting your clinic invitation…');
    try {
      const { error } = await supabase.rpc('accept_organisation_invitation', { p_token: token });
      if (error) throw error;
      params.delete('invite');
      const query = params.toString();
      window.history.replaceState({}, '', window.location.pathname + (query ? '?' + query : '') + window.location.hash);
      setMessage('Invitation accepted. Your clinic workspace is ready.');
      await loadMemberships(authUser);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not accept this invitation.');
    } finally {
      setBusy(false);
    }
  }, [supabase, loadMemberships]);

  useEffect(() => {
    if (activeOrg) localStorage.setItem('clinicos_active_org', activeOrg);
    else localStorage.removeItem('clinicos_active_org');
  }, [activeOrg]);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const current = data.session?.user as AuthUser | undefined;
      if (current) setMembershipLoading(true);
      setUser(current || null);
      if (current) {
        await acceptPendingInvitation(current);
        await loadMemberships(current);
      } else {
        setMembershipLoading(false);
      }
      if (mounted) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const current = session?.user as AuthUser | undefined;
      if (current) setMembershipLoading(true);
      setUser(current || null);
      if (current) {
        setTimeout(() => { if (mounted) void (async () => { await acceptPendingInvitation(current); await loadMemberships(current); })(); }, 0);
      } else {
        setMembershipLoading(false);
        setMemberships([]);
        setActiveOrg('');
        localStorage.removeItem('clinicos_active_org');
      }
    });
    return () => { mounted = false; listener.subscription.unsubscribe(); };
  }, [supabase, loadMemberships, acceptPendingInvitation]);

  const handleAuth = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { full_name: fullName.trim() },
            // Return confirmation links to the exact app origin (Codespaces preview or deployed app),
            // rather than Supabase's potentially stale default Site URL such as localhost:3000.
            emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
          },
        });
        if (error) throw error;
        // Supabase deliberately returns a masked signup response for an email that already
        // belongs to an account when email confirmations are enabled. An empty identities
        // array is the supported signal for this case.
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setPendingConfirmation(false);
          setMessage('An account with this email already exists. Please sign in instead, or use Forgot password if you cannot remember your password.');
          return;
        }
        if (!data.session) {
          setPendingConfirmation(true);
          setMessage('Check your email to confirm your account. Then return here and sign in.');
        } else {
          setMembershipLoading(true);
          setUser(data.user as AuthUser);
          if (data.user) {
            await supabase.from('profiles').upsert({
              id: data.user.id,
              full_name: fullName.trim(),
              email: data.user.email,
            });
            await acceptPendingInvitation(data.user as AuthUser);
            await loadMemberships(data.user as AuthUser);
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        setMembershipLoading(true);
        setUser(data.user as AuthUser);
        await acceptPendingInvitation(data.user as AuthUser);
        await loadMemberships(data.user as AuthUser);
      }
    } catch (error) {
      const authError = error as { message?: string; code?: string };
      const errorMessage = authError?.message || 'Unable to authenticate. Please try again.';
      if (
        mode === 'signin' &&
        (authError?.code === 'email_not_confirmed' || /email not confirmed/i.test(errorMessage))
      ) {
        setPendingConfirmation(true);
        setMessage('Your account exists, but its email is not confirmed yet. Use the button below to send a fresh confirmation link.');
      } else {
        setMessage(errorMessage);
      }
    } finally { setBusy(false); }
  };

  const sendPasswordReset = async () => {
    if (!supabase || !email.trim()) {
      setMessage('Enter your account email first, then choose Forgot password.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      });
      if (error) throw error;
      setMessage('If an account exists for this email, a password reset link has been sent. Check your inbox and spam folder.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not request a password reset.');
    } finally {
      setBusy(false);
    }
  };

  const resendConfirmation = async () => {
    if (!supabase || !email.trim()) return;
    setBusy(true);
    setMessage('');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) throw error;
      setMessage('A new confirmation email has been requested. Check your inbox and spam folder.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not resend the confirmation email.');
    } finally {
      setBusy(false);
    }
  };

  const createClinic = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !organisationName.trim()) return;
    setBusy(true); setMessage('');
    try {
      const { error } = await supabase.from('profiles').upsert({
        id: user!.id,
        full_name: fullName.trim() || undefined,
        email: user!.email,
      });
      if (error) throw error;
      const { error: createError } = await supabase.rpc('create_organisation', { p_name: organisationName.trim() });
      if (createError) throw createError;
      await loadMemberships(user!);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not create your clinic.');
    } finally { setBusy(false); }
  };

  if (!supabase) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const key = publishableKey.trim();
          if (!key) return;
          localStorage.setItem('clinicos_supabase_anon_key', key);
          resetSupabaseClient();
          setConfigVersion((version) => version + 1);
        }}
        className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"
      >
        <h1 className="text-xl font-bold text-slate-900">Connect ClinicOS to Supabase</h1>
        <p className="text-sm leading-6 text-slate-600">Enter your project's public publishable key. It will be saved only in this browser's local storage, not in GitHub or the source code.</p>
        <label className="block text-sm font-medium text-slate-700">
          Supabase publishable key
          <input
            type="password"
            autoComplete="off"
            value={publishableKey}
            onChange={(event) => setPublishableKey(event.target.value)}
            placeholder="sb_publishable_..."
            className={inputClass + " mt-1"}
            required
          />
        </label>
        <button type="submit" className={buttonClass}>Connect Supabase</button>
        <p className="text-xs leading-5 text-slate-400">Use the public publishable key (or legacy anon key) only. Never use a service-role or secret key.</p>
      </form>
    </div>
  );

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">Loading your secure workspace…</div>;

  // Do not briefly show the first-clinic setup screen while an authenticated
  // user's membership query is still in flight. That race looked like a real
  // missing-membership condition even when Supabase returned an existing row.
  if (user && membershipLoading) return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">Loading your clinic access…</div>;

  if (!user) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center"><div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-black text-white">C</div><h1 className="text-2xl font-bold tracking-tight text-slate-900">Welcome to ClinicOS</h1><p className="mt-2 text-sm text-slate-500">Your clinic, connected.</p></div>
        <form onSubmit={handleAuth} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
          <div className="flex rounded-xl bg-slate-100 p-1"><button type="button" onClick={() => { setMode('signin'); setMessage(''); }} className={`flex-1 rounded-lg py-2 text-sm font-semibold ${mode === 'signin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Sign in</button><button type="button" onClick={() => { setMode('signup'); setMessage(''); }} className={`flex-1 rounded-lg py-2 text-sm font-semibold ${mode === 'signup' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>Create account</button></div>
          {mode === 'signup' && <label className="block text-sm font-medium text-slate-700">Full name<input required className={inputClass + " mt-1"} value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name" /></label>}
          <label className="block text-sm font-medium text-slate-700">Work email<input required type="email" className={inputClass + " mt-1"} value={email} onChange={e => setEmail(e.target.value)} placeholder="you@clinic.com" /></label>
          <label className="block text-sm font-medium text-slate-700">Password<input required type="password" minLength={8} className={inputClass + " mt-1"} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 8 characters" /></label>
          {message && <div role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            <p>{message}</p>
            {mode === 'signup' && /already exists/i.test(message) && (
              <button type="button" onClick={() => { setMode('signin'); setMessage(''); setPendingConfirmation(false); }} className="mt-2 font-semibold text-indigo-700 underline">
                Go to sign in
              </button>
            )}
          </div>}
          {pendingConfirmation && (
            <button type="button" onClick={() => void resendConfirmation()} disabled={busy || !email.trim()} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">
              {busy ? 'Sending…' : 'Resend confirmation email'}
            </button>
          )}
          {mode === 'signin' && (
            <button type="button" onClick={() => void sendPasswordReset()} disabled={busy} className="w-full text-sm font-semibold text-indigo-700 hover:underline disabled:opacity-50">
              Forgot password?
            </button>
          )}
          <button disabled={busy} className={buttonClass}>{busy ? 'Please wait…' : mode === 'signin' ? 'Sign in to ClinicOS' : 'Create account'}</button>
          <p className="text-center text-xs leading-5 text-slate-400">Access is limited to authenticated clinic members. Staff accounts must be added to a clinic by an administrator.</p>
        </form>
      </div>
    </div>
  );

  if (membershipError) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Could not verify clinic access</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">{membershipError}</p>
        <button onClick={() => user && void loadMemberships(user)} className={buttonClass + " mt-5"}>Retry</button>
        <button onClick={() => void supabase.auth.signOut()} className="mt-3 w-full py-2 text-sm text-slate-500">Sign out</button>
      </div>
    </div>
  );

  if (memberships.length === 0) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <form onSubmit={createClinic} className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-xs font-bold uppercase tracking-widest text-indigo-600">Workspace setup</div><h1 className="text-2xl font-bold text-slate-900">Create your clinic</h1><p className="text-sm leading-6 text-slate-500">Your account is ready. Give your organisation a name to set up its private workspace.</p>
        <label className="block text-sm font-medium text-slate-700">Clinic or organisation name<input required className={inputClass + " mt-1"} value={organisationName} onChange={e => setOrganisationName(e.target.value)} placeholder="e.g. Northstar Dental Group" /></label>
        {message && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">{message}</p>}
        <button disabled={busy} className={buttonClass}>{busy ? 'Creating workspace…' : 'Create clinic workspace'}</button>
        <button type="button" onClick={() => void supabase.auth.signOut()} className="w-full py-2 text-sm text-slate-500 hover:text-slate-900">Sign out</button>
      </form>
    </div>
  );

  if (!activeOrg || memberships.length > 1) return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6"><div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm"><h1 className="text-xl font-bold text-slate-900">Choose your clinic</h1><p className="mt-2 text-sm text-slate-500">Your account has access to more than one workspace.</p><div className="mt-5 space-y-2">{memberships.map(m => <button key={m.organisation_id} onClick={() => { localStorage.setItem('clinicos_active_org', m.organisation_id); setActiveOrg(m.organisation_id); }} className="w-full rounded-xl border border-slate-200 p-4 text-left hover:border-indigo-400"><span className="block font-semibold text-slate-900">{m.organisations?.name || 'Clinic workspace'}</span><span className="mt-1 block text-xs capitalize text-slate-500">{m.role}</span></button>)}</div><button onClick={() => void supabase.auth.signOut()} className="mt-5 text-sm text-slate-500">Sign out</button></div></div>
  );

  return <>{children}</>;
};
