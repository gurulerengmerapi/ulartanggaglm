// Penghubung ke Supabase. Bila config kosong, memakai backend tiruan (mode demo).
import { demoApi } from './demo.js';

const C = window.APP_CONFIG || {};
const aktif = C.SUPABASE_URL && C.SUPABASE_ANON_KEY;

function pesan(e) {
  const m = (e && e.message) || String(e);
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Koneksi internet terputus. Coba lagi.';
  return m;
}

let kanalReaksi = null;
function supaApi() {
  const sb = window.supabase.createClient(C.SUPABASE_URL.replace(/\/+$/, ''), C.SUPABASE_ANON_KEY);
  return {
    demo: false,
    async user() { return (await sb.auth.getSession()).data.session?.user || null; },
    async login() {
      const { error } = await sb.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } }
      });
      if (error) throw new Error(pesan(error));
    },
    async logout() { await sb.auth.signOut(); },
    async rpc(nama, args) {
      const { data, error } = await sb.rpc(nama, args || {});
      if (error) throw new Error(pesan(error));
      return data;
    },
    async papan(ids) {
      const { data, error } = await sb.from('papan').select('*').in('profil_id', ids);
      if (error) throw new Error(pesan(error));
      return data;
    },
    // onBaris: posisi/tampilan seorang pemain berubah. onOnline: daftar id yang sedang online.
    realtime(id, onBaris, onOnline) {
      const data = sb.channel('papan-ubah')
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'papan' }, p => onBaris(p.new))
        .subscribe();
      const hadir = sb.channel('online', { config: { presence: { key: id } } });
      hadir.on('presence', { event: 'sync' }, () => onOnline(Object.keys(hadir.presenceState())))
        .subscribe(s => { if (s === 'SUBSCRIBED') hadir.track({ t: Date.now() }); });
      return () => { sb.removeChannel(data); sb.removeChannel(hadir); };
    },
    pantauOnline(cb) {
      const ch = sb.channel('online');
      ch.on('presence', { event: 'sync' }, () => cb(Object.keys(ch.presenceState()))).subscribe();
    },
    // Reaksi emoji: dikirim langsung antar HP lewat Broadcast, tidak disimpan di database
    pantauReaksi(cb) {
      kanalReaksi = sb.channel('reaksi', { config: { broadcast: { self: true } } });
      const k = kanalReaksi;
      k.on('broadcast', { event: 'r' }, m => cb(m.payload || {})).subscribe();
      return () => { sb.removeChannel(k); if (kanalReaksi === k) kanalReaksi = null; };
    },
    kirimReaksi(id, e) { kanalReaksi?.send({ type: 'broadcast', event: 'r', payload: { id, e } }); }
  };
}

export const API = aktif ? supaApi() : demoApi();
