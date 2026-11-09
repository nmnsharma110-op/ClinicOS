import { Conversation, MessageItem } from '../types';
import { getSupabaseClient } from './supabase';

export const listClinicConversations = async (organisationId: string): Promise<Conversation[]> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data: rows, error } = await supabase.from('patient_conversations').select('*')
    .eq('organisation_id', organisationId).order('last_message_at', { ascending: false, nullsFirst: false });
  if (error) throw error;
  if (!rows?.length) return [];
  const patientIds = [...new Set(rows.map((row: any) => row.patient_id))];
  const conversationIds = rows.map((row: any) => row.id);
  const [{ data: patients, error: patientError }, { data: messages, error: messageError }] = await Promise.all([
    supabase.from('patients').select('id,first_name,last_name,phone').eq('organisation_id', organisationId).in('id', patientIds),
    supabase.from('patient_messages').select('*').eq('organisation_id', organisationId).in('conversation_id', conversationIds).order('created_at', { ascending: true }),
  ]);
  if (patientError) throw patientError;
  if (messageError) throw messageError;
  const patientMap = new Map((patients || []).map((p: any) => [p.id, p]));
  const messageMap = new Map<string, MessageItem[]>();
  (messages || []).forEach((row: any) => {
    const list = messageMap.get(row.conversation_id) || [];
    list.push({
      id: row.id, conversationId: row.conversation_id, patientId: row.patient_id,
      sender: row.sender, senderName: row.sender_name, timestamp: row.created_at,
      content: row.content, channel: row.channel, deliveryStatus: row.delivery_status,
    });
    messageMap.set(row.conversation_id, list);
  });
  return rows.map((row: any) => {
    const patient: any = patientMap.get(row.patient_id) || {};
    const thread = messageMap.get(row.id) || [];
    const last = thread[thread.length - 1];
    return {
      id: row.id, patientId: row.patient_id,
      patientName: [patient.first_name, patient.last_name].filter(Boolean).join(' ') || 'Patient',
      patientPhone: patient.phone || '', channel: row.channel, unreadCount: Number(row.unread_count || 0),
      lastMessage: last?.content || '', lastMessageTime: last ? new Date(last.timestamp).toLocaleString() : '',
      assignedStaffId: row.assigned_staff_id || undefined,
      humanTakeoverActive: Boolean(row.human_takeover_active), status: row.status, messages: thread,
    };
  });
};

export const sendClinicMessage = async (
  organisationId: string, conversationId: string, content: string, channel: string, senderName: string,
): Promise<void> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('send_clinic_message', {
    p_organisation_id: organisationId, p_conversation_id: conversationId,
    p_content: content, p_channel: channel, p_sender_name: senderName,
  });
  if (error) throw error;
};

export const setClinicConversationTakeover = async (
  organisationId: string, conversationId: string, enabled: boolean,
): Promise<void> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('set_conversation_human_takeover', {
    p_organisation_id: organisationId, p_conversation_id: conversationId, p_enabled: enabled,
  });
  if (error) throw error;
};

export const createClinicConversation = async (
  organisationId: string, patientId: string, channel: string,
): Promise<string> => {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('create_patient_conversation', {
    p_organisation_id: organisationId, p_patient_id: patientId, p_channel: channel,
  });
  if (error) throw error;
  return data as string;
};
