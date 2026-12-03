
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "candidate_feedback": {
                  Row: {
                    "author_id": string | null,"body": string,"candidate_id": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body": string,"candidate_id": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string,"candidate_id"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "candidate_feedback_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "candidate_feedback_candidate_id_fkey"
      columns: ["candidate_id"]
isOneToOne: false
      referencedRelation: "candidates"
      referencedColumns: ["id"]
    }
                  ]
                },"candidates": {
                  Row: {
                    "created_at": string,"email": string | null,"full_name": string,"id": string,"next_step": string | null,"next_step_date": string | null,"owner_id": string | null,"portfolio_url": string | null,"role_id": string | null,"source": string | null,"stage": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"full_name": string,"id"?: string,"next_step"?: string | null,"next_step_date"?: string | null,"owner_id"?: string | null,"portfolio_url"?: string | null,"role_id"?: string | null,"source"?: string | null,"stage"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"full_name"?: string,"id"?: string,"next_step"?: string | null,"next_step_date"?: string | null,"owner_id"?: string | null,"portfolio_url"?: string | null,"role_id"?: string | null,"source"?: string | null,"stage"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "candidates_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "candidates_role_id_fkey"
      columns: ["role_id"]
isOneToOne: false
      referencedRelation: "job_roles"
      referencedColumns: ["id"]
    }
                  ]
                },"checklist_items": {
                  Row: {
                    "category": string,"checklist_id": string,"done": boolean,"done_at": string | null,"done_by": string | null,"id": string,"position": number,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"checklist_id": string,"done"?: boolean,"done_at"?: string | null,"done_by"?: string | null,"id"?: string,"position"?: number,"title": string
                  }
                  Update: {
                    "category"?: string,"checklist_id"?: string,"done"?: boolean,"done_at"?: string | null,"done_by"?: string | null,"id"?: string,"position"?: number,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "checklist_items_checklist_id_fkey"
      columns: ["checklist_id"]
isOneToOne: false
      referencedRelation: "checklists"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "checklist_items_done_by_fkey"
      columns: ["done_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"checklist_templates": {
                  Row: {
                    "created_at": string,"id": string,"items": NonNullable<Json>,"kind": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"items"?: NonNullable<Json>,"kind": string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"items"?: NonNullable<Json>,"kind"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"checklists": {
                  Row: {
                    "created_at": string,"due_date": string | null,"id": string,"kind": string,"team_member_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"due_date"?: string | null,"id"?: string,"kind": string,"team_member_id": string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"due_date"?: string | null,"id"?: string,"kind"?: string,"team_member_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "checklists_team_member_id_fkey"
      columns: ["team_member_id"]
isOneToOne: false
      referencedRelation: "team_members"
      referencedColumns: ["id"]
    }
                  ]
                },"client_contacts": {
                  Row: {
                    "client_id": string,"created_at": string,"email": string | null,"id": string,"is_approval_contact": boolean,"is_primary": boolean,"job_title": string | null,"name": string,"phone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"email"?: string | null,"id"?: string,"is_approval_contact"?: boolean,"is_primary"?: boolean,"job_title"?: string | null,"name": string,"phone"?: string | null
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"email"?: string | null,"id"?: string,"is_approval_contact"?: boolean,"is_primary"?: boolean,"job_title"?: string | null,"name"?: string,"phone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "client_contacts_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    }
                  ]
                },"clients": {
                  Row: {
                    "agreed_scope": string | null,"contract_start": string | null,"created_at": string,"id": string,"name": string,"notes": string | null,"notice_date": string | null,"onboarding_completed_at": string | null,"onboarding_status": string,"owner_id": string | null,"renewal_date": string | null,"requires_approval": boolean,"services": (string)[],"shared_links": NonNullable<Json>,"status": string,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_scope"?: string | null,"contract_start"?: string | null,"created_at"?: string,"id"?: string,"name": string,"notes"?: string | null,"notice_date"?: string | null,"onboarding_completed_at"?: string | null,"onboarding_status"?: string,"owner_id"?: string | null,"renewal_date"?: string | null,"requires_approval"?: boolean,"services"?: (string)[],"shared_links"?: NonNullable<Json>,"status"?: string,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "agreed_scope"?: string | null,"contract_start"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"notice_date"?: string | null,"onboarding_completed_at"?: string | null,"onboarding_status"?: string,"owner_id"?: string | null,"renewal_date"?: string | null,"requires_approval"?: boolean,"services"?: (string)[],"shared_links"?: NonNullable<Json>,"status"?: string,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clients_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"hr_documents": {
                  Row: {
                    "category": string,"created_at": string,"file_path": string | null,"id": string,"restricted": boolean,"title": string,"url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"file_path"?: string | null,"id"?: string,"restricted"?: boolean,"title": string,"url"?: string | null
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"file_path"?: string | null,"id"?: string,"restricted"?: boolean,"title"?: string,"url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"integration_secrets": {
                  Row: {
                    "api_key": string,"provider": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "api_key": string,"provider": string,"updated_at"?: string
                  }
                  Update: {
                    "api_key"?: string,"provider"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"integration_status": {
                  Row: {
                    "connected_by": string | null,"enabled": boolean,"key_last4": string | null,"last_check_ok": boolean | null,"last_checked_at": string | null,"provider": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "connected_by"?: string | null,"enabled"?: boolean,"key_last4"?: string | null,"last_check_ok"?: boolean | null,"last_checked_at"?: string | null,"provider": string,"updated_at"?: string
                  }
                  Update: {
                    "connected_by"?: string | null,"enabled"?: boolean,"key_last4"?: string | null,"last_check_ok"?: boolean | null,"last_checked_at"?: string | null,"provider"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "integration_status_connected_by_fkey"
      columns: ["connected_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"invoices": {
                  Row: {
                    "amount": number,"client_id": string | null,"created_at": string,"currency": string,"document_url": string | null,"due_date": string | null,"file_path": string | null,"hours": number | null,"id": string,"invoice_number": string,"kind": string,"notes": string | null,"paid_at": string | null,"period_end": string | null,"period_start": string | null,"rate": number | null,"status": string,"team_member_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"client_id"?: string | null,"created_at"?: string,"currency": string,"document_url"?: string | null,"due_date"?: string | null,"file_path"?: string | null,"hours"?: number | null,"id"?: string,"invoice_number": string,"kind": string,"notes"?: string | null,"paid_at"?: string | null,"period_end"?: string | null,"period_start"?: string | null,"rate"?: number | null,"status"?: string,"team_member_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "amount"?: number,"client_id"?: string | null,"created_at"?: string,"currency"?: string,"document_url"?: string | null,"due_date"?: string | null,"file_path"?: string | null,"hours"?: number | null,"id"?: string,"invoice_number"?: string,"kind"?: string,"notes"?: string | null,"paid_at"?: string | null,"period_end"?: string | null,"period_start"?: string | null,"rate"?: number | null,"status"?: string,"team_member_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invoices_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invoices_team_member_id_fkey"
      columns: ["team_member_id"]
isOneToOne: false
      referencedRelation: "team_members"
      referencedColumns: ["id"]
    }
                  ]
                },"job_roles": {
                  Row: {
                    "created_at": string,"department": string | null,"description": string | null,"id": string,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"department"?: string | null,"description"?: string | null,"id"?: string,"status"?: string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"department"?: string | null,"description"?: string | null,"id"?: string,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"leads": {
                  Row: {
                    "agreed_scope": string | null,"apollo_id": string | null,"client_id": string | null,"company_name": string,"contact_name": string | null,"converted_at": string | null,"created_at": string,"created_by": string | null,"id": string,"job_title": string | null,"linkedin_url": string | null,"next_follow_up": string | null,"notes": string | null,"owner_id": string | null,"phone": string | null,"service_interest": string | null,"source": string,"stage": string,"updated_at": string,"website": string | null,"work_email": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_scope"?: string | null,"apollo_id"?: string | null,"client_id"?: string | null,"company_name": string,"contact_name"?: string | null,"converted_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"job_title"?: string | null,"linkedin_url"?: string | null,"next_follow_up"?: string | null,"notes"?: string | null,"owner_id"?: string | null,"phone"?: string | null,"service_interest"?: string | null,"source"?: string,"stage"?: string,"updated_at"?: string,"website"?: string | null,"work_email"?: string | null
                  }
                  Update: {
                    "agreed_scope"?: string | null,"apollo_id"?: string | null,"client_id"?: string | null,"company_name"?: string,"contact_name"?: string | null,"converted_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"job_title"?: string | null,"linkedin_url"?: string | null,"next_follow_up"?: string | null,"notes"?: string | null,"owner_id"?: string | null,"phone"?: string | null,"service_interest"?: string | null,"source"?: string,"stage"?: string,"updated_at"?: string,"website"?: string | null,"work_email"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "leads_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"leave_requests": {
                  Row: {
                    "created_at": string,"end_date": string,"id": string,"kind": string,"note": string | null,"start_date": string,"status": string,"team_member_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"end_date": string,"id"?: string,"kind"?: string,"note"?: string | null,"start_date": string,"status"?: string,"team_member_id": string
                  }
                  Update: {
                    "created_at"?: string,"end_date"?: string,"id"?: string,"kind"?: string,"note"?: string | null,"start_date"?: string,"status"?: string,"team_member_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leave_requests_team_member_id_fkey"
      columns: ["team_member_id"]
isOneToOne: false
      referencedRelation: "team_members"
      referencedColumns: ["id"]
    }
                  ]
                },"onboarding_links": {
                  Row: {
                    "client_id": string,"created_at": string,"created_by": string | null,"id": string,"revoked_at": string | null,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "client_id": string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"revoked_at"?: string | null,"token"?: string
                  }
                  Update: {
                    "client_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"revoked_at"?: string | null,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "onboarding_links_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "onboarding_links_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"posts": {
                  Row: {
                    "approval_channel": string | null,"approval_deadline": string | null,"approval_note": string | null,"approved_at": string | null,"approved_recorded_by": string | null,"asset_link": string | null,"caption": string | null,"client_id": string,"created_at": string,"draft_link": string | null,"id": string,"owner_id": string | null,"planned_date": string,"platform": string,"published_at": string | null,"published_url": string | null,"status": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approval_channel"?: string | null,"approval_deadline"?: string | null,"approval_note"?: string | null,"approved_at"?: string | null,"approved_recorded_by"?: string | null,"asset_link"?: string | null,"caption"?: string | null,"client_id": string,"created_at"?: string,"draft_link"?: string | null,"id"?: string,"owner_id"?: string | null,"planned_date": string,"platform": string,"published_at"?: string | null,"published_url"?: string | null,"status"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "approval_channel"?: string | null,"approval_deadline"?: string | null,"approval_note"?: string | null,"approved_at"?: string | null,"approved_recorded_by"?: string | null,"asset_link"?: string | null,"caption"?: string | null,"client_id"?: string,"created_at"?: string,"draft_link"?: string | null,"id"?: string,"owner_id"?: string | null,"planned_date"?: string,"platform"?: string,"published_at"?: string | null,"published_url"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "posts_approved_recorded_by_fkey"
      columns: ["approved_recorded_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "posts_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "active": boolean,"created_at": string,"email": string,"full_name": string,"id": string,"roles": (string)[]
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"email": string,"full_name"?: string,"id": string,"roles"?: (string)[]
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"roles"?: (string)[]
                  }
                  Relationships: [
                    
                  ]
                },"questionnaire_responses": {
                  Row: {
                    "answers": NonNullable<Json>,"client_id": string,"id": string,"link_id": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"submitted_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers": NonNullable<Json>,"client_id": string,"id"?: string,"link_id"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"submitted_at"?: string
                  }
                  Update: {
                    "answers"?: NonNullable<Json>,"client_id"?: string,"id"?: string,"link_id"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"submitted_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "questionnaire_responses_client_id_fkey"
      columns: ["client_id"]
isOneToOne: false
      referencedRelation: "clients"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questionnaire_responses_link_id_fkey"
      columns: ["link_id"]
isOneToOne: false
      referencedRelation: "onboarding_links"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "questionnaire_responses_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"team_member_private": {
                  Row: {
                    "compensation": string | null,"contract_file_path": string | null,"contract_url": string | null,"private_notes": string | null,"team_member_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "compensation"?: string | null,"contract_file_path"?: string | null,"contract_url"?: string | null,"private_notes"?: string | null,"team_member_id": string,"updated_at"?: string
                  }
                  Update: {
                    "compensation"?: string | null,"contract_file_path"?: string | null,"contract_url"?: string | null,"private_notes"?: string | null,"team_member_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_member_private_team_member_id_fkey"
      columns: ["team_member_id"]
isOneToOne: true
      referencedRelation: "team_members"
      referencedColumns: ["id"]
    }
                  ]
                },"team_members": {
                  Row: {
                    "created_at": string,"department": string | null,"email": string | null,"employment_type": string,"end_date": string | null,"full_name": string,"id": string,"location": string | null,"profile_id": string | null,"role_title": string | null,"start_date": string | null,"status": string,"timezone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"department"?: string | null,"email"?: string | null,"employment_type"?: string,"end_date"?: string | null,"full_name": string,"id"?: string,"location"?: string | null,"profile_id"?: string | null,"role_title"?: string | null,"start_date"?: string | null,"status"?: string,"timezone"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"department"?: string | null,"email"?: string | null,"employment_type"?: string,"end_date"?: string | null,"full_name"?: string,"id"?: string,"location"?: string | null,"profile_id"?: string | null,"role_title"?: string | null,"start_date"?: string | null,"status"?: string,"timezone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "team_members_profile_id_fkey"
      columns: ["profile_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "convert_lead_to_client":
{ Args: { "p_existing_client_id"?: string,"p_lead_id": string,"p_scope"?: string }; Returns: string
                           },
"has_role":
{ Args: { "r": string }; Returns: boolean
                           },
"is_staff":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"questionnaire_lookup":
{ Args: { "p_token": string }; Returns: {
              "already_submitted": boolean,"client_name": string
            }[]
                           },
"questionnaire_submit":
{ Args: { "p_answers": Json,"p_token": string }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
