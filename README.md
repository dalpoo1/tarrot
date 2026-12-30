# Meja Ramal

Game baca tarot 3D untuk seru-seruan. Tanya apa saja, kocok dek 78 kartu di meja beludru, pilih kartu yang menarik perhatianmu, lalu biarkan kartu-kartu itu bercerita.

Tersedia dalam **English (default)** dan **Bahasa Indonesia** — seluruh antarmuka, wajah kartu di meja 3D, narasi, riwayat, gambar bagikan, dan tautan bagikan mengikuti bahasa yang dipilih.

Dibangun dengan **React 19 + TypeScript + Three.js (React Three Fiber)**, tanpa akun. **Cerita AI (DeepSeek) aktif secara default** dan bisa dimatikan lewat dialog Pengaturan — API key hanya disimpan di server (serverless function di Vercel). Saat AI dimatikan atau tidak tersedia, semua ramalan tetap berjalan offline di browser memakai mesin template.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # build produksi ke dist/
npm run preview  # pratinjau build produksi di http://localhost:4173
```

## Cara bermain

1. Pilih bahasa lewat tombol **EN | ID** di kanan atas (atau di header panel bacaan). Pilihan bahasa disimpan di perangkat; defaultnya English.
2. Pilih topik (Love, Career, Money, Friends, Today) atau tulis pertanyaanmu sendiri. Tiap topik punya beberapa contoh pertanyaan yang dipilih acak saat topik diketuk; tombol dadu di kolom pertanyaan menampilkan contoh lain lagi.
3. Pilih cara baca: **One Card** (quick look), **Three Cards** (past–present–what's next), atau **Five Cards** (five layers).
4. Pilih gaya peramal: **Mystic**, **Casual**, atau **Bestie** (Mistis, Santai, Bestie Nyelekit), plus menu spesial **Gen Z** (Anak Jaksel) yang tampil terpisah dengan warna lime–pink dan label *SPESIAL*. Tiap persona menampilkan deskripsi + satu kalimat contoh khasnya.
5. Tekan **Shuffle the deck**. Dek dikocok di atas lingkaran astrolabe, lalu sembilan kartu tertutup ditawarkan.
6. Ketuk kartu yang kamu mau (atau tekan **Random** / **Acak** bila tidak bisa memilih). Ulangi sampai jumlah kartu spread terpenuhi — kartu yang dipilih langsung menempati posisinya di meja.
7. Kartu dibuka satu per satu dengan kilau cahaya, lalu panel bacaan muncul: headline/punchline dari Cerita AI (bila AI aktif) di atas inti ramalan, skor energi, alur bacaan per posisi (satu blok konteks untuk tiap kartu), benang merah, langkah berikutnya, serta arti dasar tiap kartu yang bisa dilipat. Detail tambahan (angka & warna hoki, kartu dominan) dan glosarium istilah juga dilipat agar bacaan tidak menumpuk.
8. Di panel bacaan kamu bisa menyorot kartu di meja 3D, mengocok ulang, membuka dialog **Simpan kartu** (pratinjau kartu bagikan format **Story 9:16** 1080×1920 atau **Feed 4:5** 1080×1350, unduh PNG, bagikan file, salin tautan), atau memulai ramalan baru.

Hal-hal kecil lainnya:

- **Dua kucing penjaga meja**: **Kopi** (tuxedo hitam-putih) duduk di sisi kiri dan **Susu** (siamese krem bertitik cokelat) di sisi kanan lingkaran astrolabe. Arahkan kursor untuk melihat pendaran kuningan di bawahnya, lalu **klik/ketuk** salah satunya: ia melompat kecil, memiringkan kepala, mengibaskan ekor lebih cepat, mengeong (disintesis Web Audio — Kopi lebih rendah, Susu lebih tinggi & sengau), dan menampilkan gelembung kata dalam bahasa aktif. Saat fase memilih kartu, klik pada kucing tidak akan memilih kartu. Di ponsel, kucing muncul mengintip di tepi atas halaman depan dan bisa disentuh setelah permainan dimulai (fase pilih/baca).
- **Ganti bahasa kapan saja** - saat panel bacaan terbuka, ramalan langsung ditulis ulang dalam bahasa baru dengan kartu, kode, dan skor yang sama. Pertanyaan bawaan (contoh) ikut diterjemahkan; pertanyaan tulisanmu sendiri dipertahankan.
- **Cerita AI (aktif secara default)** - setiap ramalan dilengkapi bacaan terstruktur yang dirangkai AI dari kartu, posisi, dan pertanyaanmu: satu segmen kontekstual per kartu, benang merah, 2–3 langkah konkret, dan **headline** punchline yang tampil paling atas sekaligus menjadi judul kartu bagikan. Persona (Mistis, Santai, Bestie Nyelekit, Gen Z) mengubah gaya bahasa; isi Cerita AI mengikuti bahasa aktif (EN/ID), kecuali **Gen Z** yang selalu berbahasa Indonesia. Strukturnya sama dengan bacaan offline sehingga tampilan tidak berubah saat AI mati/gagal. Bisa dimatikan kapan saja lewat ikon roda gigi (Pengaturan) → sakelar **Cerita AI**; saat dimatikan, game 100% offline memakai mesin template. Detail di bagian *Cerita AI* di bawah.
- **Seret meja** di fase menu/pilih untuk mengintip meja dari sudut lain.
- **Riwayat** (ikon jam di kanan atas) menyimpan 12 ramalan terakhir di perangkat dan menampilkannya dalam bahasa aktif.
- **Kartu hari ini** / **Today's card** langsung memulai bacaan satu kartu.
- **Musik latar** yang nyaman: progresi pad hangat yang berganti pelan (Am(add9) – Fmaj7 – Dm9 – Em7) dengan melodi "kotak musik" yang jarang-jarang di tangga A minor dan ruang gema lembut. Semua suara (musik, denting kartu, desir kocokan, klik) disintesis dengan Web Audio API — tanpa berkas audio. Tombol suara menyalakan/mematikan semuanya.
- **Audio andal sejak awal**: `AudioContext` dibuat/di-resume pada gestur paling awal (`pointerdown`/`keydown`/`touchend`), bukan menunggu handler submit; penjadwal musik hanya menjadwalkan nada saat context benar-benar `running`, jadi musik langsung terdengar saat kocokan pertama tanpa perlu mematikan-menyalakan ikon suara.
- `prefers-reduced-motion` dihormati: kamera melompat tanpa animasi panjang, kocokan dan jeda dipersingkat, animasi UI dinonaktifkan.
- Tautan hasil ramalan berbentuk `#r=…` (base64url) dan menyimpan bahasa bacaan, sehingga orang yang membukanya melihat bacaan yang sama persis dalam bahasa yang sama.

