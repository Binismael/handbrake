// Generated from the Supabase schema. Regenerate after migrations.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      alert_channels: {
        Row: {
          app_url: string;
          linked_at: string;
          notify_as_guardian: boolean;
          notify_as_owner: boolean;
          telegram_chat_id: number;
          telegram_username: string | null;
          user_id: string;
        };
        Insert: never;
        Update: {
          notify_as_guardian?: boolean;
          notify_as_owner?: boolean;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string | null;
          id: string;
          preferred_cluster: string;
          updated_at: string;
          wallet_address: string;
        };
        Insert: {
          created_at?: string;
          display_name?: string | null;
          id: string;
          preferred_cluster?: string;
          updated_at?: string;
          wallet_address: string;
        };
        Update: {
          created_at?: string;
          display_name?: string | null;
          id?: string;
          preferred_cluster?: string;
          updated_at?: string;
          wallet_address?: string;
        };
        Relationships: [];
      };
      vault_labels: {
        Row: {
          cluster: string;
          created_at: string;
          id: string;
          label: string;
          note: string | null;
          updated_at: string;
          user_id: string;
          vault_address: string;
        };
        Insert: {
          cluster: string;
          created_at?: string;
          id?: string;
          label: string;
          note?: string | null;
          updated_at?: string;
          user_id?: string;
          vault_address: string;
        };
        Update: {
          cluster?: string;
          created_at?: string;
          id?: string;
          label?: string;
          note?: string | null;
          updated_at?: string;
          user_id?: string;
          vault_address?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vault_labels_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type VaultLabel = Database["public"]["Tables"]["vault_labels"]["Row"];
export type AlertChannel = Database["public"]["Tables"]["alert_channels"]["Row"];
