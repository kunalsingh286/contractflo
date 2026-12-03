-- Control Tower upgrades: financial tracking, teammate ownership, custom playbooks, alerts & invites

ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS contract_value numeric,
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS auto_renew boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS owner_email text;

ALTER TABLE public.contract_intelligence
  ADD COLUMN IF NOT EXISTS contract_value numeric,
  ADD COLUMN IF NOT EXISTS currency text DEFAULT 'USD',
  ADD COLUMN IF NOT EXISTS auto_renew boolean DEFAULT false;

ALTER TABLE public.obligations
  DROP CONSTRAINT IF EXISTS obligations_type_check;

ALTER TABLE public.obligations
  ADD CONSTRAINT obligations_type_check
  CHECK (type IN ('deliverable', 'payment', 'notice', 'reporting', 'renewal', 'other'));

ALTER TABLE public.obligations
  ADD COLUMN IF NOT EXISTS owner_email text;

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS playbook_rules text,
  ADD COLUMN IF NOT EXISTS alert_email text,
  ADD COLUMN IF NOT EXISTS alert_webhook_url text,
  ADD COLUMN IF NOT EXISTS renewal_alert_days integer DEFAULT 30;

CREATE TABLE IF NOT EXISTS public.organization_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'member',
  invited_by uuid,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_invites_org_id
  ON public.organization_invitations(organization_id);

CREATE INDEX IF NOT EXISTS idx_org_invites_email
  ON public.organization_invitations(lower(email));
