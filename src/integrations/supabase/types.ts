export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      attendance_appeals: {
        Row: {
          created_at: string
          id: string
          message: string
          response: string
          session_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: string
          response?: string
          session_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          response?: string
          session_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_appeals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "attendance_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_appeals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_evidence: {
        Row: {
          accuracy_m: number
          captured_at: string
          id: string
          latitude: number
          longitude: number
          phase: string
          photo_hash: string
          photo_path: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          accuracy_m: number
          captured_at?: string
          id?: string
          latitude: number
          longitude: number
          phase: string
          photo_hash: string
          photo_path: string
          session_id: string
          user_id: string
        }
        Update: {
          accuracy_m?: number
          captured_at?: string
          id?: string
          latitude?: number
          longitude?: number
          phase?: string
          photo_hash?: string
          photo_path?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_evidence_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "attendance_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_evidence_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_sessions: {
        Row: {
          created_at: string
          ended_at: string | null
          gym_id: string
          id: string
          min_minutes: number
          reason: string
          started_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          gym_id: string
          id?: string
          min_minutes: number
          reason?: string
          started_at?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          gym_id?: string
          id?: string
          min_minutes?: number
          reason?: string
          started_at?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_sessions_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          detail: NonNullable<Json>
          entity_id: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          entity_id?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          detail?: NonNullable<Json>
          entity_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_conversations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          language: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          language?: string
          role: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          language?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "coach_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "coach_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_items: {
        Row: {
          calories: number
          carbs: number
          estimated: boolean
          fat: number
          id: string
          name: string
          preparation: string
          protein: number
          serving_g: number
          serving_label: string
          source: string
        }
        ComputedFields: never
        Insert: {
          calories: number
          carbs: number
          estimated?: boolean
          fat: number
          id?: string
          name: string
          preparation: string
          protein: number
          serving_g: number
          serving_label: string
          source: string
        }
        Update: {
          calories?: number
          carbs?: number
          estimated?: boolean
          fat?: number
          id?: string
          name?: string
          preparation?: string
          protein?: number
          serving_g?: number
          serving_label?: string
          source?: string
        }
        Relationships: []
      }
      food_logs: {
        Row: {
          created_at: string
          food_id: string
          id: string
          log_date: string
          meal: string
          servings: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          food_id: string
          id?: string
          log_date: string
          meal: string
          servings: number
          user_id: string
        }
        Update: {
          created_at?: string
          food_id?: string
          id?: string
          log_date?: string
          meal?: string
          servings?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_logs_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "food_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gym_memberships: {
        Row: {
          gym_id: string
          id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          gym_id: string
          id?: string
          status?: string
          user_id: string
        }
        Update: {
          gym_id?: string
          id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gym_memberships_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gym_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      gyms: {
        Row: {
          address: string
          created_at: string | null
          id: string
          latitude: number
          longitude: number
          name: string
          operating_hours: string
          owner_id: string | null
          radius_m: number
          status: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string | null
          id?: string
          latitude: number
          longitude: number
          name: string
          operating_hours?: string
          owner_id?: string | null
          radius_m?: number
          status?: string
        }
        Update: {
          address?: string
          created_at?: string | null
          id?: string
          latitude?: number
          longitude?: number
          name?: string
          operating_hours?: string
          owner_id?: string | null
          radius_m?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gyms_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      league_attendance: {
        Row: {
          attendance_date: string
          id: string
          league_id: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attendance_date: string
          id?: string
          league_id: string
          session_id: string
          user_id: string
        }
        Update: {
          attendance_date?: string
          id?: string
          league_id?: string
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_attendance_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "attendance_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_attendance_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      league_invitations: {
        Row: {
          expires_at: string
          id: string
          league_id: string
          recipient_id: string | null
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string
          id?: string
          league_id: string
          recipient_id?: string | null
          sender_id: string
          status?: string
        }
        Update: {
          expires_at?: string
          id?: string
          league_id?: string
          recipient_id?: string | null
          sender_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_invitations_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_invitations_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_invitations_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      league_members: {
        Row: {
          display_name: string
          id: string
          joined_at: string
          league_id: string
          rules: NonNullable<Json>
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          display_name: string
          id?: string
          joined_at?: string
          league_id: string
          rules: NonNullable<Json>
          status?: string
          user_id: string
        }
        Update: {
          display_name?: string
          id?: string
          joined_at?: string
          league_id?: string
          rules?: NonNullable<Json>
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "league_members_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "league_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      league_settlements: {
        Row: {
          created_at: string
          eligible_count: number
          fallback: boolean
          id: string
          league_id: string
          pool_paise: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          eligible_count: number
          fallback?: boolean
          id?: string
          league_id: string
          pool_paise: number
        }
        Update: {
          created_at?: string
          eligible_count?: number
          fallback?: boolean
          id?: string
          league_id?: string
          pool_paise?: number
        }
        Relationships: [
          {
            foreignKeyName: "league_settlements_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: true
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      leagues: {
        Row: {
          created_at: string
          demo: boolean
          deposit_paise: number
          description: string
          end_date: string
          format: string
          gym_id: string | null
          id: string
          invite_code: string
          max_members: number
          min_minutes: number
          name: string
          owner_id: string | null
          reward_description: string
          reward_method: string
          schedule_days: number[]
          start_date: string
          status: string
          timezone: string
          visibility: string
          workouts_per_week: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          demo?: boolean
          deposit_paise?: number
          description?: string
          end_date: string
          format: string
          gym_id?: string | null
          id?: string
          invite_code?: string
          max_members?: number
          min_minutes?: number
          name: string
          owner_id?: string | null
          reward_description?: string
          reward_method?: string
          schedule_days?: number[]
          start_date: string
          status?: string
          timezone?: string
          visibility?: string
          workouts_per_week?: number
        }
        Update: {
          created_at?: string
          demo?: boolean
          deposit_paise?: number
          description?: string
          end_date?: string
          format?: string
          gym_id?: string | null
          id?: string
          invite_code?: string
          max_members?: number
          min_minutes?: number
          name?: string
          owner_id?: string | null
          reward_description?: string
          reward_method?: string
          schedule_days?: number[]
          start_date?: string
          status?: string
          timezone?: string
          visibility?: string
          workouts_per_week?: number
        }
        Relationships: [
          {
            foreignKeyName: "leagues_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leagues_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          dedupe_key: string | null
          id: string
          read: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          dedupe_key?: string | null
          id?: string
          read?: boolean
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          dedupe_key?: string | null
          id?: string
          read?: boolean
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrition_goals: {
        Row: {
          calories: number
          carbs: number
          enabled: boolean
          fat: number
          protein: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calories?: number
          carbs?: number
          enabled?: boolean
          fat?: number
          protein?: number
          user_id: string
        }
        Update: {
          calories?: number
          carbs?: number
          enabled?: boolean
          fat?: number
          protein?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          dietary_preferences: string
          display_name: string
          experience: string
          frequency: number
          goals: string[]
          gym_id: string | null
          height: number | null
          id: string
          language: string
          notification_enabled: boolean
          onboarded: boolean
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          dietary_preferences?: string
          display_name?: string
          experience?: string
          frequency?: number
          goals?: string[]
          gym_id?: string | null
          height?: number | null
          id: string
          language?: string
          notification_enabled?: boolean
          onboarded?: boolean
          weight?: number | null
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          dietary_preferences?: string
          display_name?: string
          experience?: string
          frequency?: number
          goals?: string[]
          gym_id?: string | null
          height?: number | null
          id?: string
          language?: string
          notification_enabled?: boolean
          onboarded?: boolean
          weight?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_gym_id_fkey"
            columns: ["gym_id"]
            isOneToOne: false
            referencedRelation: "gyms"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          amount_paise: number
          description: string
          id: string
          league_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          description: string
          id?: string
          league_id: string
          user_id: string
        }
        Update: {
          amount_paise?: number
          description?: string
          id?: string
          league_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rewards_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rewards_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: string
          user_id: string
        }
        Update: {
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount_paise: number
          created_at: string
          description: string
          id: string
          kind: string
          league_id: string | null
          reference: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paise: number
          created_at?: string
          description: string
          id?: string
          kind: string
          league_id?: string | null
          reference: string
          user_id: string
        }
        Update: {
          amount_paise?: number
          created_at?: string
          description?: string
          id?: string
          kind?: string
          league_id?: string | null
          reference?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wallet_transactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_completions: {
        Row: {
          created_at: string
          exercise_id: string
          user_id: string
          workout_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exercise_id: string
          user_id: string
          workout_date: string
        }
        Update: {
          created_at?: string
          exercise_id?: string
          user_id?: string
          workout_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_completions_exercise_id_user_id_fkey"
            columns: ["exercise_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workout_exercises"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "workout_completions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_exercises: {
        Row: {
          created_at: string
          days: number[]
          id: string
          name: string
          notes: string
          reps: string
          sets: number
          tutorial_url: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          days?: number[]
          id?: string
          name: string
          notes?: string
          reps: string
          sets: number
          tutorial_url?: string
          user_id: string
        }
        Update: {
          created_at?: string
          days?: number[]
          id?: string
          name?: string
          notes?: string
          reps?: string
          sets?: number
          tutorial_url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_trial_credits: {
        Args: { amount: number; request_id: string }
        Returns: undefined
      }
      athlete_progress: { Args: Record<PropertyKey, never>; Returns: Json }
      athlete_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      attendance_action: {
        Args: {
          accuracy: number
          gid: string
          hash: string
          lat: number
          lon: number
          path: string
          phase: string
          sid: string
        }
        Returns: string
      }
      create_league: { Args: { payload: Json }; Returns: string }
      edit_gym: { Args: { gid: string; payload: Json }; Returns: undefined }
      has_role: { Args: { r: string; uid: string }; Returns: boolean }
      haversine: {
        Args: { a: number; b: number; c: number; d: number }
        Returns: number
      }
      invited_league: {
        Args: { code: string }
        Returns: {
          created_at: string
          demo: boolean
          deposit_paise: number
          description: string
          end_date: string
          format: string
          gym_id: string | null
          id: string
          invite_code: string
          max_members: number
          min_minutes: number
          name: string
          owner_id: string | null
          reward_description: string
          reward_method: string
          schedule_days: number[]
          start_date: string
          status: string
          timezone: string
          visibility: string
          workouts_per_week: number
        }[]
        SetofOptions: {
          from: "*"
          to: "leagues"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      join_league: { Args: { code?: string; lid: string }; Returns: undefined }
      league_scores: {
        Args: { lid: string }
        Returns: {
          display_name: string
          qualified: boolean
          required: number
          score: number
          user_id: string
          visits: number
        }[]
      }
      leave_league: { Args: { lid: string }; Returns: undefined }
      manage_gym: {
        Args: { action: string; gid: string; member?: string }
        Returns: undefined
      }
      my_league_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      publish_league: { Args: { lid: string }; Returns: undefined }
      record_league_visit: { Args: { sid: string }; Returns: undefined }
      refresh_workout_notifications: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      review_attendance: {
        Args: { decision: string; explanation: string; sid: string }
        Returns: undefined
      }
      server_attendance_action: {
        Args: {
          accuracy: number
          actor: string
          gid: string
          hash: string
          lat: number
          lon: number
          path: string
          phase: string
          sid: string
        }
        Returns: string
      }
      set_league_review: { Args: { lid: string }; Returns: undefined }
      settle_league: {
        Args: { cancel?: boolean; lid: string }
        Returns: undefined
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