## Yang ada di dalamnya

- **Meja 3D**: permukaan beludru indigo dengan tenun kawung prosedural, lingkaran astrolabe kuningan yang berputar, tiga lilin dengan nyala berkedip dan cahaya titik, kristal kecil, debu berkilau, kabut, bloom, vignette, dan grain.
- **78 kartu tarot** Rider–Waite–Smith (domain publik) dengan punggung kartu kawung–bulan sabit buatan sendiri dan bingkai emas + pelat nama sesuai bahasa di tiap wajah kartu. Wajah kartu dibuat sesuai kebutuhan (lazy) sebagai tekstur kanvas dan di-cache per bahasa.
- **Bacaan terstruktur**: segmen bernomor per posisi spread (judul diambil dari posisi: Masa lalu/Sekarang/Nanti atau Akar/…/Arah), masing-masing berisi kartu, arah, kata kunci, penjelasan kontekstual, dan arti dasar yang bisa dilipat; ditutup benang merah, langkah berikutnya, detail tambahan, dan glosarium istilah. Mode **Ringkas | Lengkap** menyembunyikan benang merah & glosarium saat ingin bacaan cepat.
- **Contoh pertanyaan acak per topik** (`src/data/game.ts`): 8 alternatif per topik per bahasa, dipilih acak saat topik diketuk atau lewat tombol dadu; contoh bawaan diterjemahkan dengan indeks yang sama saat ganti bahasa.
- **Dua bahasa penuh**:
  - `src/i18n/lang.ts`, `src/i18n/strings.ts` — kode bahasa & seluruh teks antarmuka.
  - `src/data/cardsEn.ts` + `src/data/cards.ts` — 78 kartu dengan nama, kata kunci, dan arti tegak/terbalik dalam Inggris dan Indonesia.
  - `src/data/game.ts` — spread, kategori, persona (4 gaya peramal + warna aksennya), dan warna hoki dalam dua bahasa.
  - `src/engine/copy.ts` — seluruh kalimat perakit narasi (pembuka, kata sambung, sintesis, veredict, saran, penutup) untuk kedua bahasa, termasuk gaya Gen Z.
