import type { Lang } from '../i18n/lang'

export type SpreadId = 'satu' | 'tiga' | 'lima'
export type ToneId = 'mistis' | 'santai' | 'roasting' | 'genz'
export type CategoryId = 'cinta' | 'karier' | 'uang' | 'teman' | 'hari' | 'umum'

/* ------------------------------------------------------------------ */
/* Spread                                                              */
/* ------------------------------------------------------------------ */

export interface Spread {
  id: SpreadId
  name: string
  kicker: string
  tagline: string
  positions: string[]
  pickCount: number
  title: string
}

export const SPREAD_IDS: SpreadId[] = ['satu', 'tiga', 'lima']

const SPREAD_PICK_COUNT: Record<SpreadId, number> = { satu: 1, tiga: 3, lima: 5 }

type SpreadCopy = Omit<Spread, 'id' | 'pickCount'>

const SPREAD_COPY: Record<Lang, Record<SpreadId, SpreadCopy>> = {
  en: {
    satu: {
      name: 'One Card',
      kicker: 'Quick look',
      tagline: 'One thing you need to know today.',
      positions: ['Heart of today'],
      title: "Today's Card",
    },
    tiga: {
      name: 'Three Cards',
      kicker: 'Timeline',
      tagline: 'Past, present, and what is coming next.',
      positions: ['Past', 'Present', 'What’s next'],
      title: 'Three-Card Reading',
    },
    lima: {
      name: 'Five Cards',
      kicker: 'Five layers',
      tagline: 'Root, surface, what is hidden, advice, and direction.',
      positions: ['Root', 'Surface', 'Hidden', 'Advice', 'Direction'],
      title: 'Five-Card Reading',
    },
  },
  id: {
    satu: {
      name: 'Satu Kartu',
      kicker: 'Kilas',
      tagline: 'Satu hal yang perlu kamu tahu hari ini.',
      positions: ['Inti hari ini'],
      title: 'Kartu Hari Ini',
    },
    tiga: {
      name: 'Tiga Kartu',
      kicker: 'Arus waktu',
      tagline: 'Masa lalu, sekarang, dan yang akan datang.',
      positions: ['Masa lalu', 'Sekarang', 'Nanti'],
      title: 'Ramalan Tiga Kartu',
    },
    lima: {
      name: 'Lima Kartu',
      kicker: 'Lima lapis',
      tagline: 'Akar, permukaan, yang tersembunyi, saran, dan arah.',
      positions: ['Akar', 'Permukaan', 'Yang tersembunyi', 'Saran', 'Arah'],
      title: 'Ramalan Lima Kartu',
    },
  },
}

export const spread = (id: SpreadId, lang: Lang): Spread => ({
  id,
  pickCount: SPREAD_PICK_COUNT[id],
  ...SPREAD_COPY[lang][id],
})

export const spreadList = (lang: Lang): Spread[] => SPREAD_IDS.map((id) => spread(id, lang))

export const pickCountOf = (id: SpreadId): number => SPREAD_PICK_COUNT[id]

/* ------------------------------------------------------------------ */
/* Kategori pertanyaan                                                 */
/* ------------------------------------------------------------------ */

export interface Category {
  id: CategoryId
  label: string
  /** Contoh pertanyaan pertama (kompatibilitas). */
  sample: string
  /** Semua alternatif contoh pertanyaan untuk topik ini. */
  samples: string[]
}

/** Topik yang tampil sebagai chip di halaman depan (tanpa "umum"). */
export const CATEGORY_IDS: CategoryId[] = ['cinta', 'karier', 'uang', 'teman', 'hari']
const ALL_CATEGORY_IDS: CategoryId[] = [...CATEGORY_IDS, 'umum']

/**
 * Contoh pertanyaan bawaan. Urutan array EN dan ID wajib sama agar pertanyaan
 * contoh yang sama bisa diterjemahkan dengan mempertahankan indeksnya.
 */
