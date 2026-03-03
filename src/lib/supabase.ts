import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://ejldzpzotjalantwqqyx.supabase.co'
const supabaseAnonKey = 'sb_publishable_6csKUyQ8D0Wth2mmMthObw_iiToVtXl'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
