import { createClient } from '@supabase/supabase-js'

// Credenciais lidas do .env (nunca versionado — veja .gitignore)
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const configurado = Boolean(url && key)
export const supabase = createClient(url || 'http://localhost', key || 'sem-chave')
