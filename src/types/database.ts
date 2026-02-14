/**
 * Supabase database type definitions.
 * 
 * These types mirror the Supabase schema and are used by the Supabase client
 * for type-safe queries. After setting up your Supabase project, regenerate
 * these types with:
 * 
 *   npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts
 */

export interface Database {
  public: {
    Tables: {
      employees: {
        Row: {
          id: string;
          name: string;
          email: string;
          role: 'EMPLOYEE' | 'MANAGER' | 'LEAD' | 'CI' | 'TRAVELER' | 'PER_DIEM';
          group_name: string;
          department: string;
          avatar_url: string | null;
          skills: string[];
          employment_status: 'FT' | 'PT' | 'CONTRACT';
          org_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          name: string;
          email: string;
          role: 'EMPLOYEE' | 'MANAGER' | 'LEAD' | 'CI' | 'TRAVELER' | 'PER_DIEM';
          group_name: string;
          department: string;
          avatar_url?: string | null;
          skills: string[];
          employment_status: 'FT' | 'PT' | 'CONTRACT';
        };
        Update: {
          id?: string;
          name?: string;
          email?: string;
          role?: 'EMPLOYEE' | 'MANAGER' | 'LEAD' | 'CI' | 'TRAVELER' | 'PER_DIEM';
          group_name?: string;
          department?: string;
          avatar_url?: string | null;
          skills?: string[];
          employment_status?: 'FT' | 'PT' | 'CONTRACT';
        };
      };
      shifts: {
        Row: {
          id: string;
          employee_id: string;
          date: string;
          start_time: string | null;
          end_time: string | null;
          display_time: string | null;
          code: string | null;
          type: 'Morning' | 'Day' | 'Evening' | 'Night' | 'Special';
          status: 'HOLIDAY' | 'OFF' | 'VAC' | 'SL' | 'LOA' | 'ORIENTATION' | 'CONTRACT_END' | null;
          location: string;
          notes: string | null;
          availability_status: 'OPEN' | 'BUSY' | 'NONE';
          claimed_by: string | null;
          source_system: string | null;
          external_id: string | null;
          department: string | null;
          pay_code: string | null;
          duration_hours: number | null;
          imported_at: string | null;
          org_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          employee_id: string;
          date: string;
          start_time?: string | null;
          end_time?: string | null;
          display_time?: string | null;
          code?: string | null;
          type: 'Morning' | 'Day' | 'Evening' | 'Night' | 'Special';
          status?: 'HOLIDAY' | 'OFF' | 'VAC' | 'SL' | 'LOA' | 'ORIENTATION' | 'CONTRACT_END' | null;
          location: string;
          notes?: string | null;
          availability_status: 'OPEN' | 'BUSY' | 'NONE';
          claimed_by?: string | null;
          source_system?: string | null;
          external_id?: string | null;
          department?: string | null;
          pay_code?: string | null;
          duration_hours?: number | null;
          imported_at?: string | null;
        };
        Update: {
          id?: string;
          employee_id?: string;
          date?: string;
          start_time?: string | null;
          end_time?: string | null;
          display_time?: string | null;
          code?: string | null;
          type?: 'Morning' | 'Day' | 'Evening' | 'Night' | 'Special';
          status?: 'HOLIDAY' | 'OFF' | 'VAC' | 'SL' | 'LOA' | 'ORIENTATION' | 'CONTRACT_END' | null;
          location?: string;
          notes?: string | null;
          availability_status?: 'OPEN' | 'BUSY' | 'NONE';
          claimed_by?: string | null;
          source_system?: string | null;
          external_id?: string | null;
          department?: string | null;
          pay_code?: string | null;
          duration_hours?: number | null;
          imported_at?: string | null;
        };
      };
      trade_requests: {
        Row: {
          id: string;
          initiator_id: string;
          target_shift_id: string;
          initiator_shift_id: string;
          target_employee_id: string;
          status: 'PROPOSED' | 'ACCEPTED_BY_B' | 'REJECTED_BY_B' | 'APPROVED_BY_MANAGER' | 'REJECTED_BY_MANAGER' | 'AUTO_APPROVED' | 'AUTO_DENIED';
          ai_analysis: string | null;
          org_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          initiator_id: string;
          target_shift_id: string;
          initiator_shift_id: string;
          target_employee_id: string;
          status: 'PROPOSED' | 'ACCEPTED_BY_B' | 'REJECTED_BY_B' | 'APPROVED_BY_MANAGER' | 'REJECTED_BY_MANAGER' | 'AUTO_APPROVED' | 'AUTO_DENIED';
          ai_analysis?: string | null;
        };
        Update: {
          initiator_id?: string;
          target_shift_id?: string;
          initiator_shift_id?: string;
          target_employee_id?: string;
          status?: 'PROPOSED' | 'ACCEPTED_BY_B' | 'REJECTED_BY_B' | 'APPROVED_BY_MANAGER' | 'REJECTED_BY_MANAGER' | 'AUTO_APPROVED' | 'AUTO_DENIED';
          ai_analysis?: string | null;
        };
      };
      trade_overrides: {
        Row: {
          id: string;
          trade_id: string;
          overridden_by: string;
          original_status: string;
          new_status: string;
          reason: string;
          org_id: string | null;
          created_at: string;
        };
        Insert: {
          trade_id: string;
          overridden_by: string;
          original_status: string;
          new_status: string;
          reason?: string;
          org_id?: string | null;
        };
        Update: {
          trade_id?: string;
          overridden_by?: string;
          original_status?: string;
          new_status?: string;
          reason?: string;
          org_id?: string | null;
        };
      };
      holiday_signups: {
        Row: {
          id: string;
          shift_id: string;
          employee_id: string;
          priority_rank: number;
          status: 'PENDING' | 'ASSIGNED' | 'PASSED';
          org_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          shift_id: string;
          employee_id: string;
          priority_rank?: number;
          status?: 'PENDING' | 'ASSIGNED' | 'PASSED';
          org_id?: string | null;
        };
        Update: {
          shift_id?: string;
          employee_id?: string;
          priority_rank?: number;
          status?: 'PENDING' | 'ASSIGNED' | 'PASSED';
          org_id?: string | null;
        };
      };
      audit_log: {
        Row: {
          id: string;
          org_id: string;
          actor_id: string;
          action: string;
          entity_type: string;
          entity_id: string;
          details: Record<string, unknown>;
          created_at: string;
        };
        Insert: {
          org_id: string;
          actor_id: string;
          action: string;
          entity_type: string;
          entity_id: string;
          details?: Record<string, unknown>;
        };
        Update: {
          org_id?: string;
          actor_id?: string;
          action?: string;
          entity_type?: string;
          entity_id?: string;
          details?: Record<string, unknown>;
        };
      };
      time_off_requests: {
        Row: {
          id: string;
          employee_id: string;
          type: 'VACATION' | 'FMLA' | 'PTO' | 'UTO' | 'SL' | 'JURY_DUTY' | 'BEREAVEMENT';
          start_date: string;
          end_date: string;
          reason: string;
          status: 'PENDING' | 'APPROVED' | 'DENIED';
          org_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          employee_id: string;
          type: 'VACATION' | 'FMLA' | 'PTO' | 'UTO' | 'SL' | 'JURY_DUTY' | 'BEREAVEMENT';
          start_date: string;
          end_date: string;
          reason: string;
          status: 'PENDING' | 'APPROVED' | 'DENIED';
        };
        Update: {
          employee_id?: string;
          type?: 'VACATION' | 'FMLA' | 'PTO' | 'UTO' | 'SL' | 'JURY_DUTY' | 'BEREAVEMENT';
          start_date?: string;
          end_date?: string;
          reason?: string;
          status?: 'PENDING' | 'APPROVED' | 'DENIED';
        };
      };
      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          message: string;
          title: string;
          type: 'TRADE_PROPOSAL' | 'TRADE_UPDATE' | 'MANAGER_ACTION' | 'RTO_UPDATE' | 'SHIFT_CLAIM' | 'SHIFT_REMINDER';
          trade_id: string | null;
          read: boolean;
          org_id: string | null;
          created_at: string;
        };
        Insert: {
          recipient_id: string;
          message: string;
          title: string;
          type: 'TRADE_PROPOSAL' | 'TRADE_UPDATE' | 'MANAGER_ACTION' | 'RTO_UPDATE' | 'SHIFT_CLAIM' | 'SHIFT_REMINDER';
          trade_id?: string | null;
          read: boolean;
        };
        Update: {
          recipient_id?: string;
          message?: string;
          title?: string;
          type?: 'TRADE_PROPOSAL' | 'TRADE_UPDATE' | 'MANAGER_ACTION' | 'RTO_UPDATE' | 'SHIFT_CLAIM' | 'SHIFT_REMINDER';
          trade_id?: string | null;
          read?: boolean;
        };
      };
      swap_config: {
        Row: {
          id: string;
          department: string;
          min_lead_time_hours: number;
          allow_holiday_swaps: boolean;
          allow_cross_group_swaps: boolean;
          non_tradable_locations: string[];
          trade_approval_mode: 'manual' | 'auto' | 'hybrid';
          rto_approval_mode: 'manager_only' | 'lead_or_manager';
          pay_period_type: 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';
          pay_period_anchor: string;
          allow_same_day_trades: boolean;
          max_trades_per_period: number;
          min_rest_hours: number;
          max_hours_per_day: number;
          holiday_signup_enabled: boolean;
          holiday_signup_deadline_hours: number;
          blackout_dates: string[];
          org_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          department: string;
          min_lead_time_hours: number;
          allow_holiday_swaps: boolean;
          allow_cross_group_swaps: boolean;
          non_tradable_locations: string[];
          trade_approval_mode?: 'manual' | 'auto' | 'hybrid';
          rto_approval_mode?: 'manager_only' | 'lead_or_manager';
          pay_period_type?: 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';
          pay_period_anchor?: string;
          allow_same_day_trades?: boolean;
          max_trades_per_period?: number;
          min_rest_hours?: number;
          max_hours_per_day?: number;
          holiday_signup_enabled?: boolean;
          holiday_signup_deadline_hours?: number;
          blackout_dates?: string[];
          org_id?: string | null;
        };
        Update: {
          department?: string;
          min_lead_time_hours?: number;
          allow_holiday_swaps?: boolean;
          allow_cross_group_swaps?: boolean;
          non_tradable_locations?: string[];
          trade_approval_mode?: 'manual' | 'auto' | 'hybrid';
          rto_approval_mode?: 'manager_only' | 'lead_or_manager';
          pay_period_type?: 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';
          pay_period_anchor?: string;
          allow_same_day_trades?: boolean;
          max_trades_per_period?: number;
          min_rest_hours?: number;
          max_hours_per_day?: number;
          holiday_signup_enabled?: boolean;
          holiday_signup_deadline_hours?: number;
          blackout_dates?: string[];
          org_id?: string | null;
        };
      };
      organizations: {
        Row: {
          id: string;
          name: string;
          slug: string;
          plan: 'starter' | 'professional' | 'enterprise';
          max_members: number;
          owner_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          name: string;
          slug: string;
          plan?: 'starter' | 'professional' | 'enterprise';
          max_members?: number;
          owner_id?: string | null;
        };
        Update: {
          name?: string;
          slug?: string;
          plan?: 'starter' | 'professional' | 'enterprise';
          max_members?: number;
          owner_id?: string | null;
        };
      };
      subscriptions: {
        Row: {
          id: string;
          org_id: string;
          stripe_customer_id: string | null;
          stripe_subscription_id: string | null;
          status: 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid';
          plan: 'starter' | 'professional' | 'enterprise';
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at: string | null;
          trial_end: string | null;
          seats: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          org_id: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          status?: 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid';
          plan?: 'starter' | 'professional' | 'enterprise';
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at?: string | null;
          trial_end?: string | null;
          seats?: number;
        };
        Update: {
          org_id?: string;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          status?: 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid';
          plan?: 'starter' | 'professional' | 'enterprise';
          current_period_start?: string | null;
          current_period_end?: string | null;
          cancel_at?: string | null;
          trial_end?: string | null;
          seats?: number;
        };
      };
      org_invitations: {
        Row: {
          id: string;
          org_id: string;
          email: string;
          role: 'EMPLOYEE' | 'MANAGER' | 'LEAD' | 'CI' | 'TRAVELER' | 'PER_DIEM';
          invited_by: string;
          status: 'pending' | 'accepted' | 'expired' | 'revoked';
          token: string;
          expires_at: string;
          created_at: string;
        };
        Insert: {
          org_id: string;
          email: string;
          role?: 'EMPLOYEE' | 'MANAGER' | 'LEAD' | 'CI' | 'TRAVELER' | 'PER_DIEM';
          invited_by: string;
          status?: 'pending' | 'accepted' | 'expired' | 'revoked';
        };
        Update: {
          org_id?: string;
          email?: string;
          role?: 'EMPLOYEE' | 'MANAGER' | 'LEAD' | 'CI' | 'TRAVELER' | 'PER_DIEM';
          invited_by?: string;
          status?: 'pending' | 'accepted' | 'expired' | 'revoked';
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