- **Mesin ramalan offline** (`src/engine/reading.ts`): perakit `sections[]` terstruktur — satu segmen per posisi kartu, satu segmen benang merah, satu segmen langkah berikutnya — dengan nada bicara, skor energi, angka/warna hoki (nama warna mengikuti bahasa, warna hex tetap sama untuk seed yang sama), dan kartu dominan. Deterministik terhadap seed.
- **Kartu bagikan** (`src/engine/share.ts`, `src/ui/ShareDialog.tsx`): Canvas 2D, dua format — **Story 9:16** (1080×1920, konten di area aman UI Instagram) dan **Feed 4:5** (1080×1350). Hero-nya headline AI (fallback: inti ramalan offline) dengan garis gradien di baris terakhir; palet latar, bingkai, chip persona, dan aksen mengikuti persona (Gen Z mendapat "stabilo" gradien lime–pink di baris terakhir headline). Kartu ditata kipas dengan sudut membulat, label posisi/nama/orientasi, pil statistik (energi, angka & warna hoki), kawung, butiran film, dan busur lengkung di belakang hero. Dialog pratinjau menyediakan pilihan format, unduh PNG, bagikan file (Web Share API bila didukung), dan salin tautan; format terakhir diingat di perangkat.
- **Cerita AI / DeepSeek (opsional)** (`api/reading.ts`, `src/engine/ai*.ts`, `src/ui/SettingsDialog.tsx`): serverless function yang memanggil DeepSeek sekali per bacaan unik (hemat token + prompt statis yang ramah prompt-caching), mengalirkan jawaban bertahap lewat SSE, memvalidasi formatnya, dan menyimpan hasil ke cache localStorage. Kalau AI nonaktif/gagal/kena batas, bacaan template offline tetap tampil.
- **Musik & suara** (`src/audio/sound.ts`): mesin musik generatif Web Audio (pad 4 akor yang bersilangan dengan filter "bernapas", melodi kotak musik dengan jalan acak di tangga A minor, gema umpan-balik yang disaring, lapisan "udara malam" yang sangat pelan) ditambah isyarat permainan dan suara "meong" kedua kucing.
- **Dua kucing penjaga** (`src/three/Cats.tsx`): dibangun dari primitif Three.js (bulatan, kapsul, kerucut, pipa ekor) dengan material bulu lembut. Kopi si tuxedo: bulu hitam-indigo, dada/moncong/celana kaki putih, belang putih di dahi, ujung ekor putih, mata kuning keemasan. Susu si siamese: bulu krem, topeng & telinga & "sepatu" & ekor cokelat seal, mata biru es. Animasi idle: napas pelan, kedip mata berkala, kuping berkedut, ekor bergoyang, kepala menoleh pelan. Semua gerakan bereaksi terhadap hover & klik. Posisi & sudut pandang kucing menyesuaikan potret/lanskap, dan framing kamera (menu desktop memakai view offset area kanan; bacaan 3 kartu sedikit lebih lebar) diatur agar kedua kucing selalu masuk frame.
- **Tata letak responsif**: panel formulir di kiri untuk desktop; di ponsel dek tampil di bagian atas, kartu ditawarkan dalam dua baris, dan panel bacaan menjadi lembar bawah. Kamera menyesuaikan lebar spread, dan di desktop panel kanan dikompensasi memakai *view offset* agar kartu tetap tegak lurus.
- **Aksesibilitas**: dialog riwayat memakai `<dialog>` native (fokus terkurung, Esc menutup), fokus pindah ke judul panel bacaan, tombol punya label ARIA, `aria-pressed` untuk pilihan & pengalih bahasa, meter energi memakai `role="meter"`, dan tombol **Random/Acak** memungkinkan bermain tanpa mengetuk objek 3D.

