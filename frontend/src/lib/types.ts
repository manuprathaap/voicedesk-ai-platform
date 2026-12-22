export type RoleName =
  | "super_admin"
  | "client_owner"
  | "client_admin"
  | "agent_manager"
  | "campaign_manager"
  | "call_operator"
  | "viewer";

export interface UserSummary {
  id: string;
  email: string;
  full_name: string;
  tenant_id: string;
  roles: string[];
  permissions: string[];
}

export interface TenantSummary {
  id: string;
  name: string;
  slug: string;
  status: string;
}

export interface MeResponse {
  user: UserSummary;
  tenant: TenantSummary;
}

export interface Agent {
  id: string;
  tenant_id: string;
  name: string;
  voice: string;
  system_prompt: string;
  status: "active" | "paused" | "archived" | string;
  created_at: string;
  updated_at: string;
}

export interface CallRecord {
  id: string;
  tenant_id: string;
  agent_id: string | null;
  external_call_id: string | null;
  phone_number: string | null;
  status: string;
  duration_seconds: number | null;
  summary: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface Appointment {
  id: string;
  tenant_id: string;
  customer_name: string;
  phone_number: string | null;
  starts_at: string;
  ends_at: string;
  status: string;
  notes: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  tenant_id: string | null;
  action: string;
  resource: string;
  details_json: Record<string, unknown>;
  ip_address: string | null;
  created_at: string;
}
