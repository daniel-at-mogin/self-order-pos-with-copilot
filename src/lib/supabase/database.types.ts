export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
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
      audit_logs: {
        Row: {
          action: string;
          actor_staff_id: string | null;
          after: Json | null;
          before: Json | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string;
          id: string;
          metadata: NonNullable<Json>;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor_staff_id?: string | null;
          after?: Json | null;
          before?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type: string;
          id?: string;
          metadata?: NonNullable<Json>;
        };
        Update: {
          action?: string;
          actor_staff_id?: string | null;
          after?: Json | null;
          before?: Json | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string;
          id?: string;
          metadata?: NonNullable<Json>;
        };
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_staff_id_fkey";
            columns: ["actor_staff_id"];
            isOneToOne: false;
            referencedRelation: "staff_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      categories: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name: string;
          sort_order: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      dining_table_numbers: {
        Row: {
          assigned_at: string;
          retired_at: string | null;
          table_id: string;
          table_number: number;
        };
        ComputedFields: never;
        Insert: {
          assigned_at?: string;
          retired_at?: string | null;
          table_id: string;
          table_number: number;
        };
        Update: {
          assigned_at?: string;
          retired_at?: string | null;
          table_id?: string;
          table_number?: number;
        };
        Relationships: [
          {
            foreignKeyName: "dining_table_numbers_table_id_fkey";
            columns: ["table_id"];
            isOneToOne: false;
            referencedRelation: "dining_tables";
            referencedColumns: ["id"];
          },
        ];
      };
      dining_tables: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          table_code: string;
          table_number: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          table_code?: string;
          table_number: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          table_code?: string;
          table_number?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      menus: {
        Row: {
          category_id: string;
          created_at: string;
          description: string | null;
          id: string;
          image_path: string | null;
          is_active: boolean;
          name: string;
          price: number;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category_id: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          is_active?: boolean;
          name: string;
          price: number;
          sort_order: number;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_path?: string | null;
          is_active?: boolean;
          name?: string;
          price?: number;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "menus_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      restaurant_public_status: {
        Row: {
          closing_time: string | null;
          id: boolean;
          opening_time: string | null;
          temporary_close_reason:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other: string | null;
          temporary_close_until: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          closing_time?: string | null;
          id?: boolean;
          opening_time?: string | null;
          temporary_close_reason?:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other?: string | null;
          temporary_close_until?: string | null;
          updated_at: string;
        };
        Update: {
          closing_time?: string | null;
          id?: boolean;
          opening_time?: string | null;
          temporary_close_reason?:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other?: string | null;
          temporary_close_until?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      restaurant_settings: {
        Row: {
          closing_time: string | null;
          created_at: string;
          id: boolean;
          opening_time: string | null;
          temporarily_closed_at: string | null;
          temporary_close_reason:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other: string | null;
          temporary_close_until: string | null;
          timezone: string;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          closing_time?: string | null;
          created_at?: string;
          id?: boolean;
          opening_time?: string | null;
          temporarily_closed_at?: string | null;
          temporary_close_reason?:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other?: string | null;
          temporary_close_until?: string | null;
          timezone?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          closing_time?: string | null;
          created_at?: string;
          id?: boolean;
          opening_time?: string | null;
          temporarily_closed_at?: string | null;
          temporary_close_reason?:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other?: string | null;
          temporary_close_until?: string | null;
          timezone?: string;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "restaurant_settings_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "staff_profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      staff_profiles: {
        Row: {
          auth_user_id: string;
          created_at: string;
          email: string;
          id: string;
          is_active: boolean;
          name: string;
          role: Database["public"]["Enums"]["staff_role"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          auth_user_id: string;
          created_at?: string;
          email: string;
          id?: string;
          is_active?: boolean;
          name: string;
          role: Database["public"]["Enums"]["staff_role"];
          updated_at?: string;
        };
        Update: {
          auth_user_id?: string;
          created_at?: string;
          email?: string;
          id?: string;
          is_active?: boolean;
          name?: string;
          role?: Database["public"]["Enums"]["staff_role"];
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_create_category: {
        Args: { p_name: string };
        Returns: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "categories";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_create_dining_table: {
        Args: { p_table_number: number };
        Returns: {
          created_at: string;
          id: string;
          is_active: boolean;
          table_code: string;
          table_number: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "dining_tables";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_create_menu: {
        Args: {
          p_category_id: string;
          p_description: string;
          p_name: string;
          p_price: number;
        };
        Returns: {
          category_id: string;
          created_at: string;
          description: string | null;
          id: string;
          image_path: string | null;
          is_active: boolean;
          name: string;
          price: number;
          sort_order: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "menus";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_delete_category: { Args: { p_id: string }; Returns: undefined };
      admin_delete_menu: { Args: { p_id: string }; Returns: string };
      admin_reopen_restaurant: {
        Args: Record<PropertyKey, never>;
        Returns: {
          closing_time: string | null;
          created_at: string;
          id: boolean;
          opening_time: string | null;
          temporarily_closed_at: string | null;
          temporary_close_reason:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other: string | null;
          temporary_close_until: string | null;
          timezone: string;
          updated_at: string;
          updated_by: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "restaurant_settings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_reorder_categories: {
        Args: { p_ids: string[] };
        Returns: undefined;
      };
      admin_reorder_menus: {
        Args: { p_category_id: string; p_ids: string[] };
        Returns: undefined;
      };
      admin_set_menu_image: {
        Args: { p_id: string; p_image_path: string };
        Returns: string;
      };
      admin_temporarily_close_restaurant: {
        Args: {
          p_reason: Database["public"]["Enums"]["temporary_close_reason"];
          p_reason_other?: string;
        };
        Returns: {
          closing_time: string | null;
          created_at: string;
          id: boolean;
          opening_time: string | null;
          temporarily_closed_at: string | null;
          temporary_close_reason:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other: string | null;
          temporary_close_until: string | null;
          timezone: string;
          updated_at: string;
          updated_by: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "restaurant_settings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_update_category: {
        Args: { p_id: string; p_is_active?: boolean; p_name?: string };
        Returns: {
          created_at: string;
          id: string;
          is_active: boolean;
          name: string;
          sort_order: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "categories";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_update_dining_table: {
        Args: { p_id: string; p_is_active?: boolean; p_table_number?: number };
        Returns: {
          created_at: string;
          id: string;
          is_active: boolean;
          table_code: string;
          table_number: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "dining_tables";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_update_menu: {
        Args: {
          p_category_id?: string;
          p_description?: string;
          p_id: string;
          p_is_active?: boolean;
          p_name?: string;
          p_price?: number;
        };
        Returns: {
          category_id: string;
          created_at: string;
          description: string | null;
          id: string;
          image_path: string | null;
          is_active: boolean;
          name: string;
          price: number;
          sort_order: number;
          updated_at: string;
        };
        SetofOptions: {
          from: "*";
          to: "menus";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_update_operating_hours: {
        Args: { p_closing_time: string; p_opening_time: string };
        Returns: {
          closing_time: string | null;
          created_at: string;
          id: boolean;
          opening_time: string | null;
          temporarily_closed_at: string | null;
          temporary_close_reason:
            Database["public"]["Enums"]["temporary_close_reason"] | null;
          temporary_close_reason_other: string | null;
          temporary_close_until: string | null;
          timezone: string;
          updated_at: string;
          updated_by: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "restaurant_settings";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      staff_role: "ADMIN" | "STAFF";
      temporary_close_reason:
        "OUT_OF_STOCK" | "OPERATIONAL_ISSUE" | "EMERGENCY" | "OTHER";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      staff_role: ["ADMIN", "STAFF"],
      temporary_close_reason: [
        "OUT_OF_STOCK",
        "OPERATIONAL_ISSUE",
        "EMERGENCY",
        "OTHER",
      ],
    },
  },
} as const;
