import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
// Use the variable name from .env.local as fallback
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  // Only throw in browser during dev to avoid build issues if env is missing in some contexts
  if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development') {
    console.warn('Missing Supabase Environment Variables!')
  }
}

export const supabase = createClient(supabaseUrl || '', supabaseAnonKey || '')