## Struktur proyek

```
server/
  reading.ts             sumber serverless function: status AI (GET) & Cerita AI streaming (POST)
api/
  reading.js             hasil bundel otomatis (scripts/build-api.mjs) yang dipakai Vercel
public/
  cards/                 78 gambar kartu (Rider–Waite–Smith, 1909)
  favicon.svg
vercel.json              konfigurasi fungsi (maxDuration 30 dtk)
scripts/
  download-cards.mjs     mengunduh ulang gambar kartu dari Wikimedia Commons
  e2e.mjs                uji alur lengkap (desktop, mobile, lima kartu, share, riwayat, harian, bahasa)
  shot.mjs               tangkapan layar cepat
  build-api.mjs          membundel server/reading.ts → api/reading.js (esbuild) saat build
  smoke.mjs              uji asap untuk build produksi
  audio-check.mjs        memeriksa musik latar aktif dan levelnya aman
src/
  audio/sound.ts         mesin musik latar & efek suara Web Audio
  data/cards.ts          78 kartu (Indonesia + Inggris) + helper
  data/cardsEn.ts        teks kartu berbahasa Inggris
  data/game.ts           spread, kategori, nada, warna hoki (dua bahasa)
  engine/rng.ts          mulberry32, shuffle, sample
  engine/copy.ts         kalimat narasi Inggris & Indonesia
  engine/reading.ts      perakit bacaan & narasi
  engine/link.ts         enkode/dekode tautan ramalan (termasuk bahasa)
  engine/share.ts        gambar bagikan & tautan
  engine/ai.ts           kontrak Cerita AI: tipe, parser penanda, validasi, kunci cache
  engine/aiPrompt.ts     prompt sistem (server) & payload ringkas kartu terpilih
  engine/aiClient.ts     klien browser: cache localStorage, status server, pembaca SSE
  i18n/lang.ts           tipe bahasa, default, label
  i18n/strings.ts        kamus teks antarmuka
  i18n/useT.ts           hook teks untuk komponen
  store/game.ts          state machine permainan (Zustand), termasuk ganti bahasa
  three/
    layout.ts            posisi dek, kipas, slot spread, pose kartu
    textures.ts          tekstur prosedural (punggung kartu, meja, wajah kartu per bahasa)
    Card.tsx             satu kartu 3D
    Deck.tsx             78 kartu + lapisan cahaya/sorotan
    Cats.tsx             Kopi & Susu: model, animasi idle, reaksi klik, gelembung kata
    Table.tsx            meja, astrolabe, lilin, kristal, debu, lampu
    CameraRig.tsx        koreografi kamera per fase
    Scene.tsx            kanvas R3F, drag meja, post-processing
  ui/                    Landing, TopBar, LangToggle, StageHud, ReadingPanel, ShareDialog, HistoryDialog, SettingsDialog, dll.
  styles/                token & komponen CSS
```

## Cerita AI (opsional) — environment & cara kerja

Aktif secara default. Bisa dimatikan/dinyalakan lewat ikon roda gigi → sakelar **Cerita AI**; pilihan disimpan di `localStorage` (`meja-ramal:ai` = `off`/`on`).

