import type { Suit } from '../data/cards'
import type { CategoryId, ToneId } from '../data/game'
import type { Lang } from '../i18n/lang'

export type Band = 'cerah' | 'hangat' | 'dinamis' | 'waspada' | 'badai'
export type Relation = 'berat' | 'lega' | 'awas' | 'dukung' | 'lapis'

/**
 * Seluruh kalimat perakit narasi untuk satu bahasa.
 * Placeholder: {name}, {rev}, {position}, {connector}, {k0}, {k1}.
 */
export interface NarrativeCopy {
  catBlurb: Record<CategoryId, string>
  openers: Record<ToneId, (q: string, cat: CategoryId) => string>
  firstCardLine: Record<ToneId, string[]>
  firstPositionLine: Record<ToneId, string[]>
  revLabelSingle: string
  revLabel: string
  revLabelLong: string
  connectors: Record<Relation, Record<ToneId, string>>
  connectorsAlt: Record<Relation, Record<ToneId, string>>
  nextCard: string
  threadFirst: string
  threadNext: string
  sectionThread: string
  sectionAction: string
  dominant: Record<Suit | 'campuran', string>
  toneLead: Record<ToneId, string>
  bandCopy: Record<Band, string>
  revNone: (count: number) => string
  revAll: (count: number) => string
  revMixed: (upright: number, reversed: number) => string
  vibe: Record<Band, { label: string; note: string }>
  verdicts: Record<Band, Record<ToneId, string>>
  advice: Record<CategoryId, string>
  closers: Record<ToneId, (advice: string) => string>
}

