import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { supabase } from './supabase'

const AuthCtx = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined) // undefined = masih memuat
  const [profil, setProfil] = useState(null)
  const [belumBaca, setBelumBaca] = useState(0)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const muatProfil = useCallback(async () => {
    if (!session?.user) { setProfil(null); return }
    const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
    setProfil(data)
  }, [session?.user?.id])

  useEffect(() => { muatProfil() }, [muatProfil])

  // Kiraan notifikasi belum dibaca + kemas kini serta-merta
  const kiraBelumBaca = useCallback(async () => {
    if (!session?.user) { setBelumBaca(0); return }
    const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true })
      .eq('recipient_id', session.user.id).eq('dibaca', false)
    setBelumBaca(count ?? 0)
  }, [session?.user?.id])

  useEffect(() => {
    if (!session?.user) return
    kiraBelumBaca()
    const ch = supabase.channel('notif-' + session.user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${session.user.id}` }, kiraBelumBaca)
      .subscribe()
    const fokus = () => kiraBelumBaca()
    window.addEventListener('focus', fokus)
    return () => { supabase.removeChannel(ch); window.removeEventListener('focus', fokus) }
  }, [session?.user?.id, kiraBelumBaca])

  const value = { session, user: session?.user ?? null, profil, muatProfil, belumBaca, kiraBelumBaca, memuat: session === undefined }
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
