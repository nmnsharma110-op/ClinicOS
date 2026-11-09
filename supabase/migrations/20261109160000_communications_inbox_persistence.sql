-- Persist the internal communications inbox. This records messages in ClinicOS only;
-- it does not send SMS, WhatsApp, email, or web-chat traffic to external providers.
CREATE TABLE IF NOT EXISTS public.patient_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  channel text NOT NULL CHECK (channel IN ('sms','whatsapp','email','webchat')),
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open','Resolved','Snoozed')),
  assigned_staff_id uuid,
  human_takeover_active boolean NOT NULL DEFAULT false,
  unread_count integer NOT NULL DEFAULT 0 CHECK (unread_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz,
  CONSTRAINT patient_conversations_patient_org_fk
    FOREIGN KEY (patient_id, organisation_id)
    REFERENCES public.patients(id, organisation_id) ON DELETE CASCADE,
  CONSTRAINT patient_conversations_staff_org_fk
    FOREIGN KEY (organisation_id, assigned_staff_id)
    REFERENCES public.organisation_members(organisation_id, user_id)
);
CREATE TABLE IF NOT EXISTS public.patient_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organisation_id uuid NOT NULL REFERENCES public.organisations(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  sender text NOT NULL CHECK (sender IN ('patient','clinic','ai_agent')),
  sender_user_id uuid,
  sender_name text NOT NULL,
  content text NOT NULL CHECK (length(trim(content)) > 0),
  channel text NOT NULL CHECK (channel IN ('sms','whatsapp','email','webchat')),
  delivery_status text NOT NULL DEFAULT 'sent' CHECK (delivery_status IN ('sent','delivered','read','failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT patient_messages_conversation_fk
    FOREIGN KEY (conversation_id) REFERENCES public.patient_conversations(id) ON DELETE CASCADE,
  CONSTRAINT patient_messages_patient_org_fk
    FOREIGN KEY (patient_id, organisation_id)
    REFERENCES public.patients(id, organisation_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS patient_conversations_org_recent_idx
  ON public.patient_conversations(organisation_id, last_message_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS patient_messages_conversation_created_idx
  ON public.patient_messages(conversation_id, created_at);
ALTER TABLE public.patient_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members can view clinic conversations" ON public.patient_conversations;
CREATE POLICY "Members can view clinic conversations" ON public.patient_conversations
  FOR SELECT TO authenticated USING (public.is_org_member(organisation_id));
DROP POLICY IF EXISTS "Members can create clinic conversations" ON public.patient_conversations;
CREATE POLICY "Members can create clinic conversations" ON public.patient_conversations
  FOR INSERT TO authenticated WITH CHECK (public.is_org_member(organisation_id));
DROP POLICY IF EXISTS "Members can update clinic conversations" ON public.patient_conversations;
CREATE POLICY "Members can update clinic conversations" ON public.patient_conversations
  FOR UPDATE TO authenticated USING (public.is_org_member(organisation_id))
  WITH CHECK (public.is_org_member(organisation_id));
DROP POLICY IF EXISTS "Members can view clinic messages" ON public.patient_messages;
CREATE POLICY "Members can view clinic messages" ON public.patient_messages
  FOR SELECT TO authenticated USING (public.is_org_member(organisation_id));
DROP POLICY IF EXISTS "Members can add clinic messages" ON public.patient_messages;
CREATE POLICY "Members can add clinic messages" ON public.patient_messages
  FOR INSERT TO authenticated WITH CHECK (
    public.is_org_member(organisation_id)
    AND sender = 'clinic'
    AND sender_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.patient_conversations c
      WHERE c.id = conversation_id
        AND c.organisation_id = patient_messages.organisation_id
        AND c.patient_id = patient_messages.patient_id
    )
  );
CREATE OR REPLACE FUNCTION public.send_clinic_message(
  p_organisation_id uuid, p_conversation_id uuid, p_content text, p_channel text, p_sender_name text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_conversation public.patient_conversations%ROWTYPE; v_message_id uuid;
BEGIN
  IF NOT public.is_org_member(p_organisation_id) THEN RAISE EXCEPTION 'Clinic membership required'; END IF;
  IF p_content IS NULL OR length(trim(p_content)) = 0 THEN RAISE EXCEPTION 'Message cannot be empty'; END IF;
  SELECT * INTO v_conversation FROM public.patient_conversations
    WHERE id=p_conversation_id AND organisation_id=p_organisation_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Conversation not found in this clinic'; END IF;
  IF p_channel <> v_conversation.channel THEN RAISE EXCEPTION 'Message channel does not match conversation'; END IF;
  INSERT INTO public.patient_messages(organisation_id,conversation_id,patient_id,sender,sender_user_id,sender_name,content,channel,delivery_status)
  VALUES(p_organisation_id,v_conversation.id,v_conversation.patient_id,'clinic',auth.uid(),COALESCE(NULLIF(trim(p_sender_name),''),'Clinic team'),trim(p_content),v_conversation.channel,'sent')
  RETURNING id INTO v_message_id;
  UPDATE public.patient_conversations SET last_message_at=now(),updated_at=now(),status='Open'
    WHERE id=v_conversation.id AND organisation_id=p_organisation_id;
  RETURN v_message_id;
END; $$;
CREATE OR REPLACE FUNCTION public.set_conversation_human_takeover(
  p_organisation_id uuid, p_conversation_id uuid, p_enabled boolean
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_org_member(p_organisation_id) THEN RAISE EXCEPTION 'Clinic membership required'; END IF;
  UPDATE public.patient_conversations SET human_takeover_active=p_enabled,updated_at=now()
    WHERE id=p_conversation_id AND organisation_id=p_organisation_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Conversation not found in this clinic'; END IF;
END; $$;
GRANT EXECUTE ON FUNCTION public.send_clinic_message(uuid,uuid,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_conversation_human_takeover(uuid,uuid,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_patient_conversation(
  p_organisation_id uuid, p_patient_id uuid, p_channel text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_id uuid;
BEGIN
  IF NOT public.is_org_member(p_organisation_id) THEN RAISE EXCEPTION 'Clinic membership required'; END IF;
  IF p_channel NOT IN ('sms','whatsapp','email','webchat') THEN RAISE EXCEPTION 'Unsupported communication channel'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.patients WHERE id=p_patient_id AND organisation_id=p_organisation_id) THEN
    RAISE EXCEPTION 'Patient does not belong to this clinic';
  END IF;
  SELECT id INTO v_id FROM public.patient_conversations
    WHERE organisation_id=p_organisation_id AND patient_id=p_patient_id AND channel=p_channel AND status='Open'
    ORDER BY updated_at DESC LIMIT 1;
  IF v_id IS NOT NULL THEN RETURN v_id; END IF;
  INSERT INTO public.patient_conversations(organisation_id,patient_id,channel)
    VALUES(p_organisation_id,p_patient_id,p_channel) RETURNING id INTO v_id;
  RETURN v_id;
END; $$;
REVOKE ALL ON FUNCTION public.send_clinic_message(uuid,uuid,text,text,text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.set_conversation_human_takeover(uuid,uuid,boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.create_patient_conversation(uuid,uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_clinic_message(uuid,uuid,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_conversation_human_takeover(uuid,uuid,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_patient_conversation(uuid,uuid,text) TO authenticated;
