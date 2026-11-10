/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Staff Management & Practice Permissions
 */

import React, { useState } from 'react';
import { getSupabaseClient } from '../lib/supabase';
import {
  UserCheck,
  Shield,
  Clock,
  MapPin,
  Check,
  X,
  Stethoscope,
  KeyRound,
  FileCheck,
  Award,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { StaffRole } from '../types';

export const StaffPage: React.FC = () => {
  const { staffList, currentStaff, setCurrentStaffId, locations, showToast } = useClinic();
  const [roleFilter, setRoleFilter] = useState<'All' | StaffRole>('All');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'dentist' | 'receptionist' | 'staff' | 'admin'>('staff');
  const [inviteLink, setInviteLink] = useState('');
  const [inviteBusy, setInviteBusy] = useState(false);

  const filteredStaff = staffList.filter((s) => {
    return roleFilter === 'All' || s.role === roleFilter;
  });

  const createInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    const supabase = getSupabaseClient();
    const organisationId = localStorage.getItem('clinicos_active_org');
    if (!supabase || !organisationId || !inviteEmail.trim()) {
      showToast('error', 'Invitation unavailable', 'Your clinic workspace or Supabase connection is missing.');
      return;
    }
    setInviteBusy(true);
    setInviteLink('');
    try {
      const { data, error } = await supabase.rpc('create_organisation_invitation', {
        p_organisation_id: organisationId,
        p_email: inviteEmail.trim(),
        p_role: inviteRole,
      });
      if (error) throw error;
      const link = window.location.origin + window.location.pathname + '?invite=' + encodeURIComponent(data);
      setInviteLink(link);
      showToast('success', 'Invitation created', 'Share the secure link with the invited team member. It expires in 7 days.');
    } catch (error) {
      showToast('error', 'Could not create invitation', error instanceof Error ? error.message : 'Please try again.');
    } finally {
      setInviteBusy(false);
    }
  };

  const handleSwitchUser = (id: string, name: string) => {
    setCurrentStaffId(id);
    showToast('info', 'Switched Active User Context', `Now viewing ClinicOS as ${name}.`);
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Staff Management & Clinical Privileges
          </h2>
          <p className="text-xs text-slate-500">
            Canadian dental licensing verification, operatory rosters, and role-based permissions matrix.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-900">
          <KeyRound className="w-3.5 h-3.5 text-blue-600" />
          <span>Active Context: {currentStaff.name} ({currentStaff.role})</span>
        </div>
      </div>

      {/* Secure staff invitation */}
      <form onSubmit={createInvite} className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Invite a team member</h3>
          <p className="text-xs text-slate-500 mt-1">Create a one-time invitation link for this clinic. Only owners and administrators can issue invitations.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_180px_auto] gap-2">
          <input type="email" required value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="team.member@clinic.com" className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500" />
          <select value={inviteRole} onChange={e => setInviteRole(e.target.value as typeof inviteRole)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white">
            <option value="staff">Staff</option><option value="receptionist">Receptionist</option><option value="dentist">Dentist</option><option value="admin">Administrator</option>
          </select>
          <button disabled={inviteBusy} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{inviteBusy ? 'Creating…' : 'Create invite'}</button>
        </div>
        {inviteLink && <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
          <p className="text-xs font-semibold text-slate-700 mb-2">Share this link. It can be used once and expires in 7 days.</p>
          <div className="flex flex-col sm:flex-row gap-2"><input readOnly value={inviteLink} className="min-w-0 flex-1 rounded-md border border-slate-200 bg-white px-2 py-2 text-xs text-slate-600" /><button type="button" onClick={() => { void navigator.clipboard.writeText(inviteLink); showToast('success', 'Link copied', 'The invitation link is on your clipboard.'); }} className="rounded-md bg-indigo-600 px-3 py-2 text-xs font-semibold text-white">Copy link</button></div>
        </div>}
      </form>

      {/* Role Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {(
          [
            'All',
            'Dentist',
            'Hygienist',
            'Clinic Manager',
            'Receptionist',
            'Billing Administrator',
          ] as const
        ).map((r) => (
          <button
            key={r}
            onClick={() => setRoleFilter(r as any)}
            className={`px-3 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors ${
              roleFilter === r
                ? 'bg-slate-900 text-white font-semibold shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Staff Directory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredStaff.map((staff) => {
          const loc = locations.find((l) => l.id === staff.assignedLocationId);
          const isCurrentUser = currentStaff.id === staff.id;

          return (
            <div
              key={staff.id}
              className={`bg-white border rounded-xl p-5 shadow-xs transition-all flex flex-col justify-between space-y-4 ${
                isCurrentUser ? 'border-blue-500 ring-2 ring-blue-500/10' : 'border-slate-200'
              }`}
            >
              <div className="space-y-3">
                {/* Header row */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                      {staff.name.charAt(staff.name.indexOf('.') > -1 ? staff.name.indexOf('.') + 2 : 0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-xs">{staff.name}</h3>
                      <div className="text-[11px] text-slate-500">{staff.title}</div>
                    </div>
                  </div>

                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                    {staff.role}
                  </span>
                </div>

                {/* License & Location */}
                <div className="space-y-1.5 text-xs text-slate-600 pt-2 border-t border-slate-100">
                  {staff.licenseNumber && (
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-blue-700 font-semibold">
                      <Award className="w-3.5 h-3.5 text-blue-600" />
                      <span>{staff.licenseNumber}</span>
                    </div>
                  )}

                  <div className="flex items-center gap-1.5 text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{loc?.name || 'Multi-Location Practice Group'}</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {staff.schedule.days.join(', ')} ({staff.schedule.hours})
                    </span>
                  </div>
                </div>

                {/* Permissions Matrix Checklist */}
                <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1.5 text-[11px]">
                  <span className="font-semibold text-slate-700 uppercase tracking-wider text-[10px] block mb-1">
                    Provincial Permissions
                  </span>

                  <div className="flex items-center justify-between text-slate-700">
                    <span>Sign Clinical Records:</span>
                    {staff.permissions.canSignClinicalNotes ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Licensed
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-0.5">
                        <X className="w-3 h-3" /> No
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-slate-700">
                    <span>Prescribe Pharmacotherapy:</span>
                    {staff.permissions.canPrescribe ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Authorized
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-0.5">
                        <X className="w-3 h-3" /> No
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-slate-700">
                    <span>Modify Invoices & Billing:</span>
                    {staff.permissions.canModifyBilling ? (
                      <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Yes
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-0.5">
                        <X className="w-3 h-3" /> No
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-slate-700">
                    <span>AI Workforce Supervisor:</span>
                    {staff.permissions.canAccessAIWorkforce ? (
                      <span className="text-blue-700 font-semibold flex items-center gap-0.5">
                        <Check className="w-3 h-3" /> Active
                      </span>
                    ) : (
                      <span className="text-slate-400 flex items-center gap-0.5">
                        <X className="w-3 h-3" /> Restricted
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Button: Switch User for testing permissions */}
              <div className="pt-2">
                {isCurrentUser ? (
                  <div className="w-full py-1.5 text-center font-semibold text-xs text-blue-700 bg-blue-50 border border-blue-200 rounded-lg">
                    Current Active Session
                  </div>
                ) : (
                  <button
                    onClick={() => handleSwitchUser(staff.id, staff.name)}
                    className="w-full py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    Switch to this Profile (Test Privileges)
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
