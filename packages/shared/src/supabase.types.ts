export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: '14.5';
  };
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      lab_environments: {
        Row: {
          base_url: string;
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          organization_id: string;
          owner_id: string | null;
          reset_at: string | null;
          scenario_version: string;
          seed_version: string;
          status: string;
          team_id: string | null;
          type: string;
          updated_at: string;
        };
        Insert: {
          base_url?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          organization_id: string;
          owner_id?: string | null;
          reset_at?: string | null;
          scenario_version?: string;
          seed_version?: string;
          status?: string;
          team_id?: string | null;
          type?: string;
          updated_at?: string;
        };
        Update: {
          base_url?: string;
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          organization_id?: string;
          owner_id?: string | null;
          reset_at?: string | null;
          scenario_version?: string;
          seed_version?: string;
          status?: string;
          team_id?: string | null;
          type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'lab_environments_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lab_environments_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lab_environments_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      ground_truth: {
        Row: {
          created_at: string;
          data_scope: string;
          evidence_requirements: Json;
          id: string;
          proof_of_exploitation: string;
          references: string[];
          remediation_code: string;
          reproduction_steps: Json;
          scenario_id: string;
          security_invariant: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          data_scope?: string;
          evidence_requirements?: Json;
          id?: string;
          proof_of_exploitation: string;
          references?: string[];
          remediation_code: string;
          reproduction_steps?: Json;
          scenario_id: string;
          security_invariant: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          data_scope?: string;
          evidence_requirements?: Json;
          id?: string;
          proof_of_exploitation?: string;
          references?: string[];
          remediation_code?: string;
          reproduction_steps?: Json;
          scenario_id?: string;
          security_invariant?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      lab_assignments: {
        Row: {
          activated_at: string | null;
          completed_at: string | null;
          created_at: string;
          due_date: string | null;
          faculty_id: string | null;
          id: string;
          lab_environment_id: string | null;
          organization_id: string;
          scenario_id: string;
          scenario_version: string;
          status: string;
          student_id: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          activated_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          due_date?: string | null;
          faculty_id?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id: string;
          scenario_id: string;
          scenario_version?: string;
          status?: string;
          student_id?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          activated_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          due_date?: string | null;
          faculty_id?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id?: string;
          scenario_id?: string;
          scenario_version?: string;
          status?: string;
          student_id?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'lab_assignments_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lab_assignments_faculty_id_fkey';
            columns: ['faculty_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lab_assignments_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'lab_assignments_lab_environment_id_fkey';
            columns: ['lab_environment_id'];
            isOneToOne: false;
            referencedRelation: 'lab_environments';
            referencedColumns: ['id'];
          },
        ];
      };
      activities: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          lab_environment_id: string | null;
          organization_id: string;
          summary: string;
          target_resource_id: string;
          target_resource_type: string;
          type: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          details?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id: string;
          summary: string;
          target_resource_id: string;
          target_resource_type: string;
          type: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id?: string;
          summary?: string;
          target_resource_id?: string;
          target_resource_type?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'activities_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'activities_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      api_keys: {
        Row: {
          created_at: string;
          expires_at: string | null;
          id: string;
          key_hash: string;
          name: string;
          organization_id: string;
          prefix: string;
          scopes: string[];
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          key_hash: string;
          name: string;
          organization_id: string;
          prefix: string;
          scopes?: string[];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          expires_at?: string | null;
          id?: string;
          key_hash?: string;
          name?: string;
          organization_id?: string;
          prefix?: string;
          scopes?: string[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'api_keys_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          diff: Json | null;
          id: string;
          ip_address: string | null;
          organization_id: string;
          resource_id: string | null;
          resource_type: string;
          user_agent: string | null;
        };
        Insert: {
          action: string;
          actor_id?: string | null;
          created_at?: string;
          diff?: Json | null;
          id?: string;
          ip_address?: string | null;
          organization_id: string;
          resource_id?: string | null;
          resource_type: string;
          user_agent?: string | null;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          diff?: Json | null;
          id?: string;
          ip_address?: string | null;
          organization_id?: string;
          resource_id?: string | null;
          resource_type?: string;
          user_agent?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_logs_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'audit_logs_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      companies: {
        Row: {
          address: Json | null;
          annual_revenue: number | null;
          created_at: string;
          domain: string | null;
          id: string;
          industry: string | null;
          name: string;
          organization_id: string;
          owner_id: string | null;
          phone: string | null;
          size: string | null;
          tier: string;
          updated_at: string;
        };
        Insert: {
          address?: Json | null;
          annual_revenue?: number | null;
          created_at?: string;
          domain?: string | null;
          id?: string;
          industry?: string | null;
          name: string;
          organization_id: string;
          owner_id?: string | null;
          phone?: string | null;
          size?: string | null;
          tier?: string;
          updated_at?: string;
        };
        Update: {
          address?: Json | null;
          annual_revenue?: number | null;
          created_at?: string;
          domain?: string | null;
          id?: string;
          industry?: string | null;
          name?: string;
          organization_id?: string;
          owner_id?: string | null;
          phone?: string | null;
          size?: string | null;
          tier?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'companies_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'companies_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      contacts: {
        Row: {
          company_id: string | null;
          created_at: string;
          department: string | null;
          email: string;
          first_name: string;
          id: string;
          last_name: string;
          organization_id: string;
          owner_id: string | null;
          phone: string | null;
          title: string | null;
          updated_at: string;
        };
        Insert: {
          company_id?: string | null;
          created_at?: string;
          department?: string | null;
          email: string;
          first_name: string;
          id?: string;
          last_name: string;
          organization_id: string;
          owner_id?: string | null;
          phone?: string | null;
          title?: string | null;
          updated_at?: string;
        };
        Update: {
          company_id?: string | null;
          created_at?: string;
          department?: string | null;
          email?: string;
          first_name?: string;
          id?: string;
          last_name?: string;
          organization_id?: string;
          owner_id?: string | null;
          phone?: string | null;
          title?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'contacts_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'contacts_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'contacts_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      deals: {
        Row: {
          amount: number;
          approval_status: string;
          approved_at: string | null;
          approved_by_id: string | null;
          company_id: string | null;
          contact_id: string | null;
          created_at: string;
          expected_close_date: string | null;
          id: string;
          lab_environment_id: string | null;
          organization_id: string;
          owner_id: string;
          pipeline_id: string;
          stage_id: string;
          status: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          amount?: number;
          approval_status?: string;
          approved_at?: string | null;
          approved_by_id?: string | null;
          company_id?: string | null;
          contact_id?: string | null;
          created_at?: string;
          expected_close_date?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id: string;
          owner_id: string;
          pipeline_id: string;
          stage_id: string;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          approval_status?: string;
          approved_at?: string | null;
          approved_by_id?: string | null;
          company_id?: string | null;
          contact_id?: string | null;
          created_at?: string;
          expected_close_date?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id?: string;
          owner_id?: string;
          pipeline_id?: string;
          stage_id?: string;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'deals_approved_by_id_fkey';
            columns: ['approved_by_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deals_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deals_contact_id_fkey';
            columns: ['contact_id'];
            isOneToOne: false;
            referencedRelation: 'contacts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deals_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deals_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deals_pipeline_id_fkey';
            columns: ['pipeline_id'];
            isOneToOne: false;
            referencedRelation: 'pipelines';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'deals_stage_id_fkey';
            columns: ['stage_id'];
            isOneToOne: false;
            referencedRelation: 'pipeline_stages';
            referencedColumns: ['id'];
          },
        ];
      };
      document_shares: {
        Row: {
          created_at: string;
          document_id: string;
          id: string;
          permission: string;
          shared_with_user_id: string;
        };
        Insert: {
          created_at?: string;
          document_id: string;
          id?: string;
          permission?: string;
          shared_with_user_id: string;
        };
        Update: {
          created_at?: string;
          document_id?: string;
          id?: string;
          permission?: string;
          shared_with_user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'document_shares_document_id_fkey';
            columns: ['document_id'];
            isOneToOne: false;
            referencedRelation: 'documents';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'document_shares_shared_with_user_id_fkey';
            columns: ['shared_with_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      documents: {
        Row: {
          created_at: string;
          filename: string;
          id: string;
          is_restricted: boolean;
          lab_environment_id: string | null;
          mime_type: string;
          organization_id: string;
          owner_id: string;
          size_bytes: number;
          storage_path: string;
          target_resource_id: string | null;
          target_resource_type: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          filename: string;
          id?: string;
          is_restricted?: boolean;
          lab_environment_id?: string | null;
          mime_type: string;
          organization_id: string;
          owner_id: string;
          size_bytes: number;
          storage_path: string;
          target_resource_id?: string | null;
          target_resource_type?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          filename?: string;
          id?: string;
          is_restricted?: boolean;
          lab_environment_id?: string | null;
          mime_type?: string;
          organization_id?: string;
          owner_id?: string;
          size_bytes?: number;
          storage_path?: string;
          target_resource_id?: string | null;
          target_resource_type?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'documents_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'documents_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      faculty_users: {
        Row: {
          created_at: string;
          id: string;
          role: string;
        };
        Insert: {
          created_at?: string;
          id: string;
          role?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'faculty_users_id_fkey';
            columns: ['id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      finding_evidence: {
        Row: {
          created_at: string;
          filename: string;
          finding_id: string;
          id: string;
          mime_type: string;
          size_bytes: number;
          storage_path: string;
        };
        Insert: {
          created_at?: string;
          filename: string;
          finding_id: string;
          id?: string;
          mime_type: string;
          size_bytes: number;
          storage_path: string;
        };
        Update: {
          created_at?: string;
          filename?: string;
          finding_id?: string;
          id?: string;
          mime_type?: string;
          size_bytes?: number;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'finding_evidence_finding_id_fkey';
            columns: ['finding_id'];
            isOneToOne: false;
            referencedRelation: 'security_findings';
            referencedColumns: ['id'];
          },
        ];
      };
      finding_revisions: {
        Row: {
          clarification_text: string;
          created_at: string;
          finding_id: string;
          id: string;
          revision_number: number;
          submitted_by: string;
          updated_poc: string | null;
        };
        Insert: {
          clarification_text: string;
          created_at?: string;
          finding_id: string;
          id?: string;
          revision_number: number;
          submitted_by: string;
          updated_poc?: string | null;
        };
        Update: {
          clarification_text?: string;
          created_at?: string;
          finding_id?: string;
          id?: string;
          revision_number?: number;
          submitted_by?: string;
          updated_poc?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'finding_revisions_finding_id_fkey';
            columns: ['finding_id'];
            isOneToOne: false;
            referencedRelation: 'security_findings';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'finding_revisions_submitted_by_fkey';
            columns: ['submitted_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      lab_operations: {
        Row: {
          created_at: string;
          id: string;
          operation_type: string;
          operator_id: string;
          parameters: Json | null;
          status: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          operation_type: string;
          operator_id: string;
          parameters?: Json | null;
          status?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          operation_type?: string;
          operator_id?: string;
          parameters?: Json | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'lab_operations_operator_id_fkey';
            columns: ['operator_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      leads: {
        Row: {
          company_name: string;
          converted_at: string | null;
          converted_by_id: string | null;
          converted_company_id: string | null;
          converted_contact_id: string | null;
          converted_deal_id: string | null;
          created_at: string;
          email: string;
          estimated_value: number | null;
          first_name: string;
          id: string;
          lab_environment_id: string | null;
          last_name: string;
          organization_id: string;
          owner_id: string;
          phone: string | null;
          score: number;
          source: string | null;
          status: string;
          team_id: string | null;
          updated_at: string;
        };
        Insert: {
          company_name: string;
          converted_at?: string | null;
          converted_by_id?: string | null;
          converted_company_id?: string | null;
          converted_contact_id?: string | null;
          converted_deal_id?: string | null;
          created_at?: string;
          email: string;
          estimated_value?: number | null;
          first_name: string;
          id?: string;
          lab_environment_id?: string | null;
          last_name: string;
          organization_id: string;
          owner_id: string;
          phone?: string | null;
          score?: number;
          source?: string | null;
          status?: string;
          team_id?: string | null;
          updated_at?: string;
        };
        Update: {
          company_name?: string;
          converted_at?: string | null;
          converted_by_id?: string | null;
          converted_company_id?: string | null;
          converted_contact_id?: string | null;
          converted_deal_id?: string | null;
          created_at?: string;
          email?: string;
          estimated_value?: number | null;
          first_name?: string;
          id?: string;
          lab_environment_id?: string | null;
          last_name?: string;
          organization_id?: string;
          owner_id?: string;
          phone?: string | null;
          score?: number;
          source?: string | null;
          status?: string;
          team_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'fk_leads_converted_deal';
            columns: ['converted_deal_id'];
            isOneToOne: false;
            referencedRelation: 'deals';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'leads_converted_by_id_fkey';
            columns: ['converted_by_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'leads_converted_company_id_fkey';
            columns: ['converted_company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'leads_converted_contact_id_fkey';
            columns: ['converted_contact_id'];
            isOneToOne: false;
            referencedRelation: 'contacts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'leads_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'leads_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'leads_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          body: string;
          created_at: string;
          id: string;
          is_read: boolean;
          metadata: Json | null;
          organization_id: string;
          title: string;
          type: string;
          user_id: string;
        };
        Insert: {
          body: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          metadata?: Json | null;
          organization_id: string;
          title: string;
          type?: string;
          user_id: string;
        };
        Update: {
          body?: string;
          created_at?: string;
          id?: string;
          is_read?: boolean;
          metadata?: Json | null;
          organization_id?: string;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      organization_memberships: {
        Row: {
          created_at: string;
          id: string;
          organization_id: string;
          role_id: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          organization_id: string;
          role_id: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          organization_id?: string;
          role_id?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'organization_memberships_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'organization_memberships_role_id_fkey';
            columns: ['role_id'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'organization_memberships_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      organizations: {
        Row: {
          created_at: string;
          domain: string | null;
          id: string;
          name: string;
          settings: Json;
          slug: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          domain?: string | null;
          id?: string;
          name: string;
          settings?: Json;
          slug: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          domain?: string | null;
          id?: string;
          name?: string;
          settings?: Json;
          slug?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      permissions: {
        Row: {
          code: string;
          created_at: string;
          description: string | null;
          id: string;
          module: string;
        };
        Insert: {
          code: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          module: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          module?: string;
        };
        Relationships: [];
      };
      pipeline_stages: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          order_index: number;
          pipeline_id: string;
          probability: number;
          sla_days: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          order_index?: number;
          pipeline_id: string;
          probability?: number;
          sla_days?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          order_index?: number;
          pipeline_id?: string;
          probability?: number;
          sla_days?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pipeline_stages_pipeline_id_fkey';
            columns: ['pipeline_id'];
            isOneToOne: false;
            referencedRelation: 'pipelines';
            referencedColumns: ['id'];
          },
        ];
      };
      pipelines: {
        Row: {
          created_at: string;
          id: string;
          is_default: boolean;
          name: string;
          organization_id: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_default?: boolean;
          name: string;
          organization_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_default?: boolean;
          name?: string;
          organization_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'pipelines_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          email: string;
          first_name: string;
          id: string;
          is_super_admin: boolean;
          last_name: string;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          email: string;
          first_name: string;
          id: string;
          is_super_admin?: boolean;
          last_name: string;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          email?: string;
          first_name?: string;
          id?: string;
          is_super_admin?: boolean;
          last_name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      role_permissions: {
        Row: {
          permission_id: string;
          role_id: string;
        };
        Insert: {
          permission_id: string;
          role_id: string;
        };
        Update: {
          permission_id?: string;
          role_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'role_permissions_permission_id_fkey';
            columns: ['permission_id'];
            isOneToOne: false;
            referencedRelation: 'permissions';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'role_permissions_role_id_fkey';
            columns: ['role_id'];
            isOneToOne: false;
            referencedRelation: 'roles';
            referencedColumns: ['id'];
          },
        ];
      };
      roles: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          is_system: boolean;
          name: string;
          organization_id: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_system?: boolean;
          name: string;
          organization_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          is_system?: boolean;
          name?: string;
          organization_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'roles_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      security_findings: {
        Row: {
          created_at: string;
          description: string;
          faculty_feedback: string | null;
          http_method: string;
          id: string;
          impact_assessment: string;
          organization_id: string;
          poc_payload: string;
          remediation: string | null;
          reproduction_steps: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          score: number | null;
          severity: string;
          status: string;
          student_id: string;
          target_endpoint: string;
          title: string;
          updated_at: string;
          vulnerability_type: string;
        };
        Insert: {
          created_at?: string;
          description: string;
          faculty_feedback?: string | null;
          http_method: string;
          id?: string;
          impact_assessment: string;
          organization_id: string;
          poc_payload: string;
          remediation?: string | null;
          reproduction_steps: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          score?: number | null;
          severity: string;
          status?: string;
          student_id: string;
          target_endpoint: string;
          title: string;
          updated_at?: string;
          vulnerability_type: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          faculty_feedback?: string | null;
          http_method?: string;
          id?: string;
          impact_assessment?: string;
          organization_id?: string;
          poc_payload?: string;
          remediation?: string | null;
          reproduction_steps?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          score?: number | null;
          severity?: string;
          status?: string;
          student_id?: string;
          target_endpoint?: string;
          title?: string;
          updated_at?: string;
          vulnerability_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'security_findings_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'security_findings_reviewed_by_fkey';
            columns: ['reviewed_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'security_findings_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      security_scenarios: {
        Row: {
          category: string;
          created_at: string;
          cwe_mapping: string;
          description: string;
          difficulty: string;
          id: string;
          is_active: boolean;
          owasp_mapping: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          category: string;
          created_at?: string;
          cwe_mapping: string;
          description: string;
          difficulty: string;
          id: string;
          is_active?: boolean;
          owasp_mapping: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          cwe_mapping?: string;
          description?: string;
          difficulty?: string;
          id?: string;
          is_active?: boolean;
          owasp_mapping?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      tasks: {
        Row: {
          assigned_to: string;
          created_at: string;
          creator_id: string;
          description: string | null;
          due_date: string | null;
          id: string;
          lab_environment_id: string | null;
          organization_id: string;
          priority: string;
          status: string;
          target_resource_id: string | null;
          target_resource_type: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          assigned_to: string;
          created_at?: string;
          creator_id: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id: string;
          priority?: string;
          status?: string;
          target_resource_id?: string | null;
          target_resource_type?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          assigned_to?: string;
          created_at?: string;
          creator_id?: string;
          description?: string | null;
          due_date?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id?: string;
          priority?: string;
          status?: string;
          target_resource_id?: string | null;
          target_resource_type?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'tasks_assigned_to_fkey';
            columns: ['assigned_to'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tasks_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tasks_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      team_members: {
        Row: {
          created_at: string;
          team_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          team_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          team_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'team_members_team_id_fkey';
            columns: ['team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'team_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      teams: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          leader_id: string | null;
          name: string;
          organization_id: string;
          parent_team_id: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          leader_id?: string | null;
          name: string;
          organization_id: string;
          parent_team_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          leader_id?: string | null;
          name?: string;
          organization_id?: string;
          parent_team_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'teams_leader_id_fkey';
            columns: ['leader_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'teams_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'teams_parent_team_id_fkey';
            columns: ['parent_team_id'];
            isOneToOne: false;
            referencedRelation: 'teams';
            referencedColumns: ['id'];
          },
        ];
      };
      ticket_internal_notes: {
        Row: {
          author_id: string;
          created_at: string;
          id: string;
          note: string;
          ticket_id: string;
        };
        Insert: {
          author_id: string;
          created_at?: string;
          id?: string;
          note: string;
          ticket_id: string;
        };
        Update: {
          author_id?: string;
          created_at?: string;
          id?: string;
          note?: string;
          ticket_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ticket_internal_notes_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ticket_internal_notes_ticket_id_fkey';
            columns: ['ticket_id'];
            isOneToOne: false;
            referencedRelation: 'tickets';
            referencedColumns: ['id'];
          },
        ];
      };
      ticket_messages: {
        Row: {
          attachments: Json | null;
          created_at: string;
          id: string;
          message: string;
          sender_id: string;
          ticket_id: string;
        };
        Insert: {
          attachments?: Json | null;
          created_at?: string;
          id?: string;
          message: string;
          sender_id: string;
          ticket_id: string;
        };
        Update: {
          attachments?: Json | null;
          created_at?: string;
          id?: string;
          message?: string;
          sender_id?: string;
          ticket_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ticket_messages_sender_id_fkey';
            columns: ['sender_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ticket_messages_ticket_id_fkey';
            columns: ['ticket_id'];
            isOneToOne: false;
            referencedRelation: 'tickets';
            referencedColumns: ['id'];
          },
        ];
      };
      tickets: {
        Row: {
          assigned_to: string | null;
          company_id: string | null;
          contact_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          lab_environment_id: string | null;
          organization_id: string;
          priority: string;
          sla_due_at: string | null;
          status: string;
          subject: string;
          ticket_number: number;
          updated_at: string;
        };
        Insert: {
          assigned_to?: string | null;
          company_id?: string | null;
          contact_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id: string;
          priority?: string;
          sla_due_at?: string | null;
          status?: string;
          subject: string;
          ticket_number?: number;
          updated_at?: string;
        };
        Update: {
          assigned_to?: string | null;
          company_id?: string | null;
          contact_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          lab_environment_id?: string | null;
          organization_id?: string;
          priority?: string;
          sla_due_at?: string | null;
          status?: string;
          subject?: string;
          ticket_number?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'tickets_assigned_to_fkey';
            columns: ['assigned_to'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tickets_company_id_fkey';
            columns: ['company_id'];
            isOneToOne: false;
            referencedRelation: 'companies';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tickets_contact_id_fkey';
            columns: ['contact_id'];
            isOneToOne: false;
            referencedRelation: 'contacts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'tickets_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      webhooks: {
        Row: {
          created_at: string;
          events: string[];
          id: string;
          is_active: boolean;
          organization_id: string;
          secret_hash: string;
          updated_at: string;
          url: string;
        };
        Insert: {
          created_at?: string;
          events?: string[];
          id?: string;
          is_active?: boolean;
          organization_id: string;
          secret_hash: string;
          updated_at?: string;
          url: string;
        };
        Update: {
          created_at?: string;
          events?: string[];
          id?: string;
          is_active?: boolean;
          organization_id?: string;
          secret_hash?: string;
          updated_at?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'webhooks_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      get_my_organization_ids: { Args: never; Returns: string[] };
      has_org_permission: {
        Args: { perm_code: string; target_org_id: string };
        Returns: boolean;
      };
      is_faculty: { Args: never; Returns: boolean };
      is_org_member: { Args: { target_org_id: string }; Returns: boolean };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