const EN: NarrativeCopy = {
  catBlurb: {
    cinta:
      'Matters of the heart always have layers you cannot see from the outside, and these cards happen to enjoy digging into them.',
    karier: 'When it comes to work, cards tend to talk about direction and self-respect, not just job titles.',
    uang: 'Fortune has many doors, and the cards on this table point to the one that is currently open.',
    teman: 'Friendships are tested not by distance, but by the small things nobody talks about.',
    hari: 'For a day that is not finished yet, this card offers one thing worth paying attention to.',
    umum: 'Cards do not always give orders; sometimes they simply show a pattern you had not noticed yet.',
  },
  openers: {
    mistis: (q, cat) =>
      `Your question, “${q}”, has been laid on the table. ${EN.catBlurb[cat]} Tonight’s cards do not answer with a plain “yes” or “no”; they sketch the currents moving underneath.`,
    santai: (q, cat) => `Right, let’s take “${q}” one step at a time. ${EN.catBlurb[cat]}`,
    roasting: (q, cat) =>
      `“${q}” — the kind of question that clearly keeps you up at night. ${EN.catBlurb[cat]}`,
    genz: (q, cat) => `Right, let’s take “${q}” one step at a time. ${EN.catBlurb[cat]}`,
  },
  firstCardLine: {
    mistis: ['The first card to open is {name}{rev}.', 'The first to greet this table is {name}{rev}.'],
    santai: ['First card: {name}{rev}.', 'Up first: {name}{rev}.'],
    roasting: ['Card number one, {name}{rev}, has something to say.', 'Alright, {name}{rev} steps up first.'],
    genz: ['First card: {name}{rev}.', 'Up first: {name}{rev}.'],
  },
  firstPositionLine: {
    mistis: [
      'In the {position} position, {name}{rev} brings its first surprise.',
      'First to take its place in the {position} position: {name}{rev}.',
    ],
    santai: ['In the {position} position we have {name}{rev}.', 'First up, {name}{rev} in the {position} position.'],
    roasting: [
      'In the {position} position, {name}{rev} is already staring you down.',
      'First, {name}{rev} takes the {position} spot and steals the scene.',
    ],
    genz: ['In the {position} position we have {name}{rev}.', 'First up, {name}{rev} in the {position} position.'],
  },
  revLabelSingle: ' reversed',
  revLabel: ' reversed',
  revLabelLong: ' reversed',
  connectors: {
    berat: {
      mistis: 'The weight has not lifted yet:',
      santai: 'And the problem does not stop there:',
      roasting: 'And, naturally, it piles on:',
      genz: 'And the problem does not stop there:',
    },
    lega: {
      mistis: 'Yet a breath of relief is allowed:',
      santai: 'The good news is, here is some fresh air:',
      roasting: 'Luckily, a rescuer shows up:',
      genz: 'The good news is, here is some fresh air:',
    },
    awas: {
      mistis: 'But tread carefully, there is a bend ahead:',
      santai: 'Still, one thing needs your attention:',
      roasting: 'But hold your celebration:',
      genz: 'Still, one thing needs your attention:',
    },
    dukung: {
      mistis: 'The same energy lends its strength:',
      santai: 'And here is the part that lines up nicely:',
      roasting: 'Meet your fellow fighter:',
      genz: 'And here is the part that lines up nicely:',
    },
    lapis: {
      mistis: 'The next layer reveals something else:',
      santai: 'Then there is this as well:',
      roasting: 'Wait, there is more:',
      genz: 'Then there is this as well:',
    },
  },
  connectorsAlt: {
    berat: {
      mistis: 'And the weight keeps pressing:',
      santai: 'Then there is another thing:',
      roasting: 'And the trouble sticks around:',
      genz: 'Then there is another thing:',
    },
    lega: {
      mistis: 'Then the wind turns kinder:',
      santai: 'Then another breath of fresh air:',
      roasting: 'Then another rescuer arrives:',
      genz: 'Then another breath of fresh air:',
    },
    awas: {
      mistis: 'Then a gentle warning:',
      santai: 'Also, one more thing to watch out for:',
      roasting: 'Stay sharp, there is another trap:',
      genz: 'Also, one more thing to watch out for:',
    },
    dukung: {
      mistis: 'The same strength carries on:',
      santai: 'And one more that agrees:',
      roasting: 'There is another ally too:',
      genz: 'And one more that agrees:',
    },
    lapis: {
      mistis: 'On the other hand, another layer:',
      santai: 'Oh, and this one too:',
      roasting: 'And finally, the bonus round:',
      genz: 'Oh, and this one too:',
    },
  },
  nextCard: '{connector} {name}{rev} takes the {position} position.',
  threadFirst: 'This card carries “{k0}” and “{k1}”.',
  threadNext: 'It adds “{k0}” and “{k1}” to the mix.',
  sectionThread: 'The thread',
  sectionAction: 'Next step',
  dominant: {
    cups: 'Feelings play a major role here: what really decides things is not the facts on the surface, but what you and the others involved feel.',
    swords:
      'Thoughts and conversations are the main battlefield: how you understand and talk about the problem will change a great deal.',
    wands: 'Energy and action are what is needed most: stop weighing every option and start moving.',
    pentacles:
      'Practical matters are the deciding factor: a small, real step is worth more than a grand plan still floating in the air.',
    major: 'A larger force is at work here; this is not merely technical, it is about the wider direction of your life.',
    campuran: 'No single theme dominates; feelings, thoughts, and actions are all tangled together.',
  },
  toneLead: {
    mistis: 'Pulling the threads together from all the cards,',
    santai: 'Put simply, with no sugar-coating,',
    roasting: 'The provisional verdict, served without pretty wrapping:',
    genz: 'Put simply, with no sugar-coating,',
  },
  bandCopy: {
    cerah: 'Overall, the energy on this table is bright and supportive. The opportunities arriving outweigh the risks.',
    hangat: 'Overall, the direction is positive. A few things need tidying up, but nothing is really standing in the way.',
    dinamis: 'Overall, the energy is mixed. Some of it supports you, some holds you back, so your own decision sets the direction.',
    waspada: 'Overall, these cards are asking for caution. Take another look at the details you usually skip.',
    badai: 'Overall, the energy is heavy. Not impossible, only that you will need more strength and time.',
  },
  revNone: (count) =>
    count === 1
      ? 'The card came up upright, so its energy flows fairly straight without much real resistance.'
      : 'Every card came up upright, so the energy flows fairly straight without much real resistance.',
  revAll: (count) =>
    count === 1
      ? 'This card came up reversed, so its energy is dammed up or turned inward, and it takes extra honesty to admit it.'
      : 'Every card came up reversed: the energy is dammed up or turned inward, and it takes extra honesty to admit it.',
  revMixed: (upright, reversed) =>
    `${upright} ${upright === 1 ? 'card' : 'cards'} upright and ${reversed} reversed. That means the road is not exactly smooth, but it is not blocked either.`,
  vibe: {
    cerah: { label: 'Bright', note: 'The energy on this table is bright. The universe feels like it is nudging you forward.' },
    hangat: { label: 'Warm', note: 'Mostly good, with one or two small things that could use tidying.' },
    dinamis: { label: 'Mixed', note: 'A blend. There is a fair wind and a little pushback. You are the one holding the wheel.' },
    waspada: { label: 'Careful', note: 'Extra caution is needed. Do not rush, and do not ignore your gut.' },
    badai: { label: 'Heavy', note: 'The energy is heavy. Go gently; even storms have an end.' },
  },
  verdicts: {
    cerah: {
      mistis: 'The sky is on your side. Step forward with confidence.',
      santai: 'You are good, honestly. This energy is right for making a move.',
      roasting: 'Pretty bright. Just do not ruin it yourself by overthinking.',
      genz: 'You are good, honestly. This energy is right for making a move.',
    },
    hangat: {
      mistis: 'The light is warm, though one or two knots remain untied.',
      santai: 'There is more good news here than things to worry about.',
      roasting: 'You are fine, as long as you stop hunting for problems that do not exist yet.',
      genz: 'There is more good news here than things to worry about.',
    },
    dinamis: {
      mistis: 'Two currents meet on this table; where it goes depends on your next step.',
      santai: 'A bit of everything, but still manageable. Take a breath, do not panic.',
      roasting: 'Half good, half food for thought. That is life, really.',
      genz: 'A bit of everything, but still manageable. Take a breath, do not panic.',
    },
    waspada: {
      mistis: 'There is fog ahead; slow your pace and sharpen your instincts.',
      santai: 'Easy does it. Do not rush into a big decision.',
      roasting: 'The yellow light is on. Slow down before you crash into something.',
      genz: 'Easy does it. Do not rush into a big decision.',
    },
    badai: {
      mistis: 'The night is dark, but these cards are asking you to hold on.',
      santai: 'It is heavy right now, and that is okay. We try again tomorrow, slowly.',
      roasting: 'The energy is heavy. Rest up, no need to play the hero.',
      genz: 'It is heavy right now, and that is okay. We try again tomorrow, slowly.',
    },
  },
  advice: {
    cinta: 'For matters of the heart: say the one thing you have been holding back, then give the answer room to arrive.',
    karier: 'For your career: write down one small step you can take this week, and do it before you reconsider.',
    uang: 'For your money: tidy up the single biggest leak first, because fortune flows more easily into pockets without holes.',
    teman: 'For friendship: stop guessing. Ask directly, keep it light, and actually listen to the answer.',
    hari: 'For today: pick the one thing that feels most true, do it calmly, and let the rest flow.',
    umum: 'For your next step: one small, honest action is worth more than ten plans that are still unsure.',
  },
  closers: {
    mistis: (advice) =>
      `The cards have spoken; what remains is yours. ${advice} Tonight, trust the calmest step in your heart.`,
    santai: (advice) => `Bottom line, do not let it stress you out. ${advice} Hope that helps!`,
    roasting: (advice) =>
      `Now it is up to you whether you listen or not. ${advice} And do not just read it and post it to your story, okay.`,
    genz: (advice) => `Bottom line, do not let it stress you out. ${advice} Hope that helps!`,
  },
}

