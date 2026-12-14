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
      clients: {
        Row: {
          account: string
          account_status: string
          additional_deposit: number
          agreement: string
          algo_fee_paid: string
          broker: string
          cancellation: string | null
          created_at: string
          email: string
          id: string
          initial_deposit: number
          joined: string | null
          last_payment: string | null
          name: string
          next_vps: string | null
          profit_period: string
          profit_settlement: string | null
          profit_share_amount: number
          profit_share_pct: number
          referral_amount: number
          referral_pct: number
          referred_through: string
          user_id: string
          vps_charge: number
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          account?: string
          account_status?: string
          additional_deposit?: number
          agreement?: string
          algo_fee_paid?: string
          broker?: string
          cancellation?: string | null
          created_at?: string
          email?: string
          id?: string
          initial_deposit?: number
          joined?: string | null
          last_payment?: string | null
          name: string
          next_vps?: string | null
          profit_period?: string
          profit_settlement?: string | null
          profit_share_amount?: number
          profit_share_pct?: number
          referral_amount?: number
          referral_pct?: number
          referred_through?: string
          user_id?: string
          vps_charge?: number
          whatsapp?: string
        }
        Update: {
          account?: string
          account_status?: string
          additional_deposit?: number
          agreement?: string
          algo_fee_paid?: string
          broker?: string
          cancellation?: string | null
          created_at?: string
          email?: string
          id?: string
          initial_deposit?: number
          joined?: string | null
          last_payment?: string | null
          name?: string
          next_vps?: string | null
          profit_period?: string
          profit_settlement?: string | null
          profit_share_amount?: number
          profit_share_pct?: number
          referral_amount?: number
          referral_pct?: number
          referred_through?: string
          user_id?: string
          vps_charge?: number
          whatsapp?: string
        }
        Relationships: []
      }
      deposits: {
        Row: {
          amount: number
          client_id: string
          created_at: string
          deposit_date: string
          id: string
          is_opening_balance: boolean
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          created_at?: string
          deposit_date: string
          id?: string
          is_opening_balance?: boolean
          kind: string
          user_id?: string
        }
        Update: {
          amount?: number
          client_id?: string
          created_at?: string
          deposit_date?: string
          id?: string
          is_opening_balance?: boolean
          kind?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposits_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      vps_payments: {
        Row: {
          amount: number
          client_id: string
          coverage_end: string
          coverage_start: string
          created_at: string
          id: string
          paid_on: string
          user_id: string
          who_paid: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          client_id: string
          coverage_end: string
          coverage_start: string
          created_at?: string
          id?: string
          paid_on: string
          user_id?: string
          who_paid?: string | null
        }
        Update: {
          amount?: number
          client_id?: string
          coverage_end?: string
          coverage_start?: string
          created_at?: string
          id?: string
          paid_on?: string
          user_id?: string
          who_paid?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vps_payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      withdrawal_records: {
        Row: {
          actual_completion_date: string | null
          amount_received: number | null
          client_id: string
          client_share: number | null
          company_share: number | null
          created_at: string
          gross_profit: number | null
          id: string
          joined_date: string
          net_profit: number | null
          notes: string
          payment_status: string
          scheduled_date: string
          transaction_reference: string
          withdrawal_number: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          actual_completion_date?: string | null
          amount_received?: number | null
          client_id: string
          client_share?: number | null
          company_share?: number | null
          created_at?: string
          gross_profit?: number | null
          id?: string
          joined_date: string
          net_profit?: number | null
          notes?: string
          payment_status?: string
          scheduled_date: string
          transaction_reference?: string
          withdrawal_number: number
          workspace_id: string
        }
        Update: {
          actual_completion_date?: string | null
          amount_received?: number | null
          client_id?: string
          client_share?: number | null
          company_share?: number | null
          created_at?: string
          gross_profit?: number | null
          id?: string
          joined_date?: string
          net_profit?: number | null
          notes?: string
          payment_status?: string
          scheduled_date?: string
          transaction_reference?: string
          withdrawal_number?: number
          workspace_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      complete_example_withdrawal: {
        Args: {
          p_actual: string
          p_client: string
          p_gross: number
          p_joined: string
          p_net: number
          p_notes: string
          p_number: number
          p_received: number
          p_reference: string
          p_scheduled: string
          p_workspace: string
        }
        Returns: undefined
      }
      withdrawal_anniversary: {
        Args: { p_joined: string; p_number: number }
        Returns: string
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
