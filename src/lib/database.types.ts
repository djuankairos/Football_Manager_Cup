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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      fmc_login_rate_limits: {
        Row: {
          attempts: number
          ip_hash: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          ip_hash: string
          window_started_at?: string
        }
        Update: {
          attempts?: number
          ip_hash?: string
          window_started_at?: string
        }
        Relationships: []
      }
      fmc_workspaces: {
        Row: {
          created_at: string
          id: string
          name: string
          workspace_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string
          workspace_key: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          workspace_key?: string
        }
        Relationships: []
      }
      participants: {
        Row: {
          attributes: NonNullable<Json>
          created_at: string
          id: string
          name: string
          owner_id: string
          participant_type: string
        }
        ComputedFields: never
        Insert: {
          attributes?: NonNullable<Json>
          created_at?: string
          id?: string
          name: string
          owner_id: string
          participant_type?: string
        }
        Update: {
          attributes?: NonNullable<Json>
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          participant_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "participants_owner_workspace_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "fmc_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          created_at: string
          full_name: string
          id: string
          jersey_number: number | null
          owner_id: string
          position: string | null
          team_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name: string
          id?: string
          jersey_number?: number | null
          owner_id: string
          position?: string | null
          team_id: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          jersey_number?: number | null
          owner_id?: string
          position?: string | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "players_owner_workspace_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "fmc_workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_team_id_owner_id_fkey"
            columns: ["team_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          primary_color: string
          secondary_color: string
          short_name: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          primary_color?: string
          secondary_color?: string
          short_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          primary_color?: string
          secondary_color?: string
          short_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teams_owner_workspace_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "fmc_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_entries: {
        Row: {
          created_at: string
          group_label: string | null
          id: string
          owner_id: string
          participant_id: string | null
          seed_number: number | null
          team_id: string | null
          tournament_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_label?: string | null
          id?: string
          owner_id: string
          participant_id?: string | null
          seed_number?: number | null
          team_id?: string | null
          tournament_id: string
        }
        Update: {
          created_at?: string
          group_label?: string | null
          id?: string
          owner_id?: string
          participant_id?: string | null
          seed_number?: number | null
          team_id?: string | null
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_entries_owner_workspace_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "fmc_workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_entries_participant_id_owner_id_fkey"
            columns: ["participant_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "tournament_entries_team_id_owner_id_fkey"
            columns: ["team_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id", "owner_id"]
          },
          {
            foreignKeyName: "tournament_entries_tournament_id_owner_id_fkey"
            columns: ["tournament_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      tournament_match_goals: {
        Row: {
          created_at: string
          entry_id: string
          id: string
          match_id: string
          minute: number | null
          owner_id: string
          player_id: string | null
          player_name: string
          tournament_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entry_id: string
          id?: string
          match_id: string
          minute?: number | null
          owner_id: string
          player_id?: string | null
          player_name: string
          tournament_id: string
        }
        Update: {
          created_at?: string
          entry_id?: string
          id?: string
          match_id?: string
          minute?: number | null
          owner_id?: string
          player_id?: string | null
          player_name?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_match_goals_entry_fkey"
            columns: ["entry_id", "owner_id", "tournament_id"]
            isOneToOne: false
            referencedRelation: "tournament_entries"
            referencedColumns: ["id", "owner_id", "tournament_id"]
          },
          {
            foreignKeyName: "tournament_match_goals_match_fkey"
            columns: ["match_id", "owner_id", "tournament_id"]
            isOneToOne: false
            referencedRelation: "tournament_matches"
            referencedColumns: ["id", "owner_id", "tournament_id"]
          },
          {
            foreignKeyName: "tournament_match_goals_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_matches: {
        Row: {
          away_entry_id: string | null
          away_score: number | null
          away_team_name: string
          created_at: string
          date_label: string
          home_entry_id: string | null
          home_score: number | null
          home_team_name: string
          id: string
          owner_id: string
          round_number: number
          scheduled_at: string | null
          tournament_id: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          away_entry_id?: string | null
          away_score?: number | null
          away_team_name: string
          created_at?: string
          date_label: string
          home_entry_id?: string | null
          home_score?: number | null
          home_team_name: string
          id?: string
          owner_id: string
          round_number: number
          scheduled_at?: string | null
          tournament_id: string
          venue?: string | null
        }
        Update: {
          away_entry_id?: string | null
          away_score?: number | null
          away_team_name?: string
          created_at?: string
          date_label?: string
          home_entry_id?: string | null
          home_score?: number | null
          home_team_name?: string
          id?: string
          owner_id?: string
          round_number?: number
          scheduled_at?: string | null
          tournament_id?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tournament_matches_away_entry_fkey"
            columns: ["away_entry_id", "owner_id", "tournament_id"]
            isOneToOne: false
            referencedRelation: "tournament_entries"
            referencedColumns: ["id", "owner_id", "tournament_id"]
          },
          {
            foreignKeyName: "tournament_matches_home_entry_fkey"
            columns: ["home_entry_id", "owner_id", "tournament_id"]
            isOneToOne: false
            referencedRelation: "tournament_entries"
            referencedColumns: ["id", "owner_id", "tournament_id"]
          },
          {
            foreignKeyName: "tournament_matches_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "fmc_workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_matches_tournament_owner_fkey"
            columns: ["tournament_id", "owner_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id", "owner_id"]
          },
        ]
      }
      tournaments: {
        Row: {
          created_at: string
          format_config: NonNullable<Json>
          format_key: string
          id: string
          name: string
          owner_id: string
          participant_mode: string
          sport: string
          starts_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          format_config?: NonNullable<Json>
          format_key?: string
          id?: string
          name: string
          owner_id: string
          participant_mode: string
          sport: string
          starts_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          format_config?: NonNullable<Json>
          format_key?: string
          id?: string
          name?: string
          owner_id?: string
          participant_mode?: string
          sport?: string
          starts_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournaments_owner_workspace_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "fmc_workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      fmc_take_pin_attempt: { Args: { p_ip_hash: string }; Returns: boolean }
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
