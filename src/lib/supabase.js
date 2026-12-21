import { createClient } from '@supabase/supabase-js'

// Kunci "publishable" ini selamat diletak di laman (keselamatan dijaga oleh RLS di database).
// JANGAN letak kunci secret / service_role di sini.
export const SUPABASE_URL = 'https://felfgckvvhqebrsckjlm.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_4zzr2k0aEt--bkT9dXtidg_hwv9_I84'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

// Medan profil yang dipaparkan bersama post/komen
export const AUTHOR_FIELDS = 'id, username, nama, peranan, avatar_url, disahkan'
