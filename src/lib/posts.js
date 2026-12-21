import { supabase, AUTHOR_FIELDS } from './supabase'

export const POST_SELECT = `*, author:profiles!posts_author_id_fkey(${AUTHOR_FIELDS}), listing:listings!posts_listing_id_fkey(id, tajuk, penulis, harga, kulit_url, pra_tempah)`

// Lampirkan post asal kepada setiap perkongsian semula (pertanyaan berasingan, lebih selamat)
export async function lampirAsal(posts) {
  const ids = [...new Set(posts.filter((p) => p.repost_of).map((p) => p.repost_of))]
  if (ids.length === 0) return posts
  const { data } = await supabase.from('posts').select(POST_SELECT).in('id', ids).eq('dipadam', false)
  const peta = new Map((data ?? []).map((p) => [p.id, p]))
  return posts.map((p) => (p.repost_of ? { ...p, asal: peta.get(p.repost_of) ?? null } : p))
}

export const SAIZ_HALAMAN = 15

// Tambah status suka / kongsi / simpan untuk pengguna semasa
export async function lengkapkanStatus(senarai, userId) {
  const posts = (await lampirAsal(senarai)).filter((p) => !p.repost_of || p.asal)
  const sasaran = posts.map((p) => p.asal ?? p).filter(Boolean)
  if (!userId || sasaran.length === 0) return posts.map((p) => ({ ...p, _status: {} }))
  const ids = [...new Set(sasaran.map((p) => p.id))]
  const [suka, simpan, kongsi] = await Promise.all([
    supabase.from('likes').select('post_id').eq('user_id', userId).in('post_id', ids),
    supabase.from('bookmarks').select('post_id').eq('user_id', userId).in('post_id', ids),
    supabase.from('posts').select('repost_of').eq('author_id', userId).in('repost_of', ids),
  ])
  const S = new Set((suka.data ?? []).map((r) => r.post_id))
  const B = new Set((simpan.data ?? []).map((r) => r.post_id))
  const K = new Set((kongsi.data ?? []).map((r) => r.repost_of))
  return posts.map((p) => {
    const id = (p.asal ?? p).id
    return { ...p, _status: { suka: S.has(id), simpan: B.has(id), kongsi: K.has(id) } }
  })
}

export async function ambilSuapan({ userId, tapis = 'semua', sebelum, authorId }) {
  let q = supabase.from('posts').select(POST_SELECT).eq('dipadam', false)
    .order('created_at', { ascending: false }).limit(SAIZ_HALAMAN)
  if (sebelum) q = q.lt('created_at', sebelum)
  if (authorId) q = q.eq('author_id', authorId)
  if (tapis === 'mengikuti' && userId) {
    const { data: f } = await supabase.from('follows').select('following_id').eq('follower_id', userId)
    q = q.in('author_id', [userId, ...(f ?? []).map((r) => r.following_id)])
  }
  if (tapis === 'penulis' || tapis === 'penerbit') {
    q = supabase.from('posts').select(POST_SELECT.replace('author:profiles!posts_author_id_fkey(', 'author:profiles!posts_author_id_fkey!inner('))
      .eq('dipadam', false).eq('author.peranan', tapis).is('repost_of', null)
      .order('created_at', { ascending: false }).limit(SAIZ_HALAMAN)
    if (sebelum) q = q.lt('created_at', sebelum)
  }
  if (tapis === 'ulasan') q = q.eq('jenis', 'ulasan')
  const { data, error } = await q
  if (error) throw error
  return { posts: await lengkapkanStatus(data, userId), habis: data.length < SAIZ_HALAMAN }
}

export async function togolSuka(userId, postId, sedangSuka) {
  if (sedangSuka) return supabase.from('likes').delete().eq('user_id', userId).eq('post_id', postId)
  return supabase.from('likes').insert({ user_id: userId, post_id: postId })
}

export async function togolSimpan(userId, postId, sedangSimpan) {
  if (sedangSimpan) return supabase.from('bookmarks').delete().eq('user_id', userId).eq('post_id', postId)
  return supabase.from('bookmarks').insert({ user_id: userId, post_id: postId })
}

export async function togolKongsi(userId, postId, sedangKongsi) {
  if (sedangKongsi) return supabase.from('posts').delete().eq('author_id', userId).eq('repost_of', postId)
  return supabase.from('posts').insert({ author_id: userId, repost_of: postId, jenis: 'teks', isi: '' })
}
