
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "admin_roles": {
                  Row: {
                    "created_at": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "admin_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_conversations": {
                  Row: {
                    "created_at": string,"id": string,"owner_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"owner_id": string,"title"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"owner_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_conversations_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_messages": {
                  Row: {
                    "cards": Json | null,"content": string,"conversation_id": string,"created_at": string,"id": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cards"?: Json | null,"content"?: string,"conversation_id": string,"created_at"?: string,"id"?: string,"role": string
                  }
                  Update: {
                    "cards"?: Json | null,"content"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "ai_conversations"
      referencedColumns: ["id"]
    }
                  ]
                },"ai_processing_jobs": {
                  Row: {
                    "cost_usd": number | null,"created_at": string,"error": string | null,"finished_at": string | null,"id": string,"idempotency_key": string,"input_tokens": number | null,"kind": string,"model": string | null,"output": Json | null,"output_tokens": number | null,"owner_id": string,"provider": string | null,"status": Database["public"]['Enums']["job_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_usd"?: number | null,"created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"idempotency_key": string,"input_tokens"?: number | null,"kind": string,"model"?: string | null,"output"?: Json | null,"output_tokens"?: number | null,"owner_id": string,"provider"?: string | null,"status"?: Database["public"]['Enums']["job_status"]
                  }
                  Update: {
                    "cost_usd"?: number | null,"created_at"?: string,"error"?: string | null,"finished_at"?: string | null,"id"?: string,"idempotency_key"?: string,"input_tokens"?: number | null,"kind"?: string,"model"?: string | null,"output"?: Json | null,"output_tokens"?: number | null,"owner_id"?: string,"provider"?: string | null,"status"?: Database["public"]['Enums']["job_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_processing_jobs_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"created_at": string,"details": Json | null,"id": number,"target": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"created_at"?: string,"details"?: Json | null,"id"?: never,"target"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"created_at"?: string,"details"?: Json | null,"id"?: never,"target"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"challenge_participants": {
                  Row: {
                    "challenge_id": string,"created_at": string,"id": string,"owner_id": string,"started_on": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "challenge_id": string,"created_at"?: string,"id"?: string,"owner_id": string,"started_on"?: string,"status"?: string
                  }
                  Update: {
                    "challenge_id"?: string,"created_at"?: string,"id"?: string,"owner_id"?: string,"started_on"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "challenge_participants_challenge_id_fkey"
      columns: ["challenge_id"]
isOneToOne: false
      referencedRelation: "challenges"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "challenge_participants_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"challenges": {
                  Row: {
                    "active": boolean,"days": number,"description": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"days": number,"description": string,"id": string,"name": string
                  }
                  Update: {
                    "active"?: boolean,"days"?: number,"description"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"clothing_categories": {
                  Row: {
                    "active": boolean,"label": string,"slot": string,"slug": string,"sort": number,"wash_after_wears": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"label": string,"slot": string,"slug": string,"sort"?: number,"wash_after_wears"?: number | null
                  }
                  Update: {
                    "active"?: boolean,"label"?: string,"slot"?: string,"slug"?: string,"sort"?: number,"wash_after_wears"?: number | null
                  }
                  Relationships: [
                    
                  ]
                },"clothing_colours": {
                  Row: {
                    "hex": string,"id": string,"is_primary": boolean,"item_id": string,"name": string,"position": number,"proportion": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "hex": string,"id"?: string,"is_primary"?: boolean,"item_id": string,"name": string,"position"?: number,"proportion"?: number | null
                  }
                  Update: {
                    "hex"?: string,"id"?: string,"is_primary"?: boolean,"item_id"?: string,"name"?: string,"position"?: number,"proportion"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clothing_colours_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    }
                  ]
                },"clothing_compatibility": {
                  Row: {
                    "created_at": string,"item_a": string,"item_b": string,"owner_id": string,"verdict": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"item_a": string,"item_b": string,"owner_id": string,"verdict": number
                  }
                  Update: {
                    "created_at"?: string,"item_a"?: string,"item_b"?: string,"owner_id"?: string,"verdict"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "clothing_compatibility_item_a_fkey"
      columns: ["item_a"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clothing_compatibility_item_b_fkey"
      columns: ["item_b"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clothing_compatibility_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"clothing_embeddings": {
                  Row: {
                    "created_at": string,"embedding": string,"item_id": string,"model": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"embedding": string,"item_id": string,"model": string
                  }
                  Update: {
                    "created_at"?: string,"embedding"?: string,"item_id"?: string,"model"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clothing_embeddings_item_id_fkey"
      columns: ["item_id"]
isOneToOne: true
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    }
                  ]
                },"clothing_images": {
                  Row: {
                    "bucket": string,"created_at": string,"height": number | null,"id": string,"item_id": string,"kind": string,"path": string,"width": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bucket": string,"created_at"?: string,"height"?: number | null,"id"?: string,"item_id": string,"kind": string,"path": string,"width"?: number | null
                  }
                  Update: {
                    "bucket"?: string,"created_at"?: string,"height"?: number | null,"id"?: string,"item_id"?: string,"kind"?: string,"path"?: string,"width"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "clothing_images_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    }
                  ]
                },"clothing_items": {
                  Row: {
                    "ai_confidence": number | null,"available_on": string | null,"brand": string | null,"care_instructions": string | null,"care_source": string | null,"category": string,"condition": string,"created_at": string,"currency": string,"fit": string | null,"formality": number,"id": string,"is_demo": boolean,"is_favourite": boolean,"last_worn_on": string | null,"material": string | null,"name": string,"notes": string | null,"occasions": (string)[],"owner_id": string,"pattern": string,"purchase_date": string | null,"purchase_location": string | null,"purchase_price": number | null,"seasons": (string)[],"size": string | null,"status": Database["public"]['Enums']["item_status"],"subcategory": string | null,"updated_at": string,"user_verified": boolean,"wardrobe_id": string | null,"warmth": number,"wear_count": number,"wears_since_wash": number
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_confidence"?: number | null,"available_on"?: string | null,"brand"?: string | null,"care_instructions"?: string | null,"care_source"?: string | null,"category": string,"condition"?: string,"created_at"?: string,"currency"?: string,"fit"?: string | null,"formality"?: number,"id"?: string,"is_demo"?: boolean,"is_favourite"?: boolean,"last_worn_on"?: string | null,"material"?: string | null,"name": string,"notes"?: string | null,"occasions"?: (string)[],"owner_id": string,"pattern"?: string,"purchase_date"?: string | null,"purchase_location"?: string | null,"purchase_price"?: number | null,"seasons"?: (string)[],"size"?: string | null,"status"?: Database["public"]['Enums']["item_status"],"subcategory"?: string | null,"updated_at"?: string,"user_verified"?: boolean,"wardrobe_id"?: string | null,"warmth"?: number,"wear_count"?: number,"wears_since_wash"?: number
                  }
                  Update: {
                    "ai_confidence"?: number | null,"available_on"?: string | null,"brand"?: string | null,"care_instructions"?: string | null,"care_source"?: string | null,"category"?: string,"condition"?: string,"created_at"?: string,"currency"?: string,"fit"?: string | null,"formality"?: number,"id"?: string,"is_demo"?: boolean,"is_favourite"?: boolean,"last_worn_on"?: string | null,"material"?: string | null,"name"?: string,"notes"?: string | null,"occasions"?: (string)[],"owner_id"?: string,"pattern"?: string,"purchase_date"?: string | null,"purchase_location"?: string | null,"purchase_price"?: number | null,"seasons"?: (string)[],"size"?: string | null,"status"?: Database["public"]['Enums']["item_status"],"subcategory"?: string | null,"updated_at"?: string,"user_verified"?: boolean,"wardrobe_id"?: string | null,"warmth"?: number,"wear_count"?: number,"wears_since_wash"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "clothing_items_category_fkey"
      columns: ["category"]
isOneToOne: false
      referencedRelation: "clothing_categories"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "clothing_items_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clothing_items_wardrobe_id_fkey"
      columns: ["wardrobe_id"]
isOneToOne: false
      referencedRelation: "wardrobes"
      referencedColumns: ["id"]
    }
                  ]
                },"clothing_tag_relations": {
                  Row: {
                    "item_id": string,"tag_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "item_id": string,"tag_id": string
                  }
                  Update: {
                    "item_id"?: string,"tag_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clothing_tag_relations_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clothing_tag_relations_tag_id_fkey"
      columns: ["tag_id"]
isOneToOne: false
      referencedRelation: "clothing_tags"
      referencedColumns: ["id"]
    }
                  ]
                },"clothing_tags": {
                  Row: {
                    "id": string,"name": string,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"name": string,"owner_id": string
                  }
                  Update: {
                    "id"?: string,"name"?: string,"owner_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clothing_tags_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"collection_items": {
                  Row: {
                    "collection_id": string,"created_at": string,"item_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "collection_id": string,"created_at"?: string,"item_id": string
                  }
                  Update: {
                    "collection_id"?: string,"created_at"?: string,"item_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "collection_items_collection_id_fkey"
      columns: ["collection_id"]
isOneToOne: false
      referencedRelation: "collections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "collection_items_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    }
                  ]
                },"collections": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "collections_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"colour_profiles": {
                  Row: {
                    "confidence": number | null,"contrast": string,"created_at": string,"notes": string | null,"owner_id": string,"palette": NonNullable<Json>,"source": string,"undertone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "confidence"?: number | null,"contrast": string,"created_at"?: string,"notes"?: string | null,"owner_id": string,"palette": NonNullable<Json>,"source": string,"undertone": string,"updated_at"?: string
                  }
                  Update: {
                    "confidence"?: number | null,"contrast"?: string,"created_at"?: string,"notes"?: string | null,"owner_id"?: string,"palette"?: NonNullable<Json>,"source"?: string,"undertone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "colour_profiles_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"consent_records": {
                  Row: {
                    "created_at": string,"granted": boolean,"id": string,"owner_id": string,"policy_version": string,"purpose": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted": boolean,"id"?: string,"owner_id": string,"policy_version"?: string,"purpose": string
                  }
                  Update: {
                    "created_at"?: string,"granted"?: boolean,"id"?: string,"owner_id"?: string,"policy_version"?: string,"purpose"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consent_records_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"events": {
                  Row: {
                    "avoid_repeat": boolean,"created_at": string,"dress_code": string | null,"group_label": string | null,"id": string,"notes": string | null,"occasion": string | null,"owner_id": string,"people": (string)[],"starts_on": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avoid_repeat"?: boolean,"created_at"?: string,"dress_code"?: string | null,"group_label"?: string | null,"id"?: string,"notes"?: string | null,"occasion"?: string | null,"owner_id": string,"people"?: (string)[],"starts_on": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "avoid_repeat"?: boolean,"created_at"?: string,"dress_code"?: string | null,"group_label"?: string | null,"id"?: string,"notes"?: string | null,"occasion"?: string | null,"owner_id"?: string,"people"?: (string)[],"starts_on"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"feature_flags": {
                  Row: {
                    "description": string | null,"enabled": boolean,"key": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"enabled"?: boolean,"key": string,"updated_at"?: string
                  }
                  Update: {
                    "description"?: string | null,"enabled"?: boolean,"key"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"laundry_records": {
                  Row: {
                    "created_at": string,"from_status": Database["public"]['Enums']["item_status"],"id": string,"item_id": string,"owner_id": string,"to_status": Database["public"]['Enums']["item_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"from_status": Database["public"]['Enums']["item_status"],"id"?: string,"item_id": string,"owner_id": string,"to_status": Database["public"]['Enums']["item_status"]
                  }
                  Update: {
                    "created_at"?: string,"from_status"?: Database["public"]['Enums']["item_status"],"id"?: string,"item_id"?: string,"owner_id"?: string,"to_status"?: Database["public"]['Enums']["item_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "laundry_records_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "laundry_records_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_preferences": {
                  Row: {
                    "events": boolean,"laundry": boolean,"morning_hour": number,"morning_outfit": boolean,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "events"?: boolean,"laundry"?: boolean,"morning_hour"?: number,"morning_outfit"?: boolean,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "events"?: boolean,"laundry"?: boolean,"morning_hour"?: number,"morning_outfit"?: boolean,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_preferences_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"dedupe_key": string | null,"id": string,"kind": string,"link": string | null,"owner_id": string,"read_at": string | null,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"kind": string,"link"?: string | null,"owner_id": string,"read_at"?: string | null,"title": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"dedupe_key"?: string | null,"id"?: string,"kind"?: string,"link"?: string | null,"owner_id"?: string,"read_at"?: string | null,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"outfit_calendar": {
                  Row: {
                    "created_at": string,"event_id": string | null,"id": string,"outfit_id": string,"owner_id": string,"planned_on": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id"?: string | null,"id"?: string,"outfit_id": string,"owner_id": string,"planned_on": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string | null,"id"?: string,"outfit_id"?: string,"owner_id"?: string,"planned_on"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outfit_calendar_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outfit_calendar_outfit_id_fkey"
      columns: ["outfit_id"]
isOneToOne: false
      referencedRelation: "outfits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outfit_calendar_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"outfit_feedback": {
                  Row: {
                    "created_at": string,"id": string,"item_ids": (string)[],"occasion": string | null,"outfit_id": string | null,"owner_id": string,"rating": number,"reason": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"item_ids": (string)[],"occasion"?: string | null,"outfit_id"?: string | null,"owner_id": string,"rating": number,"reason"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"item_ids"?: (string)[],"occasion"?: string | null,"outfit_id"?: string | null,"owner_id"?: string,"rating"?: number,"reason"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "outfit_feedback_outfit_id_fkey"
      columns: ["outfit_id"]
isOneToOne: false
      referencedRelation: "outfits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outfit_feedback_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"outfit_items": {
                  Row: {
                    "item_id": string,"outfit_id": string,"slot": string
                  }
                  ComputedFields: never
                  Insert: {
                    "item_id": string,"outfit_id": string,"slot": string
                  }
                  Update: {
                    "item_id"?: string,"outfit_id"?: string,"slot"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outfit_items_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "outfit_items_outfit_id_fkey"
      columns: ["outfit_id"]
isOneToOne: false
      referencedRelation: "outfits"
      referencedColumns: ["id"]
    }
                  ]
                },"outfit_recommendations": {
                  Row: {
                    "created_at": string,"id": string,"owner_id": string,"request": NonNullable<Json>,"results": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"owner_id": string,"request": NonNullable<Json>,"results": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"owner_id"?: string,"request"?: NonNullable<Json>,"results"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "outfit_recommendations_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"outfits": {
                  Row: {
                    "board": Json | null,"created_at": string,"explanation": string | null,"id": string,"is_favourite": boolean,"name": string,"notes": string | null,"occasion": string | null,"owner_id": string,"scores": Json | null,"source": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "board"?: Json | null,"created_at"?: string,"explanation"?: string | null,"id"?: string,"is_favourite"?: boolean,"name"?: string,"notes"?: string | null,"occasion"?: string | null,"owner_id": string,"scores"?: Json | null,"source"?: string,"updated_at"?: string
                  }
                  Update: {
                    "board"?: Json | null,"created_at"?: string,"explanation"?: string | null,"id"?: string,"is_favourite"?: boolean,"name"?: string,"notes"?: string | null,"occasion"?: string | null,"owner_id"?: string,"scores"?: Json | null,"source"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "outfits_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"packing_items": {
                  Row: {
                    "id": string,"item_id": string | null,"label": string,"packed": boolean,"plan_id": string,"position": number,"quantity": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"item_id"?: string | null,"label": string,"packed"?: boolean,"plan_id": string,"position"?: number,"quantity"?: number
                  }
                  Update: {
                    "id"?: string,"item_id"?: string | null,"label"?: string,"packed"?: boolean,"plan_id"?: string,"position"?: number,"quantity"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "packing_items_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "packing_items_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "travel_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_transactions": {
                  Row: {
                    "amount": number | null,"created_at": string,"currency": string | null,"id": string,"kind": string,"owner_id": string | null,"provider": string,"provider_event_id": string,"provider_payment_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount"?: number | null,"created_at"?: string,"currency"?: string | null,"id"?: string,"kind": string,"owner_id"?: string | null,"provider": string,"provider_event_id": string,"provider_payment_id"?: string | null,"status": string
                  }
                  Update: {
                    "amount"?: number | null,"created_at"?: string,"currency"?: string | null,"id"?: string,"kind"?: string,"owner_id"?: string | null,"provider"?: string,"provider_event_id"?: string,"provider_payment_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_transactions_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"plans": {
                  Row: {
                    "active": boolean,"features": (string)[],"id": string,"limits": NonNullable<Json>,"name": string,"price_inr": number,"price_usd": number,"razorpay_plan_id": string | null,"sort": number,"stripe_price_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"features"?: (string)[],"id": string,"limits": NonNullable<Json>,"name": string,"price_inr": number,"price_usd": number,"razorpay_plan_id"?: string | null,"sort"?: number,"stripe_price_id"?: string | null
                  }
                  Update: {
                    "active"?: boolean,"features"?: (string)[],"id"?: string,"limits"?: NonNullable<Json>,"name"?: string,"price_inr"?: number,"price_usd"?: number,"razorpay_plan_id"?: string | null,"sort"?: number,"stripe_price_id"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "age_range": string | null,"avatar_path": string | null,"city": string | null,"country": string | null,"created_at": string,"currency": string,"display_name": string | null,"gender_identity": string | null,"id": string,"latitude": number | null,"locale": string,"longitude": number | null,"occupation": string | null,"onboarded_at": string | null,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "age_range"?: string | null,"avatar_path"?: string | null,"city"?: string | null,"country"?: string | null,"created_at"?: string,"currency"?: string,"display_name"?: string | null,"gender_identity"?: string | null,"id": string,"latitude"?: number | null,"locale"?: string,"longitude"?: number | null,"occupation"?: string | null,"onboarded_at"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "age_range"?: string | null,"avatar_path"?: string | null,"city"?: string | null,"country"?: string | null,"created_at"?: string,"currency"?: string,"display_name"?: string | null,"gender_identity"?: string | null,"id"?: string,"latitude"?: number | null,"locale"?: string,"longitude"?: number | null,"occupation"?: string | null,"onboarded_at"?: string | null,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"purchase_comparisons": {
                  Row: {
                    "candidate_ids": (string)[],"created_at": string,"id": string,"owner_id": string,"result": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "candidate_ids": (string)[],"created_at"?: string,"id"?: string,"owner_id": string,"result": NonNullable<Json>
                  }
                  Update: {
                    "candidate_ids"?: (string)[],"created_at"?: string,"id"?: string,"owner_id"?: string,"result"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchase_comparisons_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"sharing_invitations": {
                  Row: {
                    "accepted_by": string | null,"created_at": string,"expires_at": string,"id": string,"label": string | null,"outfit_id": string | null,"owner_id": string,"status": string,"token": string,"wardrobe_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_by"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"label"?: string | null,"outfit_id"?: string | null,"owner_id": string,"status"?: string,"token"?: string,"wardrobe_id"?: string | null
                  }
                  Update: {
                    "accepted_by"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"label"?: string | null,"outfit_id"?: string | null,"owner_id"?: string,"status"?: string,"token"?: string,"wardrobe_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "sharing_invitations_accepted_by_fkey"
      columns: ["accepted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sharing_invitations_outfit_id_fkey"
      columns: ["outfit_id"]
isOneToOne: false
      referencedRelation: "outfits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sharing_invitations_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sharing_invitations_wardrobe_id_fkey"
      columns: ["wardrobe_id"]
isOneToOne: false
      referencedRelation: "wardrobes"
      referencedColumns: ["id"]
    }
                  ]
                },"shopping_candidates": {
                  Row: {
                    "attributes": NonNullable<Json>,"brand": string | null,"category": string,"created_at": string,"currency": string,"decided_at": string | null,"decision": string | null,"id": string,"image_path": string | null,"item_id": string | null,"name": string,"owner_id": string,"price": number | null,"report": Json | null,"score": number | null,"source_url": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attributes": NonNullable<Json>,"brand"?: string | null,"category": string,"created_at"?: string,"currency"?: string,"decided_at"?: string | null,"decision"?: string | null,"id"?: string,"image_path"?: string | null,"item_id"?: string | null,"name": string,"owner_id": string,"price"?: number | null,"report"?: Json | null,"score"?: number | null,"source_url"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "attributes"?: NonNullable<Json>,"brand"?: string | null,"category"?: string,"created_at"?: string,"currency"?: string,"decided_at"?: string | null,"decision"?: string | null,"id"?: string,"image_path"?: string | null,"item_id"?: string | null,"name"?: string,"owner_id"?: string,"price"?: number | null,"report"?: Json | null,"score"?: number | null,"source_url"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shopping_candidates_category_fkey"
      columns: ["category"]
isOneToOne: false
      referencedRelation: "clothing_categories"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "shopping_candidates_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shopping_candidates_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"shopping_recommendations": {
                  Row: {
                    "budget": number | null,"created_at": string,"currency": string | null,"id": string,"owner_id": string,"plan": NonNullable<Json>,"request": string
                  }
                  ComputedFields: never
                  Insert: {
                    "budget"?: number | null,"created_at"?: string,"currency"?: string | null,"id"?: string,"owner_id": string,"plan": NonNullable<Json>,"request": string
                  }
                  Update: {
                    "budget"?: number | null,"created_at"?: string,"currency"?: string | null,"id"?: string,"owner_id"?: string,"plan"?: NonNullable<Json>,"request"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shopping_recommendations_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"style_profiles": {
                  Row: {
                    "aesthetics": NonNullable<Json>,"colours": NonNullable<Json>,"created_at": string,"id": string,"owner_id": string,"source": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aesthetics": NonNullable<Json>,"colours"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"owner_id": string,"source": string
                  }
                  Update: {
                    "aesthetics"?: NonNullable<Json>,"colours"?: NonNullable<Json>,"created_at"?: string,"id"?: string,"owner_id"?: string,"source"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "style_profiles_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"style_quiz_responses": {
                  Row: {
                    "created_at": string,"favourite": boolean,"id": string,"liked": boolean,"look_id": string,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"favourite"?: boolean,"id"?: string,"liked": boolean,"look_id": string,"owner_id": string
                  }
                  Update: {
                    "created_at"?: string,"favourite"?: boolean,"id"?: string,"liked"?: boolean,"look_id"?: string,"owner_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "style_quiz_responses_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"subscriptions": {
                  Row: {
                    "cancel_at_period_end": boolean,"created_at": string,"current_period_end": string | null,"owner_id": string,"plan_id": string,"provider": string | null,"provider_subscription_id": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"owner_id": string,"plan_id"?: string,"provider"?: string | null,"provider_subscription_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "cancel_at_period_end"?: boolean,"created_at"?: string,"current_period_end"?: string | null,"owner_id"?: string,"plan_id"?: string,"provider"?: string | null,"provider_subscription_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscriptions_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    }
                  ]
                },"support_tickets": {
                  Row: {
                    "created_at": string,"email": string | null,"id": string,"message": string,"owner_id": string | null,"status": string,"subject": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"message": string,"owner_id"?: string | null,"status"?: string,"subject": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"id"?: string,"message"?: string,"owner_id"?: string | null,"status"?: string,"subject"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "support_tickets_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"travel_plans": {
                  Row: {
                    "activities": (string)[],"created_at": string,"destination": string,"ends_on": string,"id": string,"laundry_available": boolean,"max_items": number | null,"owner_id": string,"plan": Json | null,"purpose": string | null,"starts_on": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activities"?: (string)[],"created_at"?: string,"destination": string,"ends_on": string,"id"?: string,"laundry_available"?: boolean,"max_items"?: number | null,"owner_id": string,"plan"?: Json | null,"purpose"?: string | null,"starts_on": string,"updated_at"?: string
                  }
                  Update: {
                    "activities"?: (string)[],"created_at"?: string,"destination"?: string,"ends_on"?: string,"id"?: string,"laundry_available"?: boolean,"max_items"?: number | null,"owner_id"?: string,"plan"?: Json | null,"purpose"?: string | null,"starts_on"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "travel_plans_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"usage_records": {
                  Row: {
                    "metric": string,"owner_id": string,"period": string,"used": number
                  }
                  ComputedFields: never
                  Insert: {
                    "metric": string,"owner_id": string,"period": string,"used"?: number
                  }
                  Update: {
                    "metric"?: string,"owner_id"?: string,"period"?: string,"used"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "usage_records_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_devices": {
                  Row: {
                    "created_at": string,"id": string,"owner_id": string,"platform": string,"push_token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"owner_id": string,"platform": string,"push_token": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"owner_id"?: string,"platform"?: string,"push_token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_devices_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_measurements": {
                  Row: {
                    "bottom_size": string | null,"chest_cm": number | null,"created_at": string,"height_cm": number | null,"hips_cm": number | null,"inseam_cm": number | null,"owner_id": string,"shoe_size": string | null,"top_size": string | null,"updated_at": string,"waist_cm": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "bottom_size"?: string | null,"chest_cm"?: number | null,"created_at"?: string,"height_cm"?: number | null,"hips_cm"?: number | null,"inseam_cm"?: number | null,"owner_id": string,"shoe_size"?: string | null,"top_size"?: string | null,"updated_at"?: string,"waist_cm"?: number | null
                  }
                  Update: {
                    "bottom_size"?: string | null,"chest_cm"?: number | null,"created_at"?: string,"height_cm"?: number | null,"hips_cm"?: number | null,"inseam_cm"?: number | null,"owner_id"?: string,"shoe_size"?: string | null,"top_size"?: string | null,"updated_at"?: string,"waist_cm"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_measurements_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_preferences": {
                  Row: {
                    "aesthetics": (string)[],"avoid_materials": (string)[],"avoid_repeat_days": number,"brands": (string)[],"categories": (string)[],"climate": string | null,"comfort": string | null,"created_at": string,"cultural": (string)[],"disliked_colours": (string)[],"fabrics": (string)[],"favourite_colours": (string)[],"modesty": string | null,"monthly_budget": number | null,"owner_id": string,"preferred_fit": string | null,"scoring_weights": Json | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aesthetics"?: (string)[],"avoid_materials"?: (string)[],"avoid_repeat_days"?: number,"brands"?: (string)[],"categories"?: (string)[],"climate"?: string | null,"comfort"?: string | null,"created_at"?: string,"cultural"?: (string)[],"disliked_colours"?: (string)[],"fabrics"?: (string)[],"favourite_colours"?: (string)[],"modesty"?: string | null,"monthly_budget"?: number | null,"owner_id": string,"preferred_fit"?: string | null,"scoring_weights"?: Json | null,"updated_at"?: string
                  }
                  Update: {
                    "aesthetics"?: (string)[],"avoid_materials"?: (string)[],"avoid_repeat_days"?: number,"brands"?: (string)[],"categories"?: (string)[],"climate"?: string | null,"comfort"?: string | null,"created_at"?: string,"cultural"?: (string)[],"disliked_colours"?: (string)[],"fabrics"?: (string)[],"favourite_colours"?: (string)[],"modesty"?: string | null,"monthly_budget"?: number | null,"owner_id"?: string,"preferred_fit"?: string | null,"scoring_weights"?: Json | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_preferences_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"virtual_try_on_jobs": {
                  Row: {
                    "attempts": number,"candidate_id": string | null,"created_at": string,"error": string | null,"id": string,"is_saved": boolean,"item_id": string | null,"item_ids": string[],"look_key": string | null,"owner_id": string,"person_path": string | null,"provider": string | null,"provider_job_id": string | null,"result_path": string | null,"status": Database["public"]['Enums']["job_status"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"candidate_id"?: string | null,"created_at"?: string,"error"?: string | null,"id"?: string,"is_saved"?: boolean,"item_id"?: string | null,"item_ids"?: string[],"look_key"?: string | null,"owner_id": string,"person_path"?: string | null,"provider"?: string | null,"provider_job_id"?: string | null,"result_path"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"updated_at"?: string
                  }
                  Update: {
                    "attempts"?: number,"candidate_id"?: string | null,"created_at"?: string,"error"?: string | null,"id"?: string,"is_saved"?: boolean,"item_id"?: string | null,"item_ids"?: string[],"look_key"?: string | null,"owner_id"?: string,"person_path"?: string | null,"provider"?: string | null,"provider_job_id"?: string | null,"result_path"?: string | null,"status"?: Database["public"]['Enums']["job_status"],"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "virtual_try_on_jobs_candidate_id_fkey"
      columns: ["candidate_id"]
isOneToOne: false
      referencedRelation: "shopping_candidates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "virtual_try_on_jobs_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "virtual_try_on_jobs_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"wardrobe_analytics": {
                  Row: {
                    "captured_on": string,"owner_id": string,"snapshot": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "captured_on"?: string,"owner_id": string,"snapshot": NonNullable<Json>
                  }
                  Update: {
                    "captured_on"?: string,"owner_id"?: string,"snapshot"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "wardrobe_analytics_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"wardrobe_gap_reports": {
                  Row: {
                    "created_at": string,"id": string,"owner_id": string,"report": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"owner_id": string,"report": NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"owner_id"?: string,"report"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "wardrobe_gap_reports_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"wardrobe_members": {
                  Row: {
                    "created_at": string,"user_id": string,"wardrobe_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string,"wardrobe_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string,"wardrobe_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wardrobe_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wardrobe_members_wardrobe_id_fkey"
      columns: ["wardrobe_id"]
isOneToOne: false
      referencedRelation: "wardrobes"
      referencedColumns: ["id"]
    }
                  ]
                },"wardrobes": {
                  Row: {
                    "created_at": string,"id": string,"is_default": boolean,"kind": string,"name": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_default"?: boolean,"kind"?: string,"name": string,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_default"?: boolean,"kind"?: string,"name"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wardrobes_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"wear_history": {
                  Row: {
                    "created_at": string,"event_id": string | null,"id": string,"item_id": string,"outfit_id": string | null,"owner_id": string,"worn_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id"?: string | null,"id"?: string,"item_id": string,"outfit_id"?: string | null,"owner_id": string,"worn_on"?: string
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string | null,"id"?: string,"item_id"?: string,"outfit_id"?: string | null,"owner_id"?: string,"worn_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wear_history_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wear_history_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "clothing_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wear_history_outfit_id_fkey"
      columns: ["outfit_id"]
isOneToOne: false
      referencedRelation: "outfits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wear_history_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"weather_cache": {
                  Row: {
                    "fetched_at": string,"key": string,"payload": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "fetched_at"?: string,"key": string,"payload": NonNullable<Json>
                  }
                  Update: {
                    "fetched_at"?: string,"key"?: string,"payload"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"wishlists": {
                  Row: {
                    "candidate_id": string | null,"category": string | null,"colour_hex": string | null,"created_at": string,"currency": string,"id": string,"name": string,"owner_id": string,"priority": number,"reason": string | null,"target_price": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "candidate_id"?: string | null,"category"?: string | null,"colour_hex"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"name": string,"owner_id": string,"priority"?: number,"reason"?: string | null,"target_price"?: number | null
                  }
                  Update: {
                    "candidate_id"?: string | null,"category"?: string | null,"colour_hex"?: string | null,"created_at"?: string,"currency"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"priority"?: number,"reason"?: string | null,"target_price"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "wishlists_candidate_id_fkey"
      columns: ["candidate_id"]
isOneToOne: false
      referencedRelation: "shopping_candidates"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "wishlists_category_fkey"
      columns: ["category"]
isOneToOne: false
      referencedRelation: "clothing_categories"
      referencedColumns: ["slug"]
    },{
      foreignKeyName: "wishlists_owner_id_fkey"
      columns: ["owner_id"]
isOneToOne: false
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
            "accept_invitation":
{ Args: { "invite_token": string }; Returns: Json
                           },
"admin_failed_jobs":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"error": string,"id": string,"kind": string,"model": string,"provider": string
            }[]
                           },
"admin_overview":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_payments":
{ Args: Record<PropertyKey, never>; Returns: {
              "amount": number | null,
"created_at": string,
"currency": string | null,
"id": string,
"kind": string,
"owner_id": string | null,
"provider": string,
"provider_event_id": string,
"provider_payment_id": string | null,
"status": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "payment_transactions"
        isOneToOne: false
        isSetofReturn: true
      } },
"admin_set":
{ Args: { "key": string,"target": string,"value": Json }; Returns: undefined
                           },
"admin_users":
{ Args: { "page"?: number,"search"?: string }; Returns: {
              "created_at": string,"display_name": string,"email": string,"id": string,"items": number,"last_sign_in_at": string,"plan_id": string,"status": string
            }[]
                           },
"confirm_purchase":
{ Args: { "candidate": string }; Returns: string
                           },
"consume_usage":
{ Args: { "metric": string }; Returns: Json
                           },
"export_my_data":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"log_wear":
{ Args: { "event"?: string,"item_ids": (string)[],"outfit"?: string,"worn"?: string }; Returns: number
                           },
"match_items":
{ Args: { "match_count"?: number,"min_similarity"?: number,"query_embedding": string }; Returns: {
              "item_id": string,"similarity": number
            }[]
                           },
"my_entitlements":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"shared_view":
{ Args: { "outfit"?: string,"wardrobe"?: string }; Returns: Json
                           },
"srv_check_maintenance":
{ Args: { "candidate": string }; Returns: boolean
                           },
"srv_consume":
{ Args: { "metric": string,"uid": string }; Returns: Json
                           },
"srv_expired_objects":
{ Args: Record<PropertyKey, never>; Returns: {
              "bucket": string,"path": string
            }[]
                           },
"srv_has_feature":
{ Args: { "feature": string,"uid": string }; Returns: boolean
                           },
"srv_morning_recipients":
{ Args: Record<PropertyKey, never>; Returns: {
              "look": string,"owner_id": string,"pieces": (string)[],"tokens": (string)[]
            }[]
                           },
"srv_refund":
{ Args: { "metric": string,"uid": string }; Returns: undefined
                           }
          }
          Enums: {
            "item_status": "available"|"worn"|"needs_washing"|"washing"|"drying"|"ironing"|"dry_cleaner"|"repair"|"archived","job_status": "queued"|"processing"|"completed"|"failed"|"cancelled"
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
            "item_status": ["available", "worn", "needs_washing", "washing", "drying", "ironing", "dry_cleaner", "repair", "archived"],"job_status": ["queued", "processing", "completed", "failed", "cancelled"]
          }
        }
} as const
