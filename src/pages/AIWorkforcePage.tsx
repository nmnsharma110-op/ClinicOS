/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS AI Workforce Command Centre (8 Specialized Practice Agents)
 */

import React, { useEffect, useState } from 'react';
import {
  Bot,
  Play,
  Pause,
  CheckCircle2,
  AlertTriangle,
  History,
  ShieldCheck,
  Settings,
  Sparkles,
  Wrench,
  Check,
  X,
  ExternalLink,
  ChevronRight,
  Terminal,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { AIAgent } from '../types';
import { ClinicAIProposal, listClinicAIProposals, requestClinicAIProposal, reviewClinicAIProposal } from '../lib/aiOperationsService';

export const AIWorkforcePage: React.FC = () => {
  const {
    agents,
    approveAgentAction,
    rejectAgentAction,
    toggleAgentStatus,
    simulateAgentExecution,
    showToast,
  } = useClinic();

  const [selectedAgentId, setSelectedAgentId] = useState<string>(agents[0]?.id || 'agent-1');
  const [simulationPrompt, setSimulationPrompt] = useState('');
  const [isSimulating, setIsSimulating] = useState(false);
  const [proposals, setProposals] = useState<ClinicAIProposal[]>([]);
  const [isProposing, setIsProposing] = useState(false);
  const [proposalError, setProposalError] = useState('');
  const organisationId = typeof window !== 'undefined' ? localStorage.getItem('clinicos_active_org') : null;

  useEffect(() => {
    if (!organisationId) return;
    listClinicAIProposals(organisationId).then(setProposals).catch(() => setProposalError('Could not load proposal history.'));
  }, [organisationId]);

  const handleRequestProposal = async () => {
    if (!organisationId || !activeAgent || !simulationPrompt.trim()) return;
    setIsProposing(true);
    setProposalError('');
    try {
      const proposal = await requestClinicAIProposal(organisationId, activeAgent.code, simulationPrompt.trim());
      setProposals(current => [proposal, ...current.filter(item => item.id !== proposal.id)]);
      setSimulationPrompt('');
      showToast('success', 'AI proposal saved', 'A human must review it. Nothing was executed.');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'AI proposal could not be generated.';
      setProposalError(message);
      showToast('error', 'Proposal request failed', message);
    } finally {
      setIsProposing(false);
    }
  };

  const handleReviewProposal = async (proposalId: string, decision: 'approved' | 'rejected') => {
    if (!organisationId) return;
    try {
      await reviewClinicAIProposal(organisationId, proposalId, decision);
      setProposals(current => current.map(item => item.id === proposalId ? { ...item, status: decision } : item));
      showToast('success', decision === 'approved' ? 'Proposal approved' : 'Proposal rejected', 'This records a review decision only. It does not execute the proposed steps.');
    } catch (error) {
      showToast('error', 'Review could not be saved', error instanceof Error ? error.message : 'Check administrator permissions.');
    }
  };

  const activeAgent = agents.find((a) => a.id === selectedAgentId) || agents[0];

  // Total pending approvals across all agents
  const allPending = agents.flatMap((a) =>
    a.pendingApprovals.map((pa) => ({ ...pa, agentId: a.id, agentName: a.name }))
  );

  const handleRunSimulation = (agentId: string, customAction?: string) => {
    setIsSimulating(true);
    setTimeout(() => {
      simulateAgentExecution(agentId, customAction || simulationPrompt);
      setIsSimulating(false);
      setSimulationPrompt('');
    }, 500);
  };

  const getStatusBadge = (status: AIAgent['status']) => {
    switch (status) {
      case 'active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'idle':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'paused':
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            <span>AI Operations & Governance</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            AI Workforce Command Centre
          </h2>
          <p className="text-xs text-slate-500">
            Eight configured agent profiles with human review controls.
          </p>
          <p className="mt-2 text-[11px] text-amber-700">Agents are configuration-only and default to paused. Test runs do not execute real AI actions.</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg">
            {allPending.length} Human Approvals Pending
          </span>
        </div>
      </div>

      {/* Human-in-the-Loop Pending Approvals Banner */}
      {allPending.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between font-bold text-amber-950 text-xs">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Human Approval Action Queue</span>
            </span>
            <span className="text-[11px] font-normal text-amber-800">
              Actions will not execute until authorized by clinic staff
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allPending.map((pa) => (
              <div
                key={pa.id}
                className="bg-white p-3 rounded-lg border border-amber-200 shadow-xs text-xs space-y-2"
              >
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span className="text-blue-700 font-medium">[{pa.agentName}]</span>
                  <span className="text-[10px] text-slate-400">{pa.timestamp}</span>
                </div>
                <div className="font-bold text-slate-900">{pa.summary}</div>
                <p className="text-[11px] text-slate-600 leading-relaxed">{pa.details}</p>

                <div className="flex justify-end gap-2 pt-1 border-t border-slate-100">
                  <button
                    onClick={() => rejectAgentAction(pa.agentId, pa.id)}
                    className="px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 rounded"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => approveAgentAction(pa.agentId, pa.id)}
                    className="px-3 py-1 text-[11px] font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded shadow-xs"
                  >
                    Approve (demo only)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Grid: 8 Agents Grid & Inspector Drawer */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: 8 Agents Cards */}
        <div className="lg:col-span-2 space-y-4">
          <div className="text-xs font-bold text-slate-700 uppercase tracking-wider pb-1">
            Active Practice Operational Agents (8)
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.map((agent) => {
              const isSelected = activeAgent.id === agent.id;
              return (
                <div
                  key={agent.id}
                  onClick={() => setSelectedAgentId(agent.id)}
                  className={`bg-white border rounded-xl p-4 shadow-xs transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                    isSelected
                      ? 'border-blue-600 ring-2 ring-blue-500/10'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-xs">
                          <Bot className="w-4 h-4 text-blue-400" />
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 text-xs">{agent.name}</h3>
                          <div className="text-[10.5px] text-slate-500">{agent.role}</div>
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase border ${getStatusBadge(
                          agent.status
                        )}`}
                      >
                        {agent.status}
                      </span>
                    </div>

                    <p className="text-[11.5px] text-slate-600 leading-relaxed line-clamp-2">
                      {agent.description}
                    </p>

                    {/* Tools & Autonomy Level */}
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-1 text-[10.5px]">
                      <span className="text-slate-500">
                        Autonomy: <strong className="text-slate-700">{agent.autonomyLevel}</strong>
                      </span>
                      <span className="font-mono text-slate-400">
                        {agent.totalTasksExecuted} tasks completed
                      </span>
                    </div>
                  </div>

                  {/* Quick Action Button */}
                  <div className="pt-1 flex items-center justify-between border-t border-slate-100 text-xs">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleAgentStatus(agent.id);
                      }}
                      className="text-slate-600 hover:text-slate-900 font-medium text-[11px] flex items-center gap-1"
                    >
                      {agent.status === 'active' ? (
                        <>
                          <Pause className="w-3 h-3 text-amber-500" /> Pause Agent
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 text-emerald-500" /> Resume Agent
                        </>
                      )}
                    </button>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAgentId(agent.id);
                        handleRunSimulation(agent.id);
                      }}
                      className="text-blue-600 hover:text-blue-800 font-semibold text-[11px] flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" /> Record Test Run
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Agent Configuration & Live Activity Inspector */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5 text-xs">
          <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-sm">{activeAgent.name}</h3>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${getStatusBadge(
                    activeAgent.status
                  )}`}
                >
                  {activeAgent.status}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{activeAgent.role}</div>
            </div>
            <button
              onClick={() => toggleAgentStatus(activeAgent.id)}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600"
              title="Toggle Status"
            >
              {activeAgent.status === 'active' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
          </div>

          {/* Allowed Tools */}
          <div className="space-y-1.5">
            <span className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">
              Assigned Operational Tools
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeAgent.allowedTools.map((tool) => (
                <span
                  key={tool}
                  className="px-2 py-1 bg-slate-100 text-slate-800 rounded font-medium text-[11px] border border-slate-200"
                >
                  {tool}
                </span>
              ))}
            </div>
          </div>

          {/* Canadian Compliance Requirements */}
          <div className="p-3 rounded-lg bg-blue-50/60 border border-blue-200 text-slate-700 space-y-1">
            <div className="font-semibold text-blue-900 flex items-center gap-1 text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>Mandatory Human Approval Thresholds</span>
            </div>
            <ul className="list-disc list-inside text-[10.5px] space-y-0.5 text-slate-600">
              {activeAgent.requiresApprovalFor.map((req, i) => (
                <li key={i}>{req}</li>
              ))}
            </ul>
          </div>

          {/* Interactive Simulation Trigger */}
          <div className="space-y-2 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
              <Terminal className="w-3.5 h-3.5 text-blue-600" />
              <span>Generate an AI Task Proposal</span>
            </div>
            <input
              type="text"
              value={simulationPrompt}
              onChange={(e) => setSimulationPrompt(e.target.value)}
              placeholder={`Describe an administrative workflow. Do not include patient information.`}
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
            />
            <p className="text-[10px] text-amber-700">Do not enter patient names, medical details, insurance numbers, or payment information. The AI receives only this task description and the selected agent profile.</p>
            <button
              onClick={handleRequestProposal}
              disabled={isProposing || !organisationId || !simulationPrompt.trim()}
              className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>{isProposing ? 'Generating Proposal...' : 'Generate Proposal for Review'}</span>
            </button>
            {proposalError && <p className="text-[10px] text-red-600">{proposalError}</p>}
          </div>

          <div className="space-y-2 border border-slate-200 rounded-xl p-3">
            <div className="font-bold text-slate-800">AI Proposals & Human Review</div>
            {proposals.length === 0 && <p className="text-[10px] text-slate-500">No proposals yet. Generated proposals will appear here.</p>}
            {proposals.slice(0, 5).map((item) => (
              <div key={item.id} className="border border-slate-100 rounded-lg p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[11px] text-slate-800">{item.proposal?.title || item.requested_task}</span>
                  <span className="text-[9px] uppercase font-bold text-slate-500">{item.status.replace('_', ' ')}</span>
                </div>
                <p className="text-[10px] text-slate-600">{item.proposal?.summary}</p>
                {item.proposal?.blocked && <p className="text-[10px] text-red-700">Blocked: {item.proposal.blocked_reason}</p>}
                {!!item.proposal?.steps?.length && <ol className="list-decimal list-inside text-[10px] text-slate-600 space-y-0.5">{item.proposal.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>}
                {!!item.proposal?.risks?.length && <p className="text-[10px] text-amber-700">Risks: {item.proposal.risks.join(' · ')}</p>}
                {item.status === 'pending_review' && (
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => handleReviewProposal(item.id, 'approved')} className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold">Approve proposal</button>
                    <button onClick={() => handleReviewProposal(item.id, 'rejected')} className="px-2 py-1 rounded bg-red-50 text-red-700 text-[10px] font-semibold">Reject</button>
                  </div>
                )}
              </div>
            ))}
            <p className="text-[9px] text-slate-400">Approval records review only. Proposed steps are not executable from this screen.</p>
          </div>

          {/* Activity Feed */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-bold text-slate-800">
              <span>Agent Execution Activity Log</span>
              <span className="font-mono text-slate-400 text-[10px]">Last: {activeAgent.lastActive}</span>
            </div>

            <div className="space-y-2 max-h-56 overflow-y-auto">
              {activeAgent.recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="p-2.5 rounded-lg border border-slate-200 bg-white text-[11px] space-y-1"
                >
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{act.action}</span>
                    <span className="text-[10px] text-slate-400">{act.timestamp}</span>
                  </div>
                  <p className="text-slate-600 leading-snug">{act.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
