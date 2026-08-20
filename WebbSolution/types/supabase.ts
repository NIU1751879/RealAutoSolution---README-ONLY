export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json }
  | Json[];

export type Database = {
  public: {
    Tables: {
      inmobiliarias_registradas: {
        Row: {
          inmobiliaria_uuid: string;
          inmobiliaria_nombre: string;
          inmobiliaria_codigo: string;
        };
        Insert: {
          inmobiliaria_uuid?: string;
          inmobiliaria_nombre: string;
          inmobiliaria_codigo: string;
        };
        Update: {
          inmobiliaria_uuid?: string;
          inmobiliaria_nombre?: string;
          inmobiliaria_codigo?: string;
        };
        Relationships: [];
      };

      usuarios_detalles: {
        Row: {
          id: number;
          user_id: string;
          dni: string;
          nombre: string | null;
          created_at: string | null;
        };
        Insert: {
          user_id: string;
          dni: string;
          nombre?: string | null;
          created_at?: string | null;
        };
        Update: {
          user_id?: string;
          dni?: string;
          nombre?: string | null;
          created_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'usuarios_detalles_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'users';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
