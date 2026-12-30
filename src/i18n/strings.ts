import type { Lang } from "./lang";

/** Seluruh teks antarmuka (di luar data kartu, spread, dan narasi). */
export interface UiStrings {
  pageTitle: string;
  pageDesc: string;
  landing: {
    kicker: string;
    tagline: string;
    formAria: string;
    legendQuestion: string;
    topicsAria: string;
    questionPlaceholder: string;
    questionAria: string;
    clearQuestionAria: string;
    randomQuestionAria: string;
    randomQuestionTitle: string;
    legendSpread: string;
    legendTone: string;
    specialTag: string;
    shuffleCta: string;
    dailyCta: string;
    note: string;
  };
  topbar: {
    backAria: string;
    backTitle: string;
    historyAria: (count: number) => string;
    historyTitle: string;
    soundOnAria: string;
    soundOffAria: string;
    soundOnTitle: string;
    soundOffTitle: string;
    langToggleAria: string;
    settingsAria: string;
    settingsTitle: string;
  };
  settings: {
    title: string;
    sub: string;
    aiLabel: string;
    aiDesc: string;
    aiStatusReady: string;
    aiStatusChecking: string;
    aiStatusNoKey: string;
    aiStatusUnreachable: string;
    aiPrivacy: string;
    closeAria: string;
  };
  hud: {
    shuffleTitle: string;
    shuffleHint: string;
    pickOne: string;
    pickN: (n: number) => string;
    pickFirstHint: string;
    pickingNextTitle: string;
    pickingNextHint: string;
    pickAgainOne: string;
    pickAgainN: (n: number) => string;
    savingTitle: string;
    savingHint: string;
    revealOne: string;
    revealMany: (i: number, n: number) => string;
    randomBtn: string;
    randomAria: string;
    randomTitle: string;
    pipsAria: (picked: number, total: number) => string;
  };
  reading: {
    toneBadge: (tone: string) => string;
    codeLabel: (code: string) => string;
    fromShare: string;
    verdictAria: string;
    threadAria: string;
    cardsAria: string;
    energyLabel: string;
    energyMeterAria: string;
    luckyNumber: string;
    luckyColor: string;
    dominantCard: string;
    dominantMixed: string;
    sectionThread: string;
    sectionCards: string;
    sectionFlow: string;
    baseMeaning: string;
    extraLabel: string;
    modeAria: string;
    modeFull: string;
    modeShort: string;
    glossaryTitle: string;
    glossaryRev: string;
    glossaryEnergy: string;
    glossaryDominant: string;
    revHint: string;
    upHint: string;
    orientUp: string;
    orientRev: string;
    highlightOnAria: (name: string) => string;
    highlightOffAria: (name: string) => string;
    highlightOnTitle: string;
    highlightOffTitle: string;
    shuffleAgain: string;
    saveCard: string;
    savingCard: string;
    copiedLink: string;
    copyLink: string;
    newReading: string;
    disclaimer: string;
    toastSaved: string;
    toastSaveFailed: string;
    toastCopied: string;
    toastCopyFailed: string;
    aiWriting: string;
    aiThinking: string;
    aiThinkingHint: string;
    aiFailed: string;
    aiRateLimited: string;
    aiRetry: string;
    aiAdviceLabel: string;
    aiCredit: string;
    aiBadgeLabel: string;
  };
  history: {
    sub: string;
    closeAria: string;
    emptyTitle: string;
    emptySub: string;
    clear: string;
    clearConfirm: string;
  };
  cats: {
    names: { tuxedo: string; siamese: string };
    lines: { tuxedo: string[]; siamese: string[] };
  };
  curtain: {
    status: string;
  };
  webgl: string;
  share: {
    question: string;
    core: string;
    energy: string;
    luckyNumber: string;
    luckyColor: string;
    code: (code: string) => string;
    credit: string;
    upright: string;
    reversed: string;
    meta: (tone: string, spread: string) => string;
    dateLocale: string;
  };
  shareCard: {
    title: string;
    sub: string;
    closeAria: string;
    formatAria: string;
    formatStory: string;
    formatStoryHint: string;
    formatFeed: string;
    formatFeedHint: string;
    previewAria: string;
    loading: string;
    download: string;
    share: string;
    shareUnavailable: string;
    copyLink: string;
    copiedLink: string;
  };
}

