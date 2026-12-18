import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Sans ces deux valeurs, l'appli tourne en « mode local » : tout reste sur l'appareil.
export const supabase = url && key ? createClient(url, key) : null
export const cloudEnabled = Boolean(supabase)