const CATEGORY_COPY: Record<Lang, Record<CategoryId, { label: string; samples: string[] }>> = {
  en: {
    cinta: {
      label: 'Love',
      samples: [
        'Do they feel the same way I do?',
        'What is this person really feeling about me?',
        'Should I tell them how I feel?',
        'Why do we keep arguing over the same thing?',
        'Is this relationship good for me?',
        'How do I move on from my ex?',
        'Where can I meet someone new?',
        'What does my heart need right now?',
      ],
    },
    karier: {
      label: 'Career',
      samples: [
        'Should I change jobs this year?',
        'What is holding my career back?',
        'Is this promotion worth going after?',
        'How do I deal with my boss?',
        'Should I start my own business?',
        'What skill should I focus on next?',
        'I feel burned out at work — what should I do?',
        'What does my next career step look like?',
      ],
    },
    uang: {
      label: 'Money',
      samples: [
        'Where is my next piece of luck coming from?',
        'Why does my money keep running out?',
        'Should I take this financial risk?',
        'How can I start building savings?',
        'Is this purchase a good idea?',
        'What is blocking my financial growth?',
        'How do I stop worrying about money?',
        'What could bring extra income this month?',
      ],
    },
    teman: {
      label: 'Friends',
      samples: [
        'Is my new friend genuine?',
        'Why do I feel drained after hanging out with them?',
        'Should I reach out to an old friend?',
        'How do I set boundaries with a friend?',
        'Do they actually care about me?',
        'Is it time to let go of this friendship?',
        'How can I make new friends?',
        'What do my friends need from me right now?',
      ],
    },
    hari: {
      label: 'Today',
      samples: [
        'What do I need to know today?',
        'What energy should I bring into today?',
        'What should I focus on first?',
        'What is today asking me to let go of?',
        'Where will today’s small luck come from?',
        'What should I avoid today?',
        'What is today’s best opportunity?',
        'What will help me feel calm today?',
      ],
    },
    umum: {
      label: 'General',
      samples: [
        'What do I need to know right now?',
        'What am I not seeing clearly?',
        'What is the next lesson I need to learn?',
        'What should I let go of?',
        'What is standing in my way?',
        'What is working in my favour?',
        'What does my gut want me to know?',
        'What is my next step?',
      ],
    },
  },
  id: {
    cinta: {
      label: 'Cinta',
      samples: [
        'Apakah dia juga merasa hal yang sama?',
        'Sebenarnya apa yang dia rasakan tentang aku?',
        'Apakah aku sebaiknya mengungkapkan perasaanku?',
        'Kenapa kami terus bertengkar soal hal yang sama?',
        'Apakah hubungan ini sehat untukku?',
        'Bagaimana cara melupakan mantan dan melanjutkan hidup?',
        'Di mana aku bisa bertemu seseorang yang baru?',
        'Apa yang dibutuhkan hatiku saat ini?',
      ],
    },
    karier: {
      label: 'Karier',
      samples: [
        'Apakah aku sebaiknya pindah kerja tahun ini?',
        'Apa yang menghambat karierku?',
        'Apakah promosi ini layak dikejar?',
        'Bagaimana cara menghadapi atasan yang sulit?',
        'Apakah aku siap membuka usaha sendiri?',
        'Keterampilan apa yang perlu aku asah berikutnya?',
        'Aku merasa jenuh di kerjaan, apa yang harus dilakukan?',
        'Seperti apa langkah karier baiknya?',
      ],
    },
    uang: {
      label: 'Uang',
      samples: [
        'Dari mana rezeki berikutnya datang?',
        'Kenapa uangku selalu habis?',
        'Apakah keputusan finansial ini aman diambil?',
        'Bagaimana cara mulai menabung dengan konsisten?',
        'Apakah pembelian ini tepat?',
        'Apa yang menghambat pertumbuhan keuanganku?',
        'Bagaimana cara berhenti cemas soal uang?',
        'Apa yang bisa menambah penghasilan bulan ini?',
      ],
    },
    teman: {
      label: 'Teman',
      samples: [
        'Apakah teman baruku ini tulus?',
        'Kenapa aku merasa lelah setelah bergaul dengannya?',
        'Apakah aku sebaiknya menghubungi teman lama?',
        'Bagaimana cara menjaga batas dengan teman?',
        'Apakah dia benar-benar peduli padaku?',
        'Apakah sudah waktunya melepas pertemanan ini?',
        'Bagaimana cara mencari teman baru?',
        'Apa yang teman-temanku butuhkan dariku saat ini?',
      ],
    },
    hari: {
      label: 'Hari ini',
      samples: [
        'Apa yang perlu aku tahu hari ini?',
        'Energi apa yang sebaiknya aku bawa hari ini?',
        'Apa yang harus aku fokuskan lebih dulu?',
        'Apa yang ingin hari ini aku lepaskan?',
        'Dari mana keberuntungan kecil hari ini datang?',
        'Apa yang sebaiknya aku hindari hari ini?',
        'Apa peluang terbaik hari ini?',
        'Apa yang bisa membuatku lebih tenang hari ini?',
      ],
    },
    umum: {
      label: 'Umum',
      samples: [
        'Apa yang perlu aku ketahui sekarang?',
        'Apa yang belum aku lihat dengan jelas?',
        'Pelajaran apa yang berikutnya perlu aku pelajari?',
        'Apa yang sebaiknya aku lepaskan?',
        'Apa yang menghalangi jalanku?',
        'Apa yang sedang memihak padaku?',
        'Apa yang ingin disampaikan firasatku?',
        'Apa langkahku berikutnya?',
      ],
    },
  },
}