const EN: UiStrings = {
  pageTitle: "Meja Ramal — 3D Tarot Readings for Fun",
  pageDesc:
    "Meja Ramal — a 3D tarot reading table for fun. Ask anything, shuffle the deck, and let the cards answer.",
  landing: {
    kicker: "Tarot readings, just for fun",
    tagline: "Ask anything. Let the cards answer.",
    formAria: "Set up your reading",
    legendQuestion: "What is on your mind?",
    topicsAria: "Question topic",
    questionPlaceholder: "Type your question here…",
    questionAria: "Your question",
    clearQuestionAria: "Clear question",
    randomQuestionAria: "Shuffle example question",
    randomQuestionTitle: "Show another example question for this topic",
    legendSpread: "How to read",
    legendTone: "Pick your reader",
    specialTag: "SPECIAL",
    shuffleCta: "Shuffle the deck",
    dailyCta: "Draw today’s card",
    note: "Free, no sign-up. Just for fun, not a substitute for big decisions.",
  },
  topbar: {
    backAria: "Change question",
    backTitle: "Change question",
    historyAria: (count) =>
      count > 0 ? `Reading history, ${count} saved` : "Reading history",
    historyTitle: "Reading history",
    soundOnAria: "Turn sound off",
    soundOffAria: "Turn sound on",
    soundOnTitle: "Mute sound",
    soundOffTitle: "Unmute sound",
    langToggleAria: "Choose language",
    settingsAria: "Settings",
    settingsTitle: "Settings",
  },
  settings: {
    title: "Settings",
    sub: "Stored on this device only.",
    aiLabel: "AI storytelling",
    aiDesc:
      "Let AI write a deeper story for each reading, tailored to your question and cards.",
    aiStatusReady: "Ready to write AI stories.",
    aiStatusChecking: "Checking AI availability…",
    aiStatusNoKey:
      "Not configured yet — the AI service is not available on the server.",
    aiStatusUnreachable: "The AI service cannot be reached right now.",
    aiPrivacy:
      "Your question is sent to an AI service only while AI storytelling is switched on.",
    closeAria: "Close settings",
  },
  hud: {
    shuffleTitle: "Shuffling the cards",
    shuffleHint: "Take a breath and hold your question.",
    pickOne: "Pick one card",
    pickN: (n) => `Pick ${n} cards`,
    pickFirstHint:
      "Tap a card on the table. Trust the first one that catches your eye.",
    pickingNextTitle: "Dealing the next cards",
    pickingNextHint: "Your chosen cards are waiting on the table.",
    pickAgainOne: "Pick one more card",
    pickAgainN: (n) => `Pick ${n} more cards`,
    savingTitle: "Saving your choice",
    savingHint: "Time to turn the cards over.",
    revealOne: "Turning the card over",
    revealMany: (i, n) => `Turning card ${i} of ${n}`,
    randomBtn: "Random",
    randomAria: "Pick a card at random for me",
    randomTitle: "Can’t decide? Let the cards choose.",
    pipsAria: (picked, total) => `${picked} of ${total} cards picked`,
  },
  reading: {
    toneBadge: (tone) => `Tone: ${tone}`,
    codeLabel: (code) => `Reading code ${code}`,
    fromShare: "You opened a reading shared via link.",
    verdictAria: "The heart of the reading",
    threadAria: "The reading, step by step",
    cardsAria: "Meaning of each card",
    energyLabel: "Reading energy",
    energyMeterAria: "Reading energy score",
    luckyNumber: "Lucky number",
    luckyColor: "Lucky color",
    dominantCard: "Dominant card",
    dominantMixed: "Mixed",
    sectionThread: "The thread",
    sectionCards: "The cards revealed",
    sectionFlow: "The reading, step by step",
    baseMeaning: "Base meaning of the card",
    extraLabel: "Extra details",
    modeAria: "Reading detail level",
    modeFull: "Full",
    modeShort: "Brief",
    glossaryTitle: "How to read the terms",
    glossaryRev:
      "Reversed: the card is upside down. Its energy is blocked, turned inward, or showing its other side.",
    glossaryEnergy:
      "Energy: the reading’s 0–100 mood, calculated from the cards. Higher means the current supports you; lower means go gently.",
    glossaryDominant:
      "Dominant: the suit that appears most among your cards — the main theme of this reading.",
    revHint: "This card appeared upside down; its meaning is blocked or turned inward.",
    upHint: "This card appeared upright; its meaning flows directly.",
    orientUp: "Upright",
    orientRev: "Reversed",
    highlightOnAria: (name) => `Stop highlighting ${name}`,
    highlightOffAria: (name) => `Highlight ${name} on the table`,
    highlightOnTitle: "Stop highlighting",
    highlightOffTitle: "View on the table",
    shuffleAgain: "Shuffle again",
    saveCard: "Save card",
    savingCard: "Preparing…",
    copiedLink: "Link copied",
    copyLink: "Copy link",
    newReading: "New reading",
    disclaimer:
      "This reading is made for entertainment and a little reflection. Big decisions stay in your hands.",
    toastSaved: "Your reading card was saved to this device.",
    toastSaveFailed: "Could not save the image. Give it one more try.",
    toastCopied: "Reading link copied. Send it to a friend!",
    toastCopyFailed:
      "Could not copy automatically. Copy it from the address bar.",
    aiWriting: "AI is writing",
    aiThinking: "AI is reading the cards and weaving your story…",
    aiThinkingHint: "This usually takes just a few seconds.",
    aiFailed:
      "The AI storyteller could not be reached, so the offline reading is shown below.",
    aiRateLimited:
      "Today’s AI story limit has been reached. Here is the offline reading instead.",
    aiRetry: "Try AI again",
    aiAdviceLabel: "A gentle nudge",
    aiCredit: "Story written with the help of AI.",
    aiBadgeLabel: "AI story",
  },
  history: {
    sub: "Stored on this device only.",
    closeAria: "Close history",
    emptyTitle: "No saved readings yet. This table is still clear.",
    emptySub: "Close this panel and shuffle your first deck.",
    clear: "Clear all history",
    clearConfirm: "Press once more to clear everything",
  },
  cats: {
    names: { tuxedo: "Jack", siamese: "Pipeh" },
    lines: {
      tuxedo: [
        "Mrrp. I was already sitting here before the cards woke up.",
        "Pick the card that feels warm. I’m not telling you which one.",
        "I have knocked better decks off better tables.",
        "The moon is watching. I’m just keeping an eye on the candles.",
        "Pspsps… no, wait. That’s your line.",
      ],
      siamese: [
        "Mew. I only sit on tables with good taste.",
        "Your future smells like tuna. And a little like rain.",
        "Shuffle again. I like watching the cards fly.",
        "Do not fear the reversed cards. Fear my claws on the velvet.",
        "You may rub my ears for exactly three seconds.",
      ],
    },
  },
  curtain: {
    status: "Setting the table, lighting the candles…",
  },
  webgl:
    "This browser cannot show the 3D table yet. Turn on graphics acceleration or try another browser, then reload the page.",
  share: {
    question: "Question",
    core: "The heart of the reading",
    energy: "Reading energy",
    luckyNumber: "Lucky number",
    luckyColor: "Lucky color",
    code: (code) => `Reading code ${code}`,
    credit: "Cards: Rider–Waite–Smith (1909), public domain",
    upright: "Upright",
    reversed: "Reversed",
    meta: (tone, spread) => `Tone: ${tone} · ${spread}`,
    dateLocale: "en-GB",
  },
  shareCard: {
    title: "Share card",
    sub: "Pick a format, then download or share it straight to your story.",
    closeAria: "Close share card",
    formatAria: "Card format",
    formatStory: "Story",
    formatStoryHint: "9:16 · Instagram Story, TikTok, WhatsApp Status",
    formatFeed: "Feed",
    formatFeedHint: "4:5 · Instagram feed & posts",
    previewAria: "Share card preview",
    loading: "Designing your card…",
    download: "Download PNG",
    share: "Share",
    shareUnavailable: "Sharing files is not supported in this browser.",
    copyLink: "Copy link",
    copiedLink: "Link copied",
  },
};

