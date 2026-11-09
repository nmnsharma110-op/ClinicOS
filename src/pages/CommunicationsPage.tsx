/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * ClinicOS Unified Communications Inbox (Simulated Channels)
 */

import React, { useState } from 'react';
import {
  MessageSquare,
  Search,
  Filter,
  Send,
  User,
  Bot,
  UserCheck,
  Shield,
  Smartphone,
  Mail,
  Globe,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { useClinic } from '../context/ClinicContext';
import { CommunicationChannel } from '../types';

export const CommunicationsPage: React.FC = () => {
  const {
    conversations,
    patients,
    createConversation,
    sendMessage,
    toggleHumanTakeover,
    setSelectedPatientId,
    setPatientProfileTab,
    setActivePage,
    showToast,
  } = useClinic();

  const [activeConvId, setActiveConvId] = useState(conversations[0]?.id || 'conv-1');
  const [channelFilter, setChannelFilter] = useState<'all' | CommunicationChannel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [draftReply, setDraftReply] = useState('');
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [newPatientId, setNewPatientId] = useState('');
  const [newChannel, setNewChannel] = useState<CommunicationChannel>('sms');

  const activeConversation =
    conversations.find((c) => c.id === activeConvId) || conversations[0];

  const filteredConversations = conversations.filter((c) => {
    const matchesChannel = channelFilter === 'all' || c.channel === channelFilter;
    const matchesSearch =
      !searchQuery ||
      c.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.lastMessage.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesChannel && matchesSearch;
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftReply.trim() || !activeConversation) return;
    try {
      await sendMessage(activeConversation.id, draftReply.trim(), activeConversation.channel);
      setDraftReply('');
    } catch (error) {
      showToast('error', 'Message could not be saved', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const handleCreateConversation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPatientId) {
      showToast('warning', 'Select a patient', 'Choose a patient before opening a conversation.');
      return;
    }
    try {
      const id = await createConversation(newPatientId, newChannel);
      setActiveConvId(id);
      setChannelFilter('all');
      setShowNewConversation(false);
      showToast('success', 'Conversation ready', 'The internal ClinicOS conversation has been opened.');
    } catch (error) {
      showToast('error', 'Could not open conversation', error instanceof Error ? error.message : 'Please try again.');
    }
  };

  const getChannelBadge = (ch: CommunicationChannel) => {
    switch (ch) {
      case 'sms':
        return { label: 'SMS Text', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'whatsapp':
        return { label: 'WhatsApp', color: 'bg-green-50 text-green-700 border-green-200' };
      case 'email':
        return { label: 'Email', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'webchat':
        return { label: 'Web Chat', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    }
  };

  const handlePatientClick = (patientId: string) => {
    setSelectedPatientId(patientId);
    setPatientProfileTab('communications');
    setActivePage('patients');
  };

  return (
    <div className="space-y-5 animate-in fade-in">
      {/* Page Header with Prototype Notice */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Unified Patient Communications Inbox
          </h2>
          <p className="text-xs text-slate-500">
            Multi-channel simulated messaging hub (SMS, WhatsApp, Email, & Web Chat) with AI and Human Takeover.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-slate-600">
          <Shield className="w-3.5 h-3.5 text-blue-600" />
          <span>Local Simulation Active · No Live Carrier Fees</span>
        </div>
      </div>

      {/* Main Split Inbox View */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs grid grid-cols-1 md:grid-cols-3 min-h-[600px]">
        {/* Left Column: Conversations List */}
        <div className="border-r border-slate-200 flex flex-col bg-slate-50/50">
          <div className="p-3 border-b border-slate-200">
            <button type="button" onClick={() => setShowNewConversation(value => !value)}
              className="w-full rounded-lg bg-slate-900 text-white px-3 py-2 text-xs font-semibold hover:bg-slate-800">
              {showNewConversation ? 'Close new conversation' : '+ New conversation'}
            </button>
            {showNewConversation && (
              <form onSubmit={handleCreateConversation} className="mt-3 space-y-2">
                <select value={newPatientId} onChange={e => setNewPatientId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs" required>
                  <option value="">Select patient</option>
                  {patients.map(patient => <option key={patient.id} value={patient.id}>{patient.firstName} {patient.lastName}</option>)}
                </select>
                <select value={newChannel} onChange={e => setNewChannel(e.target.value as CommunicationChannel)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs">
                  <option value="sms">SMS</option><option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option><option value="webchat">Web Chat</option>
                </select>
                <button type="submit" disabled={!patients.length}
                  className="w-full rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                  Open inbox thread
                </button>
                {!patients.length && <p className="text-[11px] text-slate-500">Add a patient before creating a conversation.</p>}
              </form>
            )}
          </div>

          {/* Search & Channel Filter */}
          <div className="p-3 border-b border-slate-200 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search messages or patients..."
                className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-800"
              />
            </div>

            <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
              {(['all', 'sms', 'whatsapp', 'email', 'webchat'] as const).map((ch) => (
                <button
                  key={ch}
                  onClick={() => setChannelFilter(ch)}
                  className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors uppercase ${
                    channelFilter === ch
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-200/60'
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>

          {/* Conversations Items */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                No matching conversations found.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = activeConversation?.id === conv.id;
                const badge = getChannelBadge(conv.channel);
                return (
                  <div
                    key={conv.id}
                    onClick={() => setActiveConvId(conv.id)}
                    className={`p-3.5 cursor-pointer transition-colors text-xs space-y-1 ${
                      isSelected
                        ? 'bg-white border-l-4 border-blue-600 shadow-xs'
                        : 'hover:bg-slate-100/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 truncate">
                        {conv.patientName}
                      </span>
                      <span className="text-[10px] text-slate-400">{conv.lastMessageTime}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] border ${badge.color}`}>
                        {badge.label}
                      </span>
                      {conv.humanTakeoverActive && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-amber-100 text-amber-800 font-semibold">
                          Human Only
                        </span>
                      )}
                    </div>

                    <p className="text-slate-600 text-[11px] truncate">{conv.lastMessage}</p>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 2 Columns: Active Conversation Messages & Composer */}
        <div className="md:col-span-2 flex flex-col bg-white">
          {activeConversation ? (
            <>
              {/* Header Bar */}
              <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50/50">
                <div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handlePatientClick(activeConversation.patientId)}
                      className="font-bold text-slate-900 text-sm hover:text-blue-600 hover:underline flex items-center gap-1"
                    >
                      {activeConversation.patientName}
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    </button>
                    <span className="text-slate-400">·</span>
                    <span className="text-xs text-slate-500 font-mono">
                      {activeConversation.patientPhone}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Channel: <span className="uppercase font-semibold">{activeConversation.channel}</span> · Status: {activeConversation.status}
                  </div>
                </div>

                {/* Human Takeover Switch */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-600 font-medium">Human Takeover:</span>
                  <button
                    onClick={() => toggleHumanTakeover(activeConversation.id)}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                      activeConversation.humanTakeoverActive
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {activeConversation.humanTakeoverActive ? 'Active (Manual Mode)' : 'Disabled (AI Assisted)'}
                  </button>
                </div>
              </div>

              {/* Message History Feed */}
              <div className="flex-1 p-5 overflow-y-auto space-y-3.5 text-xs bg-slate-50/30">
                {activeConversation.messages.map((m) => {
                  const isPatient = m.sender === 'patient';
                  const isAI = m.sender === 'ai_agent';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isPatient ? 'items-start' : 'items-end'}`}
                    >
                      <div className="flex items-center gap-1.5 text-[10.5px] text-slate-400 mb-1 px-1">
                        {isAI && <Bot className="w-3 h-3 text-blue-600" />}
                        <span>{m.senderName}</span>
                        <span>·</span>
                        <span>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>

                      <div
                        className={`p-3 rounded-2xl max-w-md leading-relaxed ${
                          isPatient
                            ? 'bg-white text-slate-900 border border-slate-200 shadow-xs rounded-tl-xs'
                            : isAI
                            ? 'bg-slate-900 text-white shadow-xs rounded-tr-xs'
                            : 'bg-blue-600 text-white shadow-xs rounded-tr-xs'
                        }`}
                      >
                        {m.content}
                      </div>

                      <div className="text-[10px] text-slate-400 mt-0.5 px-1 uppercase font-mono">
                        {m.deliveryStatus} via {m.channel}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Message Composer */}
              <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
                <input
                  type="text"
                  value={draftReply}
                  onChange={(e) => setDraftReply(e.target.value)}
                  placeholder={`Reply to ${activeConversation.patientName} via ${activeConversation.channel.toUpperCase()}...`}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={!draftReply.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-400 text-xs">
              Select a conversation to inspect message history.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
