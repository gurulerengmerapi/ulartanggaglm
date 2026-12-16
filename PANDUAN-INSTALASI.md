# Panduan Pasang Ular Tangga TKA

Kerjakan berurutan. Kalau macet, kirim screenshot ke Claude dan sebut Anda sampai di langkah berapa. Pakai laptop supaya lebih mudah.

## Isi paket

| File | Untuk apa | Ditaruh di mana |
|---|---|---|
| `ular-tangga-tka-web.zip` | Game siswa + panel admin | GitHub, lalu otomatis online di Vercel |
| `SETUP_SUPABASE.sql` | Database dan aturan permainan | Supabase > SQL Editor |
| `Kode.gs` | Sinkron soal dan rekap nilai | Google Sheets > Extensions > Apps Script |

---

## Langkah 1: Online-kan dulu (mode demo)

Game bisa langsung dicoba sebelum database disiapkan.

1. Ekstrak `ular-tangga-tka-web.zip`. Di dalamnya harus langsung terlihat `index.html`.
2. Buat repository baru di [github.com/new](https://github.com/new), misalnya `ular-tangga-tka`. **Jangan** centang README.
3. Buka folder hasil ekstrak (yang ada `index.html`-nya). Klik address bar folder, ketik `powershell`, Enter.
4. Jalankan satu per satu (ganti `USERNAME`):
   ```
   git init
   git add .
   git commit -m "Upload pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME/ular-tangga-tka.git
   git push -u origin main
   ```
   Tidak mau pakai perintah? Pakai [GitHub Desktop](https://desktop.github.com): **Add local repository** > pilih folder ini > **Publish repository**.
5. Buka [vercel.com](https://vercel.com) > login dengan GitHub > **Add New > Project** > pilih `ular-tangga-tka` > **Deploy**. Tidak ada setting yang perlu diubah.
6. Buka link dari Vercel di HP (posisi landscape).
   - Game: `https://nama-anda.vercel.app` (tekan Masuk, langsung main)
   - Admin: `https://nama-anda.vercel.app/admin.html` (mode demo: username `admin`, password `admin`)

Catat link Vercel itu. Nanti dipakai di Langkah 3.

---

## Langkah 2: Siapkan Supabase

1. Buka [supabase.com](https://supabase.com) > **New project**. Region: **Southeast Asia (Singapore)**.
2. Menu kiri **SQL Editor** > **New query**. Buka `SETUP_SUPABASE.sql` dengan Notepad, salin **semua**, tempel, klik **Run**. Kalau muncul peringatan *destructive operation*, pilih **Run this query**.
3. Berhasil bila muncul tulisan `SETUP SELESAI`.
4. Buat akun admin Anda. **New query** lagi, tempel baris ini, **ganti password-nya**, lalu Run:
   ```sql
   select buat_admin('guru', 'GANTI_DENGAN_PASSWORD_ANDA');
   ```
   `guru` adalah username. Password minimal 8 karakter. Lupa password? Jalankan lagi baris ini dengan password baru.
5. Catat dua hal ini:
   - **Project URL**: Project Settings > Data API (bentuknya `https://abcdefgh.supabase.co`)
   - **Kunci**: Project Settings > API Keys

| Kunci | Dipakai di | Rahasia? |
|---|---|---|
| `anon public` atau `sb_publishable_...` | `js/config.js` | Tidak, boleh terlihat |
| `service_role` atau `sb_secret_...` | Hanya Script Properties di Langkah 5 | **Ya. Jangan pernah taruh di config.js atau GitHub** |

---

## Langkah 3: Aktifkan login Google

1. Buka [console.cloud.google.com](https://console.cloud.google.com) > buat project baru.
2. Cari **Google Auth Platform** (atau *OAuth consent screen*) > isi nama aplikasi dan email > Audience: **External** > simpan > **Publish app**.
3. **Clients** (atau *Credentials*) > **Create OAuth client** > tipe **Web application**:
   - Authorized JavaScript origins: `https://nama-anda.vercel.app`
   - Authorized redirect URIs: `https://abcdefgh.supabase.co/auth/v1/callback` (pakai Project URL Anda)
4. Salin **Client ID** dan **Client Secret**.
5. Di Supabase: **Authentication > Sign In / Providers > Google** > Enable > tempel keduanya > **Save**.
6. Di Supabase: **Authentication > URL Configuration**:
   - Site URL: `https://nama-anda.vercel.app`
   - Redirect URLs, tambahkan: `https://nama-anda.vercel.app/**`

---

## Langkah 4: Sambungkan game ke Supabase

1. Buka file `js/config.js` dengan Notepad, isi:
   ```js
   SUPABASE_URL: 'https://abcdefgh.supabase.co',
   SUPABASE_ANON_KEY: 'kunci-anon-atau-publishable-anda',
   ```
2. Simpan, lalu di PowerShell pada folder yang sama:
   ```
   git add .
   git commit -m "Sambung ke Supabase"
   git push
   ```
3. Tunggu 1 menit, buka link game. Tulisan "Mode demo" sudah hilang. Login dengan Google.

Sampai sini game sudah bisa dipakai, dengan 9 soal contoh. Soal bisa ditambah langsung dari panel admin. Langkah 5 diperlukan kalau Anda ingin mengisi soal lewat Spreadsheet.

---

## Langkah 5: Soal dan rekap di Google Sheets

1. Buat Google Sheets baru > **Extensions > Apps Script**.
2. Hapus isi yang ada, tempel seluruh isi `Kode.gs`, Simpan.
3. Klik ikon gerigi **Project Settings** > **Script Properties** > tambahkan dua baris:
   - `SUPABASE_URL` = Project URL Anda
   - `SUPABASE_SERVICE_KEY` = kunci `service_role` atau `sb_secret_...`
4. Kembali ke Spreadsheet, refresh. Muncul menu **Ular Tangga TKA**.
5. **1. Siapkan sheet** (izinkan akses saat diminta). Muncul tab `Soal`, `Nilai`, `Finish`.
6. Isi soal di tab `Soal`, satu baris satu soal:

| Kolom | Isi |
|---|---|
| `id` | Kosongkan, terisi otomatis |
| `mapel` | Matematika / Bahasa Indonesia / IPA |
| `materi` | Boleh kosong |
| `soal`, `a`, `b`, `c`, `d` | Teks soal dan pilihannya |
| `kunci` | A, B, C, atau D |
| `pembahasan` | Tampil ke siswa setelah finish |
| `url_gambar` | Boleh kosong. Link Drive harus di-share *Anyone with the link* |
| `aktif` | YA atau TIDAK |

7. **2. Sinkronkan soal ke game**. Soal contoh bawaan akan diganti soal dari Sheets. Soal yang Anda buat di panel admin tidak ikut terhapus.
8. **3. Ambil rekap nilai** kapan saja untuk mengisi tab `Nilai` dan `Finish`.

Kalau nama mapel Anda berbeda dari tiga mapel bawaan, centang mapel itu di **admin > Pengaturan**.

**Opsional, tombol sinkron di panel admin:** di Apps Script klik **Deploy > New deployment > Web app**, Execute as **Me**, Who has access **Anyone**. Salin URL `/exec`, tempel ke `GAS_URL` di `js/config.js`, lalu push lagi.

---

## Langkah 6: Uji sebelum dipakai di kelas

- [ ] Login Google di HP berhasil
- [ ] Dua HP, dua akun: keduanya saling melihat avatar dan gerakan
- [ ] Jawab benar: maju sesuai dadu
- [ ] Jawab salah: mundur 1 kotak
- [ ] Sampai 100: muncul layar Finish dan poin bertambah
- [ ] Beli item di toko: avatar berubah
- [ ] Admin: ganti tema, lalu di HP masuk ke papan lagi dan tema berubah
- [ ] Admin: Laporan terisi dan bisa diunduh Excel

---

## Kalau ada masalah

| Masalah | Penyebab dan solusi |
|---|---|
| Masih tulisan "Mode demo" | `config.js` belum diisi atau belum di-push |
| `redirect_uri_mismatch` | Redirect URI di Google Cloud tidak sama persis dengan `.../auth/v1/callback` |
| Setelah login kembali ke `localhost` | Site URL di Supabase belum diganti ke link Vercel |
| `disallowed_useragent` | Link dibuka dari dalam WhatsApp/TikTok. Buka di Chrome atau Safari |
| Akun belajar.id ditolak Google | Admin domain sekolah bisa membatasi aplikasi luar. Coba dengan akun Gmail orang tua |
| "Could not find the function" | SQL di Langkah 2 belum dijalankan sampai selesai |
| "Belum ada soal aktif" | Centang mapel yang benar di admin > Pengaturan |
| Avatar teman tidak muncul | Supabase > Database > Publications > `supabase_realtime` > pastikan tabel `papan` aktif |
| Game tidak bisa dibuka setelah libur | Supabase gratis di-pause bila sekitar 7 hari tidak dipakai. Buka dashboard > **Restore project** |
| HP patah-patah | Tekan tombol **HD** di game sampai berubah jadi **Lite** |
| Tidak bisa layar penuh di iPhone | Safari > Share > **Add to Home Screen** |