**Environment variable (server saja, jangan pakai awalan `VITE_`):**

| Variabel | Default | Keterangan |
|---|---|---|
| `DEEPSEEK_API_KEY` | — | Wajib untuk AI. Tanpa ini, sakelar AI nonaktif dengan pesan "belum dikonfigurasi". |
| `DEEPSEEK_MODEL` | `deepseek-chat` | Model non-thinking di api.deepseek.com. |
| `DEEPSEEK_BASE_URL` | `https://api.deepseek.com` | Bisa diarahkan ke endpoint OpenAI-compatible lain. |
| `AI_DAILY_LIMIT` | `30` | Batas cerita AI per IP per hari (UTC), hanya untuk cache miss. |
| `AI_MOCK` | — | `1` = mode uji tanpa memanggil DeepSeek (mengalirkan cerita template berlabel mock). |

Untuk lokal, taruh di `.env.local` (sudah di-gitignore); `vite dev`/`vite preview` memuatnya otomatis dan melayani `/api/reading` lewat middleware di `vite.config.ts`. Di Vercel, tambahkan variabel yang sama di Project Settings → Environment Variables (production). `npm run build` membundel `server/reading.ts` + semua impor `src/` menjadi satu berkas `api/reading.js` (esbuild) supaya fungsi Vercel mandiri, tanpa impor lintas folder saat runtime.

**Cara kerja hemat token:**

- Satu panggilan DeepSeek per bacaan unik. Payload hanya berisi pertanyaan (≤140 karakter), metadata, `cardCount`, dan 1–5 kartu terpilih (posisi, nama, arah, 3 kata kunci, 1 kalimat inti) — bukan seluruh dek. Prompt sistem statis di depan (ramah prompt caching) memuat keempat persona sekaligus; persona dipilih lewat `tone` di payload. Perkiraan pemakaian: ±2.200–2.700 token input (mayoritas kena cache prefix) + ±400–600 token output per bacaan; `max_tokens` 1100, `temperature` 0,85, tanpa mode reasoning.
- Format keluaran memakai penanda `[[VERDICT]]`, `[[POSITION n]]`, `[[THREAD]]`, `[[ACTION]]`, `[[HEADLINE]]` (prompt versi `v4`) sehingga bisa dialirkan bertahap (SSE) per segmen dan divalidasi (`finalizeAiReading`) sebelum disimpan. Headline ditulis paling akhir (punchline dari seluruh bacaan) lalu tampil paling atas di panel & kartu bagikan. Bahasa isi bacaan mengikuti `payload.lang` (ID → Bahasa Indonesia, EN → English) untuk semua persona, **kecuali Gen Z yang selalu dikunci ke Bahasa Indonesia** meski antarmuka English (hanya isi pembacaan tarotnya, bukan UI). Gaya tiap persona: **Mistis** (klasik, puitis, "kamu/you"), **Santai** (teman curhat, "aku–kamu / I–you"), **Bestie Nyelekit** (sarkas sayang, "gue–lo / you"), **Gen Z / Anak Jaksel** (istilah internet secukupnya, "gue–lo", selalu Bahasa Indonesia). Aturan keamanan (tanpa ramalan kematian/penyakit/tanggal pasti, tanpa saran medis/legal/finansial, lepas persona saat sinyal krisis) berlaku untuk semua persona.
- **Cache localStorage** (`meja-ramal:ai-cache`, 24 entri terakhir) → membuka ulang riwayat atau me-refresh halaman dengan tautan `#r=…` = 0 token. Ganti bahasa = entri cache terpisah per bahasa untuk Mistis/Santai/Bestie (mereka menulis ulang dalam bahasa baru). **Khusus Gen Z**, `buildAiPayload` selalu memakai versi Indonesia bacaan dan `aiCacheKey` dinormalisasi ke `id` + pertanyaan versi Indonesia, jadi mengganti bahasa antarmuka (ID ↔ EN) tidak memicu panggilan AI baru — bacaan Indonesia yang sama langsung dipakai ulang dari cache.
- Cache memori singkat di instance server (bonus untuk instance yang masih hangat). Batas 30/hari per IP dihitung di memori instance — cukup untuk pemakaian pribadi; untuk batas global yang ketat, sambungkan ke Vercel KV/Upstash.
- **Fallback**: AI mati/gagal/kena batas/waktu habis → panel menampilkan bacaan template offline + catatan kecil (dan tombol "Coba AI lagi" bila bukan batas harian). Kartu bagikan memakai headline + inti ramalan AI bila Cerita AI sudah selesai; bila tidak, hero-nya memakai inti ramalan offline. Tautan `#r=…` tidak membawa teks AI — orang yang membukanya menganalisis ulang (dari cache atau AI).
- **Privasi**: pertanyaan hanya dikirim ke DeepSeek saat sakelar AI aktif.

