import { createClient } from '@supabase/supabase-js'

// GANTI DENGAN URL & KEY PUNYA KAMU
const supabaseUrl = 'https://gmxnutpfyfgahlafvjwg.supabase.co'
const supabaseKey = 'sb_publishable_pTj-Zo-1EsHrG1APia5ylQ_klT4U-b0'

export const supabase = createClient(supabaseUrl, supabaseKey)