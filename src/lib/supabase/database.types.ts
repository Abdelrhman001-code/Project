
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "public": {
    Tables: {
      "accounts": {
        Row: {
          "account_id": number, "hash_password": string, "name": string, "status": string | null
        }
        ComputedFields: never
        Insert: {
          "account_id"?: number, "hash_password": string, "name": string, "status"?: string | null
        }
        Update: {
          "account_id"?: number, "hash_password"?: string, "name"?: string, "status"?: string | null
        }
        Relationships: [

        ]
      }, "attendance": {
        Row: {
          "attendance_id": number, "check_in_time": string | null, "session_id": number | null, "status": string | null, "student_id": number | null
        }
        ComputedFields: never
        Insert: {
          "attendance_id"?: number, "check_in_time"?: string | null, "session_id"?: number | null, "status"?: string | null, "student_id"?: number | null
        }
        Update: {
          "attendance_id"?: number, "check_in_time"?: string | null, "session_id"?: number | null, "status"?: string | null, "student_id"?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["session_id"]
          }, {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["student_id"]
          }
        ]
      }, "blacklist": {
        Row: {
          "ban_reason": string | null, "banned_at": string | null, "banned_by": string | null, "list_id": number, "name": string | null, "person_type": string | null, "phone": string | null, "staff_id": number | null, "status": string | null, "student_id": number | null, "teacher_id": number | null
        }
        ComputedFields: never
        Insert: {
          "ban_reason"?: string | null, "banned_at"?: string | null, "banned_by"?: string | null, "list_id"?: number, "name"?: string | null, "person_type"?: string | null, "phone"?: string | null, "staff_id"?: number | null, "status"?: string | null, "student_id"?: number | null, "teacher_id"?: number | null
        }
        Update: {
          "ban_reason"?: string | null, "banned_at"?: string | null, "banned_by"?: string | null, "list_id"?: number, "name"?: string | null, "person_type"?: string | null, "phone"?: string | null, "staff_id"?: number | null, "status"?: string | null, "student_id"?: number | null, "teacher_id"?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "blacklist_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["staff_id"]
          }, {
            foreignKeyName: "blacklist_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["student_id"]
          }, {
            foreignKeyName: "blacklist_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["teacher_id"]
          }
        ]
      }, "bookings": {
        Row: {
          "booking_date": string | null, "booking_id": number, "credit_balance": number | null, "deposit": number | null, "hall_id": number | null, "status": string | null, "teacher_id": number | null, "time_end": string | null, "time_st": string | null
        }
        ComputedFields: never
        Insert: {
          "booking_date"?: string | null, "booking_id"?: number, "credit_balance"?: number | null, "deposit"?: number | null, "hall_id"?: number | null, "status"?: string | null, "teacher_id"?: number | null, "time_end"?: string | null, "time_st"?: string | null
        }
        Update: {
          "booking_date"?: string | null, "booking_id"?: number, "credit_balance"?: number | null, "deposit"?: number | null, "hall_id"?: number | null, "status"?: string | null, "teacher_id"?: number | null, "time_end"?: string | null, "time_st"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_hall_id_fkey"
            columns: ["hall_id"]
            isOneToOne: false
            referencedRelation: "halls"
            referencedColumns: ["hall_id"]
          }, {
            foreignKeyName: "bookings_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["teacher_id"]
          }
        ]
      }, "enrollments": {
        Row: {
          "credit_balance": number | null, "deposit": number | null, "discount": number | null, "discount_reason": string | null, "enrollment_id": number, "group_id": number | null, "join_date": string | null, "status": string | null, "student_id": number | null
        }
        ComputedFields: never
        Insert: {
          "credit_balance"?: number | null, "deposit"?: number | null, "discount"?: number | null, "discount_reason"?: string | null, "enrollment_id"?: number, "group_id"?: number | null, "join_date"?: string | null, "status"?: string | null, "student_id"?: number | null
        }
        Update: {
          "credit_balance"?: number | null, "deposit"?: number | null, "discount"?: number | null, "discount_reason"?: string | null, "enrollment_id"?: number, "group_id"?: number | null, "join_date"?: string | null, "status"?: string | null, "student_id"?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["group_id"]
          }, {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["student_id"]
          }
        ]
      }, "equipment_movements": {
        Row: {
          "equipment_id": number | null, "from_location": string | null, "movement_date": string | null, "movement_id": number, "reason": string | null, "to_location": string | null
        }
        ComputedFields: never
        Insert: {
          "equipment_id"?: number | null, "from_location"?: string | null, "movement_date"?: string | null, "movement_id"?: number, "reason"?: string | null, "to_location"?: string | null
        }
        Update: {
          "equipment_id"?: number | null, "from_location"?: string | null, "movement_date"?: string | null, "movement_id"?: number, "reason"?: string | null, "to_location"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipment_movements_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipments"
            referencedColumns: ["equipment_id"]
          }
        ]
      }, "equipments": {
        Row: {
          "equipment_id": number, "hall_id": number | null, "item_name": string, "location": string | null, "number": number | null, "purchase_id": number | null, "serial_number": string | null, "status": string | null
        }
        ComputedFields: never
        Insert: {
          "equipment_id"?: number, "hall_id"?: number | null, "item_name": string, "location"?: string | null, "number"?: number | null, "purchase_id"?: number | null, "serial_number"?: string | null, "status"?: string | null
        }
        Update: {
          "equipment_id"?: number, "hall_id"?: number | null, "item_name"?: string, "location"?: string | null, "number"?: number | null, "purchase_id"?: number | null, "serial_number"?: string | null, "status"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "equipments_hall_id_fkey"
            columns: ["hall_id"]
            isOneToOne: false
            referencedRelation: "halls"
            referencedColumns: ["hall_id"]
          }, {
            foreignKeyName: "equipments_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "purchases"
            referencedColumns: ["purchase_id"]
          }
        ]
      }, "groups": {
        Row: {
          "booking_id": number | null, "current_student": number | null, "group_id": number, "max_students": number | null, "number_session_month": number | null, "session_price": number | null, "status": string | null, "subject_id": number | null, "teacher_id": number | null
        }
        ComputedFields: never
        Insert: {
          "booking_id"?: number | null, "current_student"?: number | null, "group_id"?: number, "max_students"?: number | null, "number_session_month"?: number | null, "session_price"?: number | null, "status"?: string | null, "subject_id"?: number | null, "teacher_id"?: number | null
        }
        Update: {
          "booking_id"?: number | null, "current_student"?: number | null, "group_id"?: number, "max_students"?: number | null, "number_session_month"?: number | null, "session_price"?: number | null, "status"?: string | null, "subject_id"?: number | null, "teacher_id"?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "groups_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["booking_id"]
          }, {
            foreignKeyName: "groups_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["subject_id"]
          }, {
            foreignKeyName: "groups_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["teacher_id"]
          }
        ]
      }, "halls": {
        Row: {
          "booking_money": number | null, "capacity": number | null, "hall_id": number, "hall_name": string, "hourly_rate": number | null, "location": string | null, "status": string | null
        }
        ComputedFields: never
        Insert: {
          "booking_money"?: number | null, "capacity"?: number | null, "hall_id"?: number, "hall_name": string, "hourly_rate"?: number | null, "location"?: string | null, "status"?: string | null
        }
        Update: {
          "booking_money"?: number | null, "capacity"?: number | null, "hall_id"?: number, "hall_name"?: string, "hourly_rate"?: number | null, "location"?: string | null, "status"?: string | null
        }
        Relationships: [

        ]
      }, "info_staff": {
        Row: {
          "address": string | null, "email": string | null, "info_id": number, "phone": string | null, "role": string | null, "salary": number | null, "staff_id": number | null
        }
        ComputedFields: never
        Insert: {
          "address"?: string | null, "email"?: string | null, "info_id"?: number, "phone"?: string | null, "role"?: string | null, "salary"?: number | null, "staff_id"?: number | null
        }
        Update: {
          "address"?: string | null, "email"?: string | null, "info_id"?: number, "phone"?: string | null, "role"?: string | null, "salary"?: number | null, "staff_id"?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "info_staff_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: true
            referencedRelation: "staff"
            referencedColumns: ["staff_id"]
          }
        ]
      }, "info_student": {
        Row: {
          "address": string | null, "email": string | null, "gender": string | null, "info_id": number, "phone": string | null
        }
        ComputedFields: never
        Insert: {
          "address"?: string | null, "email"?: string | null, "gender"?: string | null, "info_id"?: number, "phone"?: string | null
        }
        Update: {
          "address"?: string | null, "email"?: string | null, "gender"?: string | null, "info_id"?: number, "phone"?: string | null
        }
        Relationships: [

        ]
      }, "info_teachers": {
        Row: {
          "address": string | null, "email": string | null, "experiences": string | null, "graduation": string | null, "id": number, "note": string | null, "phone": string | null, "school_work": string | null
        }
        ComputedFields: never
        Insert: {
          "address"?: string | null, "email"?: string | null, "experiences"?: string | null, "graduation"?: string | null, "id"?: number, "note"?: string | null, "phone"?: string | null, "school_work"?: string | null
        }
        Update: {
          "address"?: string | null, "email"?: string | null, "experiences"?: string | null, "graduation"?: string | null, "id"?: number, "note"?: string | null, "phone"?: string | null, "school_work"?: string | null
        }
        Relationships: [

        ]
      }, "invoices": {
        Row: {
          "booking_id": number | null, "due_date": string | null, "enrollment_id": number | null, "invoice_id": number, "invoice_number": string | null, "invoice_type": string | null, "is_sent": boolean | null, "issue_date": string | null, "paid_amount": number | null, "remaining_amount": number | null, "staff_id": number | null, "status": string | null, "student_id": number | null, "teacher_id": number | null
        }
        ComputedFields: never
        Insert: {
          "booking_id"?: number | null, "due_date"?: string | null, "enrollment_id"?: number | null, "invoice_id"?: number, "invoice_number"?: string | null, "invoice_type"?: string | null, "is_sent"?: boolean | null, "issue_date"?: string | null, "paid_amount"?: number | null, "remaining_amount"?: number | null, "staff_id"?: number | null, "status"?: string | null, "student_id"?: number | null, "teacher_id"?: number | null
        }
        Update: {
          "booking_id"?: number | null, "due_date"?: string | null, "enrollment_id"?: number | null, "invoice_id"?: number, "invoice_number"?: string | null, "invoice_type"?: string | null, "is_sent"?: boolean | null, "issue_date"?: string | null, "paid_amount"?: number | null, "remaining_amount"?: number | null, "staff_id"?: number | null, "status"?: string | null, "student_id"?: number | null, "teacher_id"?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["booking_id"]
          }, {
            foreignKeyName: "invoices_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "enrollments"
            referencedColumns: ["enrollment_id"]
          }, {
            foreignKeyName: "invoices_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["staff_id"]
          }, {
            foreignKeyName: "invoices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["student_id"]
          }, {
            foreignKeyName: "invoices_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["teacher_id"]
          }
        ]
      }, "legal_files": {
        Row: {
          "date": string | null, "legal_id": number, "name": string, "staff_id": number | null, "teacher_id": number | null, "url": string | null
        }
        ComputedFields: never
        Insert: {
          "date"?: string | null, "legal_id"?: number, "name": string, "staff_id"?: number | null, "teacher_id"?: number | null, "url"?: string | null
        }
        Update: {
          "date"?: string | null, "legal_id"?: number, "name"?: string, "staff_id"?: number | null, "teacher_id"?: number | null, "url"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "legal_files_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["staff_id"]
          }, {
            foreignKeyName: "legal_files_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["teacher_id"]
          }
        ]
      }, "maintenance_logs": {
        Row: {
          "equipment_id": number | null, "issue_description": string | null, "maintenance_id": number, "repair_cost": number | null, "result": string | null, "staff_id": number | null, "status": string | null, "time_end": string | null, "time_st": string | null
        }
        ComputedFields: never
        Insert: {
          "equipment_id"?: number | null, "issue_description"?: string | null, "maintenance_id"?: number, "repair_cost"?: number | null, "result"?: string | null, "staff_id"?: number | null, "status"?: string | null, "time_end"?: string | null, "time_st"?: string | null
        }
        Update: {
          "equipment_id"?: number | null, "issue_description"?: string | null, "maintenance_id"?: number, "repair_cost"?: number | null, "result"?: string | null, "staff_id"?: number | null, "status"?: string | null, "time_end"?: string | null, "time_st"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "maintenance_logs_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipments"
            referencedColumns: ["equipment_id"]
          }, {
            foreignKeyName: "maintenance_logs_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["staff_id"]
          }
        ]
      }, "parents": {
        Row: {
          "address": string | null, "name": string, "parent_id": number, "phone": string | null, "phone_emergency": string | null
        }
        ComputedFields: never
        Insert: {
          "address"?: string | null, "name": string, "parent_id"?: number, "phone"?: string | null, "phone_emergency"?: string | null
        }
        Update: {
          "address"?: string | null, "name"?: string, "parent_id"?: number, "phone"?: string | null, "phone_emergency"?: string | null
        }
        Relationships: [

        ]
      }, "payments": {
        Row: {
          "amount": number, "invoice_id": number | null, "payment_date": string | null, "payment_id": number, "payment_method": string | null
        }
        ComputedFields: never
        Insert: {
          "amount": number, "invoice_id"?: number | null, "payment_date"?: string | null, "payment_id"?: number, "payment_method"?: string | null
        }
        Update: {
          "amount"?: number, "invoice_id"?: number | null, "payment_date"?: string | null, "payment_id"?: number, "payment_method"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["invoice_id"]
          }
        ]
      }, "permissions": {
        Row: {
          "account_id": number, "date": string | null, "permission_id": number, "status": string | null, "type_permission": string | null
        }
        ComputedFields: never
        Insert: {
          "account_id": number, "date"?: string | null, "permission_id"?: number, "status"?: string | null, "type_permission"?: string | null
        }
        Update: {
          "account_id"?: number, "date"?: string | null, "permission_id"?: number, "status"?: string | null, "type_permission"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permissions_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["account_id"]
          }
        ]
      }, "purchases": {
        Row: {
          "purchase_date": string | null, "purchase_id": number, "supplier_name": string | null, "total_cost": number | null
        }
        ComputedFields: never
        Insert: {
          "purchase_date"?: string | null, "purchase_id"?: number, "supplier_name"?: string | null, "total_cost"?: number | null
        }
        Update: {
          "purchase_date"?: string | null, "purchase_id"?: number, "supplier_name"?: string | null, "total_cost"?: number | null
        }
        Relationships: [

        ]
      }, "requests": {
        Row: {
          "created_at": string | null, "item_name": string, "movement_id": number | null, "priority": number | null, "quantity": number | null, "rejection_reason": string | null, "request_id": number, "resolved_at": string | null
        }
        ComputedFields: never
        Insert: {
          "created_at"?: string | null, "item_name": string, "movement_id"?: number | null, "priority"?: number | null, "quantity"?: number | null, "rejection_reason"?: string | null, "request_id"?: number, "resolved_at"?: string | null
        }
        Update: {
          "created_at"?: string | null, "item_name"?: string, "movement_id"?: number | null, "priority"?: number | null, "quantity"?: number | null, "rejection_reason"?: string | null, "request_id"?: number, "resolved_at"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "requests_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: false
            referencedRelation: "equipment_movements"
            referencedColumns: ["movement_id"]
          }
        ]
      }, "schedules": {
        Row: {
          "day": string | null, "group_id": number | null, "schedule_id": number, "status": string | null, "time_end": string | null, "time_st": string | null
        }
        ComputedFields: never
        Insert: {
          "day"?: string | null, "group_id"?: number | null, "schedule_id"?: number, "status"?: string | null, "time_end"?: string | null, "time_st"?: string | null
        }
        Update: {
          "day"?: string | null, "group_id"?: number | null, "schedule_id"?: number, "status"?: string | null, "time_end"?: string | null, "time_st"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schedules_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["group_id"]
          }
        ]
      }, "server_types": {
        Row: {
          "booking_id": number | null, "commission_rate": number | null, "note": string | null, "server_date": string | null, "server_id": number, "server_type": string | null, "status": string | null
        }
        ComputedFields: never
        Insert: {
          "booking_id"?: number | null, "commission_rate"?: number | null, "note"?: string | null, "server_date"?: string | null, "server_id"?: number, "server_type"?: string | null, "status"?: string | null
        }
        Update: {
          "booking_id"?: number | null, "commission_rate"?: number | null, "note"?: string | null, "server_date"?: string | null, "server_id"?: number, "server_type"?: string | null, "status"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "server_types_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["booking_id"]
          }
        ]
      }, "sessions": {
        Row: {
          "group_id": number | null, "hall_id": number | null, "note": string | null, "session_id": number, "time_end": string | null, "time_st": string | null
        }
        ComputedFields: never
        Insert: {
          "group_id"?: number | null, "hall_id"?: number | null, "note"?: string | null, "session_id"?: number, "time_end"?: string | null, "time_st"?: string | null
        }
        Update: {
          "group_id"?: number | null, "hall_id"?: number | null, "note"?: string | null, "session_id"?: number, "time_end"?: string | null, "time_st"?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["group_id"]
          }, {
            foreignKeyName: "sessions_hall_id_fkey"
            columns: ["hall_id"]
            isOneToOne: false
            referencedRelation: "halls"
            referencedColumns: ["hall_id"]
          }
        ]
      }, "staff": {
        Row: {
          "account_id": number | null, "name": string, "shift_end": string | null, "shift_start": string | null, "staff_id": number, "status": string | null, "wallet_balance": number | null
        }
        ComputedFields: never
        Insert: {
          "account_id"?: number | null, "name": string, "shift_end"?: string | null, "shift_start"?: string | null, "staff_id"?: number, "status"?: string | null, "wallet_balance"?: number | null
        }
        Update: {
          "account_id"?: number | null, "name"?: string, "shift_end"?: string | null, "shift_start"?: string | null, "staff_id"?: number, "status"?: string | null, "wallet_balance"?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["account_id"]
          }
        ]
      }, "student_parents": {
        Row: {
          "parent_id": number, "student_id": number
        }
        ComputedFields: never
        Insert: {
          "parent_id": number, "student_id": number
        }
        Update: {
          "parent_id"?: number, "student_id"?: number
        }
        Relationships: [
          {
            foreignKeyName: "student_parents_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "parents"
            referencedColumns: ["parent_id"]
          }, {
            foreignKeyName: "student_parents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["student_id"]
          }
        ]
      }, "students": {
        Row: {
          "account_id": number | null, "balance": number | null, "info_student_id": number | null, "name": string, "status": string | null, "student_id": number
        }
        ComputedFields: never
        Insert: {
          "account_id"?: number | null, "balance"?: number | null, "info_student_id"?: number | null, "name": string, "status"?: string | null, "student_id"?: number
        }
        Update: {
          "account_id"?: number | null, "balance"?: number | null, "info_student_id"?: number | null, "name"?: string, "status"?: string | null, "student_id"?: number
        }
        Relationships: [
          {
            foreignKeyName: "students_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["account_id"]
          }, {
            foreignKeyName: "students_info_student_id_fkey"
            columns: ["info_student_id"]
            isOneToOne: true
            referencedRelation: "info_student"
            referencedColumns: ["info_id"]
          }
        ]
      }, "subjects": {
        Row: {
          "description": string | null, "language": string | null, "level": string | null, "subject_id": number, "subject_name": string
        }
        ComputedFields: never
        Insert: {
          "description"?: string | null, "language"?: string | null, "level"?: string | null, "subject_id"?: number, "subject_name": string
        }
        Update: {
          "description"?: string | null, "language"?: string | null, "level"?: string | null, "subject_id"?: number, "subject_name"?: string
        }
        Relationships: [

        ]
      }, "teachers": {
        Row: {
          "account_id": number | null, "available_balance": number | null, "info_teacher_id": number | null, "name": string, "pending_balance": number | null, "status": string | null, "teacher_id": number
        }
        ComputedFields: never
        Insert: {
          "account_id"?: number | null, "available_balance"?: number | null, "info_teacher_id"?: number | null, "name": string, "pending_balance"?: number | null, "status"?: string | null, "teacher_id"?: number
        }
        Update: {
          "account_id"?: number | null, "available_balance"?: number | null, "info_teacher_id"?: number | null, "name"?: string, "pending_balance"?: number | null, "status"?: string | null, "teacher_id"?: number
        }
        Relationships: [
          {
            foreignKeyName: "teachers_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["account_id"]
          }, {
            foreignKeyName: "teachers_info_teacher_id_fkey"
            columns: ["info_teacher_id"]
            isOneToOne: true
            referencedRelation: "info_teachers"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      "hello":
      {
        Args: Record<PropertyKey, never>; Returns: string
      },
      "hello_supabase":
      {
        Args: Record<PropertyKey, never>; Returns: string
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
  "public": {
    Enums: {

    }
  }
} as const