const toCategory = (id: CategoryId, lang: Lang): Category => {
  const copy = CATEGORY_COPY[lang][id]
  return { id, label: copy.label, sample: copy.samples[0], samples: copy.samples }
}

export const categories = (lang: Lang): Category[] => CATEGORY_IDS.map((id) => toCategory(id, lang))

export const categoryById = (id: CategoryId, lang: Lang): Category => toCategory(id, lang)

/** Contoh pertanyaan untuk sebuah topik; `index` memilih alternatif (default: yang pertama). */
export const categorySample = (id: CategoryId, lang: Lang, index = 0): string => {
  const list = CATEGORY_COPY[lang][id].samples
  return list[((index % list.length) + list.length) % list.length]
}

/** Contoh pertanyaan acak untuk sebuah topik; bisa menghindari teks tertentu agar tidak berulang. */
export function randomCategorySample(
  id: CategoryId,
  lang: Lang,
  avoid?: string,
  rand: () => number = Math.random,
): string {
  const all = CATEGORY_COPY[lang][id].samples
  const pool = avoid ? all.filter((q) => q !== avoid) : all
  const list = pool.length > 0 ? pool : all
  return list[Math.min(list.length - 1, Math.floor(rand() * list.length))]
}

/** Indeks contoh pertanyaan bawaan (dalam bahasa apa pun), atau null bila pertanyaan tulisan pengguna. */
export function sampleIndexOf(question: string): { category: CategoryId; index: number } | null {
  const flat = question.replace(/\s+/g, ' ').trim()
  if (!flat) return null
  for (const id of ALL_CATEGORY_IDS) {
    for (const lang of ['en', 'id'] as Lang[]) {
      const idx = CATEGORY_COPY[lang][id].samples.indexOf(flat)
      if (idx !== -1) return { category: id, index: idx }
    }
  }
  return null
}

/** Apakah teks ini salah satu contoh pertanyaan bawaan (dalam bahasa apa pun)? */
export function isSampleQuestion(question: string): boolean {
  const flat = question.replace(/\s+/g, ' ').trim()
  if (!flat) return true
  return sampleIndexOf(flat) !== null
}

/** Pertanyaan yang ditampilkan: pertanyaan tulisan pengguna dipertahankan, contoh bawaan diterjemahkan. */
export function localizedQuestion(question: string, category: CategoryId, lang: Lang): string {
  const flat = question.replace(/\s+/g, ' ').trim()
  if (!flat) return categorySample(category, lang)
  const hit = sampleIndexOf(flat)
  if (hit) return categorySample(hit.category, lang, hit.index)
  return flat
}

/* ------------------------------------------------------------------ */
/* Nada bicara                                                         */
/* ------------------------------------------------------------------ */

export interface Tone {
  id: ToneId
  label: string
  desc: string
  /** Satu kalimat contoh khas persona dalam bahasa aktif (Gen Z selalu Bahasa Indonesia). */
  sample: string
  /** Menu spesial (Gen Z): ditampilkan terpisah & lebih mencolok di halaman depan. */
  special?: boolean
  /** Warna aksen persona: tombol menu & kartu share. */
  accent: { a: string; b: string }
}

export const TONE_IDS: ToneId[] = ['mistis', 'santai', 'roasting', 'genz']

