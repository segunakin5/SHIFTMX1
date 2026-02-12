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
          status: 'PROPOSED' | 'ACCEPTED_BY_B' | 'REJECTED_BY_B' | 'APPROVED_BY_MANAGER' | 'REJECTED_BY_MANAGER';
          ai_analysis: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          initiator_id: string;
          target_shift_id: string;
          initiator_shift_id: string;
          target_employee_id: string;
          status: 'PROPOSED' | 'ACCEPTED_BY_B' | 'REJECTED_BY_B' | 'APPROVED_BY_MANAGER' | 'REJECTED_BY_MANAGER';
          ai_analysis?: string | null;
        };
        Update: {
          initiator_id?: string;
          target_shift_id?: string;
          initiator_shift_id?: string;
          target_employee_id?: string;
          status?: 'PROPOSED' | 'ACCEPTED_BY_B' | 'REJECTED_BY_B' | 'APPROVED_BY_MANAGER' | 'REJECTED_BY_MANAGER';
          ai_analysis?: string | null;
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
          type: 'TRADE_PROPOSAL' | 'TRADE_UPDATE' | 'MANAGER_ACTION' | 'RTO_UPDATE' | 'SHIFT_CLAIM';
          trade_id: string | null;
          read: boolean;
          created_at: string;
        };
        Insert: {
          recipient_id: string;
          message: string;
          title: string;
          type: 'TRADE_PROPOSAL' | 'TRADE_UPDATE' | 'MANAGER_ACTION' | 'RTO_UPDATE' | 'SHIFT_CLAIM';
          trade_id?: string | null;
          read: boolean;
        };
        Update: {
          recipient_id?: string;
          message?: string;
          title?: string;
          type?: 'TRADE_PROPOSAL' | 'TRADE_UPDATE' | 'MANAGER_ACTION' | 'RTO_UPDATE' | 'SHIFT_CLAIM';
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
          created_at: string;
          updated_at: string;
        };
        Insert: {
          department: string;
          min_lead_time_hours: number;
          allow_holiday_swaps: boolean;
          allow_cross_group_swaps: boolean;
          non_tradable_locations: string[];
        };
        Update: {
          department?: string;
          min_lead_time_hours?: number;
          allow_holiday_swaps?: boolean;
          allow_cross_group_swaps?: boolean;
          non_tradable_locations?: string[];
        };
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
}