const ID: NarrativeCopy = {
  catBlurb: {
    cinta:
      'Urusan hati selalu punya lapisan yang tidak kelihatan dari luar, dan kartu-kartu ini kebetulan suka mengorek lapisan itu.',
    karier: 'Soal kerja, kartu biasanya bicara tentang arah dan harga diri, bukan cuma soal posisi.',
    uang: 'Rezeki punya banyak pintu, dan kartu di meja ini menunjukkan pintu mana yang sedang terbuka.',
    teman: 'Pertemanan sering diuji bukan oleh jarak, tapi oleh hal-hal kecil yang tidak dibicarakan.',
    hari: 'Untuk hari yang belum selesai, kartu ini memberi satu hal yang layak kamu perhatikan.',
    umum: 'Kartu tidak selalu memberi perintah; kadang mereka cuma menunjukkan pola yang belum kamu sadari.',
  },
  openers: {
    mistis: (q, cat) =>
      `Pertanyaanmu, “${q}”, sudah dilempar ke atas meja. ${ID.catBlurb[cat]} Kartu-kartu yang terbuka malam ini tidak menjawab dengan “iya” atau “tidak”; mereka menggambar arus yang sedang bekerja di baliknya.`,
    santai: (q, cat) => `Oke, kita bedah pertanyaan “${q}” pelan-pelan. ${ID.catBlurb[cat]}`,
    roasting: (q, cat) =>
      `“${q}” — pertanyaan yang jelas bikin kamu kepikiran sampai jam segini. ${ID.catBlurb[cat]}`,
    genz: (q, cat) =>
      `“${q}” — valid banget buat dipertanyakan. ${ID.catBlurb[cat]} Santai, kita unpack pelan-pelan.`,
  },
  firstCardLine: {
    mistis: ['Kartu pertama yang terbuka adalah {name}{rev}.', 'Yang pertama menyapa meja ini: {name}{rev}.'],
    santai: ['Kartu pertama: {name}{rev}.', 'Pertama muncul {name}{rev}.'],
    roasting: ['Kartu pertama, {name}{rev}, langsung buka suara.', 'Oke, {name}{rev} maju duluan.'],
    genz: ['Kartu pertama: {name}{rev}. Plot twist-nya dimulai dari sini.', 'First up, {name}{rev}. Jangan di-skip dulu.'],
  },
  firstPositionLine: {
    mistis: [
      'Di posisi {position}, {name}{rev} membawa kejutan pertamanya.',
      'Pertama-tama, {name}{rev} mengambil tempat di posisi {position}.',
    ],
    santai: ['Di posisi {position}, ada {name}{rev}.', 'Pertama, {name}{rev} duduk di posisi {position}.'],
    roasting: [
      'Di posisi {position}, {name}{rev} sudah menatap tajam ke arahmu.',
      'Pertama, {name}{rev} di posisi {position} langsung ambil panggung.',
    ],
    genz: [
      'Di posisi {position}, ada {name}{rev} yang siap bikin drama.',
      'Posisi {position} diisi {name}{rev}. Interesting banget.',
    ],
  },
  revLabelSingle: ' dalam posisi terbalik',
  revLabel: ' terbalik',
  revLabelLong: ' yang muncul terbalik',
  connectors: {
    berat: {
      mistis: 'Beban itu belum juga ringan:',
      santai: 'Masalahnya belum selesai di situ:',
      roasting: 'Dan, tentu saja, masalahnya nambah:',
      genz: 'Plot twist-nya makin ke sini makin berat:',
    },
    lega: {
      mistis: 'Namun napas boleh sedikit ditarik:',
      santai: 'Kabar baiknya, ada angin segar:',
      roasting: 'Untung ada penyelamat:',
      genz: 'Terus datang plot twist yang bikin lega:',
    },
    awas: {
      mistis: 'Tapi hati-hati, ada tikungan di depan:',
      santai: 'Eh, tapi ada satu hal yang perlu diperhatikan:',
      roasting: 'Tapi jangan senang dulu:',
      genz: 'Tapi wait, ada red flag kecil di sini:',
    },
    dukung: {
      mistis: 'Semangat yang sama menguatkan:',
      santai: 'Dan kabar baiknya nyambung:',
      roasting: 'Ini dia teman seperjuanganmu:',
      genz: 'Dan ini dia yang ikut sejalan:',
    },
    lapis: {
      mistis: 'Lapisan berikutnya membuka hal lain:',
      santai: 'Terus, ada juga ini:',
      roasting: 'Tunggu, masih ada lagi:',
      genz: 'Terus ada lagi, jangan kaget:',
    },
  },
  connectorsAlt: {
    berat: {
      mistis: 'Dan beban itu masih menekan:',
      santai: 'Lalu ada lagi:',
      roasting: 'Dan masalahnya masih nempel:',
      genz: 'Dan beban ini masih kerasa banget:',
    },
    lega: {
      mistis: 'Kemudian angin berubah lebih ramah:',
      santai: 'Lalu ada angin segar lagi:',
      roasting: 'Lalu datang lagi penyelamat:',
      genz: 'Lalu ada plot twist yang lebih baik:',
    },
    awas: {
      mistis: 'Lalu ada peringatan halus:',
      santai: 'Terus, satu hal lagi yang mesti diwaspadai:',
      roasting: 'Jangan lengah, masih ada jebakan:',
      genz: 'Hold on, ada satu hal lagi yang perlu di-watch:',
    },
    dukung: {
      mistis: 'Kekuatan yang sama berlanjut:',
      santai: 'Dan satu lagi yang sejalan:',
      roasting: 'Masih ada sekutu lain:',
      genz: 'Ada satu lagi yang ikut support:',
    },
    lapis: {
      mistis: 'Di sisi lain, ada lapisan lain:',
      santai: 'Oh iya, ada juga ini:',
      roasting: 'Dan ini dia, pelengkapnya:',
      genz: 'Oh iya, ada bonus satu lagi:',
    },
  },
  nextCard: '{connector} {name}{rev} hadir di posisi {position}.',
  threadFirst: 'Kartu ini membawa {k0} dan {k1}.',
  threadNext: 'Ia menambahkan nada {k0} dan {k1}.',
  sectionThread: 'Benang merahnya',
  sectionAction: 'Langkah berikutnya',
  dominant: {
    cups: 'Perasaan memegang peran besar di sini: yang paling menentukan bukan fakta di permukaan, tapi apa yang kamu dan orang lain rasakan.',
    swords: 'Pikiran dan percakapan jadi medan utama: cara kamu memahami dan membicarakan masalah akan mengubah banyak hal.',
    wands: 'Energi dan tindakan yang paling dibutuhkan: berhenti menimbang terlalu lama, lalu mulai bergerak.',
    pentacles: 'Hal-hal praktis yang menentukan: langkah kecil yang nyata lebih berguna daripada rencana besar yang masih melayang.',
    major: 'Kekuatan besar sedang bekerja di sini; ini bukan sekadar soal teknis, tapi soal arah hidup yang lebih luas.',
    campuran: 'Tidak ada satu tema yang mendominasi; perasaan, pikiran, dan tindakan sedang berkelindan.',
  },
  toneLead: {
    mistis: 'Bila ditarik benang merahnya dari semua kartu,',
    santai: 'Kalau diringkas tanpa basa-basi,',
    roasting: 'Kesimpulan sementara, tanpa dibungkus manis:',
    genz: 'Kalau di-summary, vibe-nya kurang lebih gini:',
  },
  bandCopy: {
    cerah: 'Secara keseluruhan, energi di meja ini terang dan mendukung. Peluang yang datang lebih besar daripada risikonya.',
    hangat: 'Secara keseluruhan, arahnya positif. Ada beberapa hal yang perlu dirapikan, tapi tidak ada yang benar-benar menghalangi.',
    dinamis: 'Secara keseluruhan, energinya bercampur. Ada yang mendukung, ada yang menahan, jadi keputusanmulah yang menentukan arah.',
    waspada: 'Secara keseluruhan, kartu-kartu ini meminta kehati-hatian. Periksa lagi detail yang biasanya kamu lewati.',
    badai: 'Secara keseluruhan, energinya berat. Bukan berarti mustahil, hanya saja kamu perlu lebih banyak tenaga dan waktu.',
  },
  revNone: (count) =>
    count === 1
      ? 'Kartu ini muncul tegak, jadi energinya mengalir cukup lurus tanpa banyak hambatan berarti.'
      : 'Semua kartu muncul tegak, jadi energinya mengalir cukup lurus tanpa banyak hambatan berarti.',
  revAll: (count) =>
    count === 1
      ? 'Kartu ini muncul terbalik, jadi energinya sedang tertahan atau berbalik arah dan butuh kejujuran ekstra untuk diakui.'
      : 'Semua kartu muncul terbalik: energinya sedang tertahan atau berbalik arah, dan itu butuh kejujuran ekstra untuk diakui.',
  revMixed: (upright, reversed) =>
    `${upright} kartu tegak dan ${reversed} terbalik. Artinya, jalannya tidak mulus-mulus amat, tapi juga tidak buntu.`,
  vibe: {
    cerah: { label: 'Cerah', note: 'Energi di meja ini terang. Semesta seperti ikut mendorong langkahmu.' },
    hangat: { label: 'Hangat', note: 'Cenderung baik, dengan satu-dua hal kecil yang perlu dirapikan.' },
    dinamis: { label: 'Dinamis', note: 'Campuran. Ada angin baik, ada sedikit arus balik. Kamu yang pegang kemudi.' },
    waspada: { label: 'Waspada', note: 'Butuh kehati-hatian ekstra. Jangan buru-buru, dan jangan abaikan firasat.' },
    badai: { label: 'Berat', note: 'Energinya berat. Pelan-pelan saja; badai juga punya ujung.' },
  },
  verdicts: {
    cerah: {
      mistis: 'Langit sedang memihak padamu. Melangkahlah dengan yakin.',
      santai: 'Aman, kok. Ini energi yang pas buat maju.',
      roasting: 'Lumayan cerah. Jangan sampai kamu rusak sendiri gara-gara overthinking.',
      genz: 'Vibe-nya lagi on point. Valid buat maju, jangan overthinking.',
    },
    hangat: {
      mistis: 'Cahayanya hangat, meski ada satu-dua simpul yang belum terurai.',
      santai: 'Kabar baiknya lebih banyak daripada yang bikin pusing.',
      roasting: 'Baik-baik saja, asal kamu berhenti cari masalah yang belum ada.',
      genz: 'Mayoritas aman, cuma ada satu-dua hal yang masih pending.',
    },
    dinamis: {
      mistis: 'Dua arus bertemu di meja ini; arahnya tergantung langkahmu berikutnya.',
      santai: 'Campur aduk, tapi masih bisa diatur. Santai dulu, jangan panik.',
      roasting: 'Setengah baik, setengah bikin mikir. Ya namanya juga hidup.',
      genz: 'Campur aduk, alias mixed feelings. Kamu yang pegang remote-nya.',
    },
    waspada: {
      mistis: 'Ada kabut di depan; pelankan langkah dan tajamkan firasatmu.',
      santai: 'Hati-hati dikit, ya. Jangan buru-buru ambil keputusan besar.',
      roasting: 'Lampu kuning menyala. Pelan-pelan, jangan sampai nabrak.',
      genz: 'Lampu kuning nyala. Jangan buru-buru, baca ulang dulu.',
    },
    badai: {
      mistis: 'Malam ini gelap, tapi kartu-kartu ini justru mengajakmu bertahan.',
      santai: 'Lagi berat, dan itu wajar. Besok kita coba lagi, pelan-pelan.',
      roasting: 'Energinya berat. Istirahat, jangan heroik-heroik amat.',
      genz: 'Lagi heavy, dan itu gapapa. Istirahat dulu, besok lanjut.',
    },
  },
  advice: {
    cinta: 'Untuk urusan hati: sampaikan satu hal yang paling jujur, lalu beri ruang bagi jawabannya.',
    karier: 'Untuk karier: tulis satu langkah kecil yang bisa kamu kerjakan minggu ini, dan lakukan sebelum menimbang ulang.',
    uang: 'Untuk uang: rapi-rapi dulu satu pos yang paling bocor, karena rezeki lebih mudah masuk ke kantong yang tidak berlubang.',
    teman: 'Untuk pertemanan: jangan menebak-nebak. Tanyakan langsung dengan cara yang ringan, lalu dengarkan jawabannya.',
    hari: 'Untuk hari ini: pilih satu hal yang paling terasa benar, kerjakan dengan tenang, dan sisanya biarkan mengalir.',
    umum: 'Untuk langkahmu: satu tindakan kecil yang jujur lebih berharga daripada sepuluh rencana yang masih ragu.',
  },
  closers: {
    mistis: (advice) =>
      `Kartu-kartu sudah bicara, sisanya milikmu. ${advice} Malam ini, percayalah pada langkah yang paling tenang di hatimu.`,
    santai: (advice) => `Intinya, jangan dibawa pusing. ${advice} Semoga membantu, ya!`,
    roasting: (advice) => `Sekarang terserah kamu mau dengar atau tidak. ${advice} Jangan cuma dibaca lalu dipajang di story, ya.`,
    genz: (advice) => `Intinya, jangan bikin drama yang belum tentu kejadian. ${advice} Gas, pelan-pelan aja.`,
  },
}

export const NARRATIVE: Record<Lang, NarrativeCopy> = { en: EN, id: ID }