## Menguji

Dengan server pengembangan berjalan di `http://localhost:5173`:

```bash
node scripts/e2e.mjs desktop      # alur 3 kartu lengkap (English) + hover + sorot kartu
node scripts/e2e.mjs five         # spread 5 kartu (Mystic, Love)
node scripts/e2e.mjs mobile       # alur di viewport 390×844
node scripts/e2e.mjs mobile-five  # 5 kartu di ponsel
node scripts/e2e.mjs daily        # kartu hari ini
node scripts/e2e.mjs history      # riwayat kosong, isi, buka ulang
node scripts/e2e.mjs share        # dialog kartu bagikan: PNG Story + Feed, salin tautan, buka di halaman baru
node scripts/e2e.mjs five-share   # gambar bagikan untuk 5 kartu
node scripts/e2e.mjs lang         # EN → ID → baca → ganti bahasa di panel → PNG kedua bahasa → persistensi
node scripts/e2e.mjs cats         # hover & klik Kopi/Susu (gelembung, meong), klik kucing saat fase pick tidak memilih kartu, klik saat panel bacaan terbuka
node scripts/e2e.mjs ai           # butuh DEEPSEEK_API_KEY di .env.local: Pengaturan → toggle AI → Cerita AI (EN) → reload dari cache → ganti bahasa (ID) → matikan AI (template)
# Uji batas harian + fallback tanpa memanggil DeepSeek (terminal terpisah):
#   $env:AI_MOCK='1'; $env:AI_DAILY_LIMIT='1'; npx vite --port 5174 --strictPort --bypass-lock
#   $env:URL='http://localhost:5174/'; node scripts/e2e.mjs ai-limit
RANDOM_PICK=1 node scripts/e2e.mjs desktop   # memakai tombol "Random"
REDUCED=1 node scripts/e2e.mjs daily         # prefers-reduced-motion
node scripts/audio-check.mjs      # musik latar berjalan, puncak & RMS sinyal aman
npm run build && npm run preview && node scripts/smoke.mjs
```

Skrip memakai `playwright-core` dengan Chrome/Edge yang terpasang di sistem (tanpa mengunduh peramban). Tangkapan layar ditulis ke `.shots/`.

## Kredit & lisensi

- **Kartu**: *Rider–Waite–Smith Tarot Deck* (1909), ilustrasi Pamela Colman Smith, domain publik. Berkas diambil dari Wikimedia Commons (versi 500px) melalui `scripts/download-cards.mjs`.
- **Font**: Fraunces dan Plus Jakarta Sans melalui `@fontsource-variable` (SIL Open Font License 1.1).
- **Pustaka**: React, Three.js, React Three Fiber, drei, postprocessing, Zustand, Vite.
- Semua teks (Inggris & Indonesia), desain kartu, mesin narasi, musik, dan efek suara dibuat untuk proyek ini.

> Meja Ramal dibuat untuk hiburan dan renungan ringan — bukan pengganti keputusan penting atau nasihat profesional.