const ID: UiStrings = {
  pageTitle: "Meja Ramal — Ramalan Kartu 3D untuk Seru-seruan",
  pageDesc:
    "Meja Ramal — ramalan kartu tarot 3D untuk seru-seruan. Tanya apa saja, kocok kartu, dan biarkan kartu yang menjawab.",
  landing: {
    kicker: "Ramalan kartu untuk seru-seruan",
    tagline: "Tanya apa saja, biar kartu yang menjawab.",
    formAria: "Atur ramalanmu",
    legendQuestion: "Mau tanya apa?",
    topicsAria: "Topik pertanyaan",
    questionPlaceholder: "Tulis pertanyaanmu di sini…",
    questionAria: "Pertanyaanmu",
    clearQuestionAria: "Hapus pertanyaan",
    randomQuestionAria: "Acak contoh pertanyaan",
    randomQuestionTitle: "Tampilkan contoh pertanyaan lain untuk topik ini",
    legendSpread: "Cara baca",
    legendTone: "Pilih gaya peramal",
    specialTag: "SPESIAL",
    shuffleCta: "Kocok kartu",
    dailyCta: "Ambil kartu hari ini",
    note: "Gratis, tanpa daftar. Untuk seru-seruan, bukan pengganti keputusan besar.",
  },
  topbar: {
    backAria: "Ubah pertanyaan",
    backTitle: "Ubah pertanyaan",
    historyAria: (count) =>
      count > 0 ? `Riwayat ramalan, ${count} tersimpan` : "Riwayat ramalan",
    historyTitle: "Riwayat ramalan",
    soundOnAria: "Matikan suara",
    soundOffAria: "Nyalakan suara",
    soundOnTitle: "Matikan suara",
    soundOffTitle: "Nyalakan suara",
    langToggleAria: "Pilih bahasa",
    settingsAria: "Pengaturan",
    settingsTitle: "Pengaturan",
  },
  settings: {
    title: "Pengaturan",
    sub: "Tersimpan di perangkat ini saja.",
    aiLabel: "Cerita AI",
    aiDesc:
      "Biar AI menulis cerita yang lebih dalam untuk tiap ramalan, sesuai pertanyaan dan kartumu.",
    aiStatusReady: "Siap menulis cerita AI.",
    aiStatusChecking: "Memeriksa ketersediaan AI…",
    aiStatusNoKey: "Belum dikonfigurasi — layanan AI belum tersedia di server.",
    aiStatusUnreachable: "Layanan AI sedang tidak bisa dihubungi.",
    aiPrivacy:
      "Pertanyaanmu dikirim ke layanan AI hanya saat Cerita AI diaktifkan.",
    closeAria: "Tutup pengaturan",
  },
  hud: {
    shuffleTitle: "Mengocok kartu",
    shuffleHint: "Tarik napas, pegang pertanyaanmu.",
    pickOne: "Pilih satu kartu",
    pickN: (n) => `Pilih ${n} kartu`,
    pickFirstHint:
      "Ketuk kartu di meja. Percayai yang pertama menarik perhatianmu.",
    pickingNextTitle: "Mengambil kartu berikutnya",
    pickingNextHint: "Kartu yang sudah terpilih menunggu di atas meja.",
    pickAgainOne: "Pilih satu kartu lagi",
    pickAgainN: (n) => `Pilih ${n} kartu lagi`,
    savingTitle: "Menyimpan pilihanmu",
    savingHint: "Saatnya membuka kartu.",
    revealOne: "Membuka kartu",
    revealMany: (i, n) => `Membuka kartu ${i} dari ${n}`,
    randomBtn: "Acak",
    randomAria: "Pilihkan satu kartu secara acak",
    randomTitle: "Tidak bisa memilih? Biar kartu yang memilih.",
    pipsAria: (picked, total) => `${picked} dari ${total} kartu dipilih`,
  },
  reading: {
    toneBadge: (tone) => `Nada ${tone}`,
    codeLabel: (code) => `Kode ramalan ${code}`,
    fromShare: "Kamu membuka ramalan yang dibagikan lewat tautan.",
    verdictAria: "Inti ramalan",
    threadAria: "Alur bacaan",
    cardsAria: "Arti tiap kartu",
    energyLabel: "Energi ramalan",
    energyMeterAria: "Skor energi ramalan",
    luckyNumber: "Angka hoki",
    luckyColor: "Warna hoki",
    dominantCard: "Kartu dominan",
    dominantMixed: "Campuran",
    sectionThread: "Benang merahnya",
    sectionCards: "Kartu yang terbuka",
    sectionFlow: "Alur bacaan",
    baseMeaning: "Arti dasar kartu",
    extraLabel: "Detail tambahan",
    modeAria: "Tingkat detail bacaan",
    modeFull: "Lengkap",
    modeShort: "Ringkas",
    glossaryTitle: "Cara membaca istilah",
    glossaryRev:
      "Terbalik: kartu muncul dengan posisi terbalik. Energinya tertahan, berbalik ke dalam, atau menunjukkan sisi lainnya.",
    glossaryEnergy:
      "Energi: suasana bacaan dalam skala 0–100 dari kartu-kartu yang terbuka. Makin tinggi, makin mendukung; makin rendah, makin pelan melangkah.",
    glossaryDominant:
      "Kartu dominan: jenis kartu yang paling banyak muncul — tema utama bacaan ini.",
    revHint: "Kartu muncul terbalik; maknanya tertahan atau berbalik ke dalam.",
    upHint: "Kartu muncul tegak; maknanya mengalir langsung.",
    orientUp: "Tegak",
    orientRev: "Terbalik",
    highlightOnAria: (name) => `Berhenti menyorot ${name}`,
    highlightOffAria: (name) => `Sorot ${name} di meja`,
    highlightOnTitle: "Berhenti menyorot",
    highlightOffTitle: "Lihat di meja",
    shuffleAgain: "Kocok ulang",
    saveCard: "Simpan kartu",
    savingCard: "Menyiapkan…",
    copiedLink: "Tautan disalin",
    copyLink: "Salin tautan",
    newReading: "Ramalan baru",
    disclaimer:
      "Ramalan ini dibuat untuk hiburan dan renungan ringan. Keputusan besar tetap di tanganmu.",
    toastSaved: "Gambar ramalan tersimpan di perangkatmu.",
    toastSaveFailed: "Gagal menyimpan gambar. Coba sekali lagi, ya.",
    toastCopied: "Tautan ramalan disalin. Kirim ke temanmu!",
    toastCopyFailed:
      "Tautan tidak bisa disalin otomatis. Salin dari bilah alamat, ya.",
    aiWriting: "AI sedang menulis",
    aiThinking: "AI sedang membaca kartu dan merajut ceritamu…",
    aiThinkingHint: "Biasanya hanya butuh beberapa detik.",
    aiFailed:
      "Peramal AI belum bisa dihubungi, jadi bacaan offline ditampilkan di bawah ini.",
    aiRateLimited:
      "Batas cerita AI hari ini sudah tercapai. Sementara ini pakai bacaan offline dulu, ya.",
    aiRetry: "Coba AI lagi",
    aiAdviceLabel: "Sedikit saran",
    aiCredit: "Cerita ditulis dengan bantuan AI.",
    aiBadgeLabel: "Cerita AI",
  },
  history: {
    sub: "Tersimpan di perangkat ini saja.",
    closeAria: "Tutup riwayat",
    emptyTitle: "Belum ada ramalan yang tersimpan. Meja ini masih bersih.",
    emptySub: "Tutup panel ini dan kocok kartu pertamamu.",
    clear: "Hapus semua riwayat",
    clearConfirm: "Tekan sekali lagi untuk menghapus semua",
  },
  cats: {
    names: { tuxedo: "Jack", siamese: "Pipeh" },
    lines: {
      tuxedo: [
        "Mrrp. Aku sudah duduk di sini sebelum kartu-kartunya bangun.",
        "Pilih kartu yang terasa hangat. Aku tidak akan bilang yang mana.",
        "Aku pernah menjatuhkan dek yang lebih bagus dari ini.",
        "Bulan sedang menonton. Aku cuma mengawasi lilin.",
        "Pspsps… eh, bukan. Itu kan kalimatmu.",
      ],
      siamese: [
        "Meong. Aku cuma mau duduk di meja yang seleranya bagus.",
        "Masa depanmu berbau tuna. Dan sedikit bau hujan.",
        "Kocok lagi. Aku suka lihat kartunya beterbangan.",
        "Jangan takut kartu terbalik. Takut sama cakarku di beludru.",
        "Kamu boleh usap kupingku tepat tiga detik.",
      ],
    },
  },
  curtain: {
    status: "Menata meja, menyalakan lilin…",
  },
  webgl:
    "Peramban ini belum bisa menampilkan meja 3D. Nyalakan akselerasi grafis atau coba peramban lain, lalu muat ulang halaman.",
  share: {
    question: "Pertanyaan",
    core: "Inti ramalan",
    energy: "Energi ramalan",
    luckyNumber: "Angka hoki",
    luckyColor: "Warna hoki",
    code: (code) => `Kode ramalan ${code}`,
    credit: "Kartu: Rider–Waite–Smith (1909), domain publik",
    upright: "Tegak",
    reversed: "Terbalik",
    meta: (tone, spread) => `Nada ${tone} · ${spread}`,
    dateLocale: "id-ID",
  },
  shareCard: {
    title: "Bagikan kartu",
    sub: "Pilih format, lalu unduh atau bagikan langsung ke story-mu.",
    closeAria: "Tutup kartu bagikan",
    formatAria: "Format kartu",
    formatStory: "Story",
    formatStoryHint: "9:16 · Instagram Story, TikTok, WhatsApp Status",
    formatFeed: "Feed",
    formatFeedHint: "4:5 · Feed Instagram & postingan",
    previewAria: "Pratinjau kartu bagikan",
    loading: "Meracik kartumu…",
    download: "Unduh PNG",
    share: "Bagikan",
    shareUnavailable: "Browser ini belum bisa membagikan file.",
    copyLink: "Salin tautan",
    copiedLink: "Tautan disalin",
  },
};

export const STRINGS: Record<Lang, UiStrings> = { en: EN, id: ID };