/** Warna aksen per persona — dipakai di UI dan di kanvas gambar bagikan. */
export const TONE_ACCENT: Record<ToneId, { a: string; b: string }> = {
  mistis: { a: '#c3b0f7', b: '#e7b75f' },
  santai: { a: '#8fd6b8', b: '#f1cd8b' },
  roasting: { a: '#f08b6d', b: '#e88fb0' },
  genz: { a: '#c9f24d', b: '#ff5fa2' },
}

type ToneCopyEntry = { label: string; desc: string; sample: string; special?: boolean }

const TONE_COPY: Record<Lang, Record<ToneId, ToneCopyEntry>> = {
  en: {
    mistis: {
      label: 'Mystic',
      desc: 'Classic and poetic. Calm, symbolic, with a little shiver.',
      sample: 'What left was never yours to lose; it only made room for what will stay.',
    },
    santai: {
      label: 'Casual',
      desc: 'Like a close friend who tells the truth without hurting you.',
      sample: 'They might be busy — but busy from someone who makes you feel calm feels different.',
    },
    roasting: {
      label: 'Bestie',
      desc: 'Savage bestie: brutally honest, a little mean, secretly cares.',
      sample: 'Close the book, beb. They are not busy, they just stopped trying.',
    },
    genz: {
      label: 'Gen Z',
      desc: 'Special fun menu (always in Indonesian): Jaksel mode, chaos, plot twists and canon events.',
      sample: 'Plot twist-nya bukan dia balik, tapi kamu yang akhirnya sadar ini canon event.',
      special: true,
    },
  },
  id: {
    mistis: {
      label: 'Mistis',
      desc: 'Klasik & puitis. Tenang, penuh simbol, bikin merinding.',
      sample: 'Yang pergi bukan kehilanganmu; ia hanya memberi ruang bagi yang akan tinggal.',
    },
    santai: {
      label: 'Santai',
      desc: 'Kayak temen curhat: jujur, hangat, nggak nyakitin.',
      sample: 'Dia mungkin sibuk, tapi sibuk yang bikin kamu tenang itu rasanya beda.',
    },
    roasting: {
      label: 'Bestie',
      desc: 'Bestie nyelekit: jujur, sarkas, tapi sebenarnya peduli.',
      sample: 'Tutup buku aja, beb. Dia bukan sibuk, dia udah nggak niat.',
    },
    genz: {
      label: 'Gen Z',
      desc: 'Menu spesial buat seru-seruan: Anak Jaksel, receh, plot twist kayak drama kehidupan.',
      sample: 'Plot twist-nya bukan dia balik, tapi kamu yang akhirnya sadar ini canon event.',
      special: true,
    },
  },
}

const toTone = (id: ToneId, lang: Lang): Tone => ({ id, accent: TONE_ACCENT[id], ...TONE_COPY[lang][id] })

export const tones = (lang: Lang): Tone[] => TONE_IDS.map((id) => toTone(id, lang))

export const toneById = (id: ToneId, lang: Lang): Tone => toTone(id, lang)

/* ------------------------------------------------------------------ */
/* Warna keberuntungan                                                 */
/* ------------------------------------------------------------------ */

export interface LuckyColor {
  id: string
  hex: string
  name: Record<Lang, string>
}

/** Urutan array wajib sama untuk semua bahasa agar hasil seed selalu menunjuk warna yang sama. */
export const LUCKY_COLORS: LuckyColor[] = [
  { id: 'turmeric', hex: '#E7B75F', name: { en: 'Turmeric', id: 'Kunyit' } },
  { id: 'pandan', hex: '#63BFA0', name: { en: 'Pandan', id: 'Pandan' } },
  { id: 'indigo', hex: '#5C7BE8', name: { en: 'Indigo', id: 'Nila' } },
  { id: 'lilac', hex: '#9A82F0', name: { en: 'Lilac', id: 'Lila' } },
  { id: 'chili', hex: '#E8684A', name: { en: 'Chili Red', id: 'Cabe Merah' } },
  { id: 'cinnamon', hex: '#B57A4A', name: { en: 'Cinnamon', id: 'Kayu Manis' } },
  { id: 'bone', hex: '#EDE3CC', name: { en: 'Bone', id: 'Tulang' } },
  { id: 'dusk', hex: '#E88FB0', name: { en: 'Dusk', id: 'Senja' } },
]
