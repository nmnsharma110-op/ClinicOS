import { AIAgent, WorkflowAutomation } from '../types';
import { getSupabaseClient } from './supabase';

const relativeTime = (value?: string | null) => {
  if (!value) return 'Never';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} mins ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hours ago`;
  return `${Math.floor(minutes / 1440)} days ago`;
};

export const ensureClinicAIWorkspace = async (organisationId: string, agents: AIAgent[], workflows: WorkflowAutomation[]) => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('ensure_clinic_ai_workspace', {
    p_organisation_id: organisationId,
    p_agents: agents.map(({ code, name, role, description, autonomyLevel, allowedTools, requiresApprovalFor }) =>
      ({ code, name, role, description, status: 'paused', autonomyLevel, allowedTools, requiresApprovalFor })),
    p_workflows: workflows.map(({ id, title, trigger, conditions, action, delayText, requiresApproval }) =>
      ({ id, title, trigger, conditions, action, delayText, requiresApproval, status: 'paused' })),
  });
  if (error) throw error;
};

export const listClinicAIWorkspace = async (organisationId: string): Promise<{ agents: AIAgent[]; workflows: WorkflowAutomation[] }> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const [{ data: agentRows, error: agentError }, { data: workflowRows, error: workflowError }] = await Promise.all([
    supabase.from('clinic_ai_agents').select('*').eq('organisation_id', organisationId).order('name'),
    supabase.from('clinic_workflow_automations').select('*').eq('organisation_id', organisationId).order('title'),
  ]);
  if (agentError) throw agentError;
  if (workflowError) throw workflowError;
  const agents: AIAgent[] = (agentRows || []).map((row: any) => ({
    id: row.code, code: row.code, name: row.name, role: row.role, description: row.description,
    status: row.status, autonomyLevel: row.autonomy_level, allowedTools: row.allowed_tools || [],
    requiresApprovalFor: row.requires_approval_for || [], totalTasksExecuted: Number(row.total_tasks_executed || 0),
    lastActive: relativeTime(row.last_active),
    pendingApprovals: (row.pending_approvals || []).map((item: any) => ({ ...item, timestamp: relativeTime(item.timestamp) })),
    recentActivity: (row.recent_activity || []).map((item: any) => ({ ...item, timestamp: relativeTime(item.timestamp) })),
  }));
  const workflows: WorkflowAutomation[] = (workflowRows || []).map((row: any) => ({
    id: row.workflow_key, title: row.title, trigger: row.trigger_description, conditions: row.conditions,
    action: row.action_description, delayText: row.delay_text, requiresApproval: row.requires_approval,
    status: row.status, executionCount: Number(row.execution_count || 0), lastRun: row.last_run || 'Never',
  }));
  return { agents, workflows };
};

export const setClinicAIAgentStatus = async (organisationId: string, agentCode: string, status: AIAgent['status']) => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('set_clinic_ai_agent_status', {
    p_organisation_id: organisationId, p_agent_code: agentCode, p_status: status,
  });
  if (error) throw error;
};

export const setClinicWorkflowStatus = async (organisationId: string, workflowId: string, status: WorkflowAutomation['status']) => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('set_clinic_workflow_status', {
    p_organisation_id: organisationId, p_workflow_key: workflowId, p_status: status,
  });
  if (error) throw error;
};

export const recordClinicAITestRun = async (
  organisationId: string, operationType: 'agent_test' | 'workflow_test', targetKey: string, summary: string, details: Record<string, unknown> = {},
) => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('record_clinic_ai_test_run', {
    p_organisation_id: organisationId, p_operation_type: operationType, p_target_key: targetKey,
    p_summary: summary, p_details: details,
  });
  if (error) throw error;
  return data as string;
};

export interface ClinicAIProposal {
  id: string;
  agent_code: string;
  requested_task: string;
  proposal: {
    title?: string;
    summary?: string;
    steps?: string[];
    risks?: string[];
    requires_human_review?: boolean;
    blocked?: boolean;
    blocked_reason?: string;
  };
  status: 'pending_review' | 'approved' | 'rejected' | 'expired';
  model: string;
  created_at: string;
}

export const requestClinicAIProposal = async (organisationId: string, agentCode: string, task: string): Promise<ClinicAIProposal> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('clinic-ai-proposal', {
    body: { organisation_id: organisationId, agent_code: agentCode, task },
  });
  if (error) {
    // Supabase wraps non-2xx Edge Function responses in FunctionsHttpError.
    // Read the response body so the UI shows the actual provider/auth error.
    const context = (error as any).context;
    if (context && typeof context.json === 'function') {
      try {
        const payload = await context.json();
        throw new Error(payload?.detail ? `${payload.error || 'AI request failed'}: ${payload.detail}` : payload?.error || error.message);
      } catch (bodyError) {
        if (bodyError instanceof Error && bodyError.message !== error.message) throw bodyError;
      }
    }
    throw error;
  }
  if (data?.error) throw new Error(data.error);
  if (!data?.proposal) throw new Error('The AI service returned no saved proposal.');
  return data.proposal as ClinicAIProposal;
};

export const listClinicAIProposals = async (organisationId: string): Promise<ClinicAIProposal[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.from('clinic_ai_agent_proposals')
    .select('id,agent_code,requested_task,proposal,status,model,created_at')
    .eq('organisation_id', organisationId).order('created_at', { ascending: false }).limit(25);
  if (error) throw error;
  return (data || []) as ClinicAIProposal[];
};

export const reviewClinicAIProposal = async (organisationId: string, proposalId: string, decision: 'approved' | 'rejected') => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('review_clinic_ai_proposal', {
    p_organisation_id: organisationId, p_proposal_id: proposalId, p_decision: decision,
  });
  if (error) throw error;
};
