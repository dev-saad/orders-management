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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          parent_wp_category_id: number | null
          slug: string | null
          updated_at: string
          user_id: string | null
          wp_category_id: number
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          parent_wp_category_id?: number | null
          slug?: string | null
          updated_at?: string
          user_id?: string | null
          wp_category_id: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          parent_wp_category_id?: number | null
          slug?: string | null
          updated_at?: string
          user_id?: string | null
          wp_category_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string
          alternative_phone: string | null
          area: string | null
          area_id: number | null
          city: string
          city_id: number
          created_at: string
          id: string
          name: string
          phone: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          address: string
          alternative_phone?: string | null
          area?: string | null
          area_id?: number | null
          city: string
          city_id: number
          created_at?: string
          id?: string
          name: string
          phone: string
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          address?: string
          alternative_phone?: string | null
          area?: string | null
          area_id?: number | null
          city?: string
          city_id?: number
          created_at?: string
          id?: string
          name?: string
          phone?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string | null
          product_id: string
          profit: number
          quantity: number
          selling_price: number | null
          total: number
          updated_at: string
          user_id: string
          variants: Json[] | null
          wp_line_item_id: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          order_id?: string | null
          product_id: string
          profit?: number
          quantity?: number
          selling_price?: number | null
          total?: number
          updated_at?: string
          user_id?: string
          variants?: Json[] | null
          wp_line_item_id?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string | null
          product_id?: string
          profit?: number
          quantity?: number
          selling_price?: number | null
          total?: number
          updated_at?: string
          user_id?: string
          variants?: Json[] | null
          wp_line_item_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer_id: string
          delivery_address: string
          delivery_area: string | null
          delivery_area_id: number | null
          delivery_charge: number
          delivery_city: string
          delivery_city_id: number
          discount: number
          due: number
          id: string
          invoice: string | null
          note: string | null
          paid: number
          printed: boolean | null
          profit: number
          status: Database["public"]["Enums"]["status"]
          steadfast_id: number | null
          subtotal: number
          total: number
          updated_at: string
          user_id: string
          wp_order_id: number | null
        }
        Insert: {
          created_at?: string
          customer_id: string
          delivery_address?: string
          delivery_area?: string | null
          delivery_area_id?: number | null
          delivery_charge?: number
          delivery_city?: string
          delivery_city_id: number
          discount?: number
          due?: number
          id?: string
          invoice?: string | null
          note?: string | null
          paid?: number
          printed?: boolean | null
          profit?: number
          status?: Database["public"]["Enums"]["status"]
          steadfast_id?: number | null
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string
          wp_order_id?: number | null
        }
        Update: {
          created_at?: string
          customer_id?: string
          delivery_address?: string
          delivery_area?: string | null
          delivery_area_id?: number | null
          delivery_charge?: number
          delivery_city?: string
          delivery_city_id?: number
          discount?: number
          due?: number
          id?: string
          invoice?: string | null
          note?: string | null
          paid?: number
          printed?: boolean | null
          profit?: number
          status?: Database["public"]["Enums"]["status"]
          steadfast_id?: number | null
          subtotal?: number
          total?: number
          updated_at?: string
          user_id?: string
          wp_order_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          category_id: string
          created_at: string
          product_id: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          category_id: string
          created_at?: string
          product_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          category_id?: string
          created_at?: string
          product_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_categories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          buying_price: number
          buying_price_delta: number | null
          created_at: string
          id: string
          in_stock: number
          name: string
          option_name: string
          product_id: string
          profit: number
          selling_price: number
          selling_price_delta: number | null
          total_cost: number
          updated_at: string
          user_id: string | null
          wp_variant_id: number | null
        }
        Insert: {
          buying_price?: number
          buying_price_delta?: number | null
          created_at?: string
          id?: string
          in_stock?: number
          name: string
          option_name: string
          product_id: string
          profit?: number
          selling_price?: number
          selling_price_delta?: number | null
          total_cost?: number
          updated_at?: string
          user_id?: string | null
          wp_variant_id?: number | null
        }
        Update: {
          buying_price?: number
          buying_price_delta?: number | null
          created_at?: string
          id?: string
          in_stock?: number
          name?: string
          option_name?: string
          product_id?: string
          profit?: number
          selling_price?: number
          selling_price_delta?: number | null
          total_cost?: number
          updated_at?: string
          user_id?: string | null
          wp_variant_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          alternative_name: string | null
          buying_price: number
          category_id: string | null
          created_at: string
          extra_cost: number
          id: string
          in_stock: number
          name: string
          packaging_cost: number
          product_code: string | null
          profit: number
          selling_price: number
          total_cost: number
          updated_at: string
          user_id: string
          wp_product_id: number | null
        }
        Insert: {
          alternative_name?: string | null
          buying_price: number
          category_id?: string | null
          created_at?: string
          extra_cost?: number
          id?: string
          in_stock?: number
          name: string
          packaging_cost: number
          product_code?: string | null
          profit?: number
          selling_price: number
          total_cost?: number
          updated_at?: string
          user_id?: string
          wp_product_id?: number | null
        }
        Update: {
          alternative_name?: string | null
          buying_price?: number
          category_id?: string | null
          created_at?: string
          extra_cost?: number
          id?: string
          in_stock?: number
          name?: string
          packaging_cost?: number
          product_code?: string | null
          profit?: number
          selling_price?: number
          total_cost?: number
          updated_at?: string
          user_id?: string
          wp_product_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string | null
          email: string
          first_name: string | null
          id: string
          last_name: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          first_name?: string | null
          id: string
          last_name?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _adjust_stock: {
        Args: { _product_id: string; _qty_delta: number; _variants: Json[] }
        Returns: undefined
      }
      _is_committed_status: {
        Args: { _status: string }
        Returns: boolean
      }
      _pv_profit: {
        Args: { _buy_delta: number; _product_id: string; _sell_delta: number }
        Returns: number
      }
      _pv_total_cost: {
        Args: { _buy: number; _product_id: string }
        Returns: number
      }
      add_stock_for_products: {
        Args: { p_delta: number; p_ids: string[] }
        Returns: {
          updated_products: number
          updated_variants: number
        }[]
      }
      check_customer_existence: {
        Args: { p_name: string; p_phone: string }
        Returns: boolean
      }
      get_order_stats_hourly: {
        Args:
          | { from_date: string; to_date: string }
          | { from_date: string; to_date: string; user_id?: string }
        Returns: {
          bucket_timestamp: string
          canceled_orders_amount: number
          canceled_orders_count: number
          delivered_orders_amount: number
          delivered_orders_count: number
          processing_orders_amount: number
          processing_orders_count: number
          returned_orders_amount: number
          returned_orders_count: number
          total_orders_amount: number
          total_orders_count: number
          total_profit: number
          total_sales: number
        }[]
      }
      gtrgm_compress: {
        Args: { "": unknown }
        Returns: unknown
      }
      gtrgm_decompress: {
        Args: { "": unknown }
        Returns: unknown
      }
      gtrgm_in: {
        Args: { "": unknown }
        Returns: unknown
      }
      gtrgm_options: {
        Args: { "": unknown }
        Returns: undefined
      }
      gtrgm_out: {
        Args: { "": unknown }
        Returns: unknown
      }
      jsonb_arr_to_variant_choice_arr_strict: {
        Args: { js: Json[] }
        Returns: Database["public"]["CompositeTypes"]["variant_choice"][]
      }
      recompute_order_profit: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      recompute_order_subtotal: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      recompute_order_total: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      reset_product_code_seq_to: {
        Args: { p_next: number }
        Returns: undefined
      }
      set_limit: {
        Args: { "": number }
        Returns: number
      }
      show_limit: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      show_trgm: {
        Args: { "": string }
        Returns: string[]
      }
      sync_product_code_seq: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      variant_choice_arr_to_jsonb_arr_strict: {
        Args: { vc: Database["public"]["CompositeTypes"]["variant_choice"][] }
        Returns: Json[]
      }
    }
    Enums: {
      status: "PROCESSING" | "DELIVERED" | "RETURNED" | "CANCELED"
    }
    CompositeTypes: {
      variant_choice: {
        name: string | null
        option_name: string | null
        option_value: string | null
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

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
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      status: ["PROCESSING", "DELIVERED", "RETURNED", "CANCELED"],
    },
  },
} as const
