import type { Lang } from '../i18n/lang'
import { EN_MAJORS, EN_MINORS } from './cardsEn'

export type Suit = 'major' | 'wands' | 'cups' | 'swords' | 'pentacles'

/** Teks satu kartu dalam satu bahasa. */
export interface CardText {
  name: string
  /** Tiga kata kunci saat kartu tegak. */
  kwU: [string, string, string]
  /** Tiga kata kunci saat kartu terbalik. */
  kwR: [string, string, string]
  /** Arti saat tegak. */
  u: string
  /** Arti saat terbalik. */
  r: string
}

export interface TarotCard {
  id: string
  suit: Suit
  /** Roman numeral untuk Arkana Besar, atau Ace/II–X/Page… untuk kartu kecil. */
  rank: Record<Lang, string>
  /** Valensi energi saat tegak, -2 (berat) sampai +2 (sangat baik). */
  v: number
  text: Record<Lang, CardText>
}

export const cardText = (card: TarotCard, lang: Lang): CardText => card.text[lang]

type MajorInput = [
  id: string,
  no: string,
  nameId: string,
  /** Nama Inggris lama (tidak dipakai lagi; teks Inggris diambil dari cardsEn.ts). */
  legacyEn: string,
  v: number,
  kwU: [string, string, string],
  kwR: [string, string, string],
  u: string,
  r: string,
]

const major = ([id, no, nameId, , v, kwU, kwR, u, r]: MajorInput): TarotCard => {
  const en = EN_MAJORS[id]
  return {
    id,
    suit: 'major',
    rank: { en: no, id: no },
    v,
    text: {
      id: { name: nameId, kwU, kwR, u, r },
      en: { name: en[0], kwU: en[1], kwR: en[2], u: en[3], r: en[4] },
    },
  }
}

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI']
const MINOR_RANK: Record<Lang, string[]> = {
  en: ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'],
  id: ['As', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'Prajurit', 'Ksatria', 'Ratu', 'Raja'],
}

const SUIT_LABEL: Record<Lang, Record<Exclude<Suit, 'major'>, string>> = {
  en: { wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pentacles' },
  id: { wands: 'Tongkat', cups: 'Piala', swords: 'Pedang', pentacles: 'Keping' },
}

type MinorInput = [
  n: number,
  v: number,
  kwU: [string, string, string],
  kwR: [string, string, string],
  u: string,
  r: string,
]

const minor = (suit: Exclude<Suit, 'major'>, [n, v, kwU, kwR, u, r]: MinorInput): TarotCard => {
  const id = `${suit}-${String(n).padStart(2, '0')}`
  const en = EN_MINORS[id]
  return {
    id,
    suit,
    rank: { en: MINOR_RANK.en[n - 1], id: MINOR_RANK.id[n - 1] },
    v,
    text: {
      id: { name: `${MINOR_RANK.id[n - 1]} ${SUIT_LABEL.id[suit]}`, kwU, kwR, u, r },
      en: { name: `${MINOR_RANK.en[n - 1]} of ${SUIT_LABEL.en[suit]}`, kwU: en[0], kwR: en[1], u: en[2], r: en[3] },
    },
  }
}

const majors: MajorInput[] = [
  [
    'fool', ROMAN[0], 'Sang Bodoh', 'The Fool', 1,
    ['Awal baru', 'Keberanian', 'Polos'],
    ['Nekat', 'Takut melangkah', 'Awal tertunda'],
    'Langkah pertama yang penuh keberanian tanpa banyak hitungan. Semesta terbuka untuk yang berani mencoba.',
    'Energinya kebablasan atau malah mandek: terlalu nekat tanpa rencana, atau terlalu takut untuk memulai.',
  ],
  [
    'magician', ROMAN[1], 'Sang Pesulap', 'The Magician', 1,
    ['Daya cipta', 'Percaya diri', 'Wujudkan niat'],
    ['Bakat tersia', 'Tipu daya', 'Ragu'],
    'Semua alat sudah ada di tanganmu. Saatnya merangkai niat menjadi tindakan yang nyata.',
    'Potensi ada tapi belum terpakai, atau malah dipakai untuk membungkus kenyataan yang belum jujur.',
  ],
  [
    'priestess', ROMAN[2], 'Sang Penjaga Rahasia', 'The High Priestess', 0,
    ['Intuisi', 'Rahasia', 'Tenang'],
    ['Abaikan firasat', 'Rahasia bocor', 'Bingung'],
    'Jawabannya sudah kamu rasakan diam-diam. Kartu ini meminta kamu mendengar suara batin sebelum bicara.',
    'Firasat ditutup rapat atau rahasia mulai bocor. Ada yang kamu tahu tapi pura-pura tidak tahu.',
  ],
  [
    'empress', ROMAN[3], 'Sang Ratu', 'The Empress', 2,
    ['Kasih', 'Kelimpahan', 'Tumbuh subur'],
    ['Kurang kasih', 'Memanjakan', 'Mati rasa'],
    'Hidup sedang subur: cinta, kenyamanan, dan hal-hal yang tumbuh kalau dirawat. Nikmati dan rawat balik.',
    'Memberi terlalu banyak sampai diri sendiri kering, atau lupa merawat hal yang sudah tumbuh baik.',
  ],
  [
    'emperor', ROMAN[4], 'Sang Kaisar', 'The Emperor', 1,
    ['Struktur', 'Kepemimpinan', 'Kepastian'],
    ['Kaku', 'Otoriter', 'Kendali hilang'],
    'Kamu butuh, atau sedang memegang, kendali yang jelas. Rencana yang rapi akan mengalahkan keberuntungan.',
    'Kekuasaan yang kaku bikin sesak, atau sebaliknya: tidak ada yang memegang kemudi sama sekali.',
  ],
  [
    'hierophant', ROMAN[5], 'Sang Guru', 'The Hierophant', 0,
    ['Tradisi', 'Pembimbing', 'Aturan main'],
    ['Memberontak', 'Dogma', 'Salah arah'],
    'Ada pelajaran yang datang dari orang tua, guru, atau aturan yang sudah teruji. Tidak semua tradisi perlu dilawan.',
    'Aturan mulai terasa menyesakkan. Saatnya bertanya apakah ini keyakinanmu atau warisan orang lain.',
  ],
  [
    'lovers', ROMAN[6], 'Sang Kekasih', 'The Lovers', 2,
    ['Cinta', 'Pilihan hati', 'Selaras'],
    ['Bimbang', 'Tidak sejalan', 'Salah pilih'],
    'Hati dan pilihan sedang selaras. Entah itu cinta, kemitraan, atau keputusan yang lahir dari nilai yang kamu pegang.',
    'Ada dua hal yang menarik ke arah berbeda. Jangan memilih hanya karena takut mengecewakan.',
  ],
  [
    'chariot', ROMAN[7], 'Sang Penakluk', 'The Chariot', 1,
    ['Tekad', 'Kemenangan', 'Kendali arah'],
    ['Meleset', 'Emosi lepas', 'Arah buntu'],
    'Dengan tekad dan kendali, kamu bisa menyalip keadaan. Ambil kemudi, jangan biarkan omongan orang lain yang menyetir.',
    'Tenaga ada, tapi kendali hilang: ngebut ke arah yang salah atau malah berhenti karena ragu.',
  ],
  [
    'strength', ROMAN[8], 'Sang Pemberani', 'Strength', 1,
    ['Kelembutan', 'Keteguhan', 'Berani'],
    ['Ragu diri', 'Mudah tersulut', 'Lelah bertahan'],
    'Kekuatan sejati di sini lembut: sabar, dermawan, dan tidak perlu berteriak. Kamu lebih kuat dari yang kamu kira.',
    'Kepercayaan diri sedang goyah, atau amarah mengambil alih kendali. Pelan-pelan saja.',
  ],
  [
    'hermit', ROMAN[9], 'Sang Pertapa', 'The Hermit', 0,
    ['Refleksi', 'Menyendiri', 'Lentera sendiri'],
    ['Mengurung diri', 'Kesepian', 'Tolak bantuan'],
    'Menyendiri sebentar bukan menghindar. Kartu ini menuntun kamu mencari jawaban dari dalam, dengan lentera sendiri.',
    'Menarik diri sudah berubah jadi bersembunyi. Ada orang yang siap membantu kalau kamu mau membuka pintu.',
  ],
  [
    'wheel', ROMAN[10], 'Roda Nasib', 'Wheel of Fortune', 1,
    ['Perubahan', 'Hoki berputar', 'Kesempatan'],
    ['Sial sementara', 'Mentok', 'Tolak berubah'],
    'Roda berputar, dan kali ini kamu ada di sisi yang naik. Perubahan datang cepat, siapkan tangan untuk menangkapnya.',
    'Lagi di bawah, tapi roda tidak berhenti di situ. Jangan buang tenaga melawan hal yang memang harus berubah.',
  ],
  [
    'justice', ROMAN[11], 'Keadilan', 'Justice', 1,
    ['Seimbang', 'Jujur', 'Konsekuensi'],
    ['Tak adil', 'Tutupi fakta', 'Tunda putusan'],
    'Yang kamu tabur sedang dituai. Keputusan yang jujur dan berimbang akan terasa paling menenangkan.',
    'Ada ketidakadilan yang bikin panas, atau kamu sedang menghindari konsekuensi dari pilihan sendiri.',
  ],
  [
    'hanged', ROMAN[12], 'Sang Penggantung', 'The Hanged Man', 0,
    ['Jeda', 'Sudut pandang baru', 'Menyelami'],
    ['Tertunda', 'Terkungkang', 'Tak mau lepas'],
    'Berhenti dulu. Dengan membalik cara melihat, hal yang tadi buntu justru menunjukkan jalan keluar.',
    'Kamu menggantung terlalu lama di posisi yang tidak nyaman. Berhenti menunggu dan putuskan.',
  ],
  [
    'death', ROMAN[13], 'Kematian', 'Death', 0,
    ['Akhir babak', 'Transformasi', 'Lepas'],
    ['Susah move on', 'Zona lama', 'Takut berubah'],
    'Sesuatu memang harus berakhir supaya yang baru bisa mulai. Ini bukan akhir segalanya, ini ganti bab.',
    'Kamu masih menempel pada hal yang sudah selesai. Melepas memang sakit, tapi menahan lebih melelahkan.',
  ],
  [
    'temperance', ROMAN[14], 'Keseimbangan', 'Temperance', 1,
    ['Harmoni', 'Sabar', 'Takaran pas'],
    ['Berlebihan', 'Tak sabar', 'Tak seimbang'],
    'Campurkan dengan takaran yang pas: sedikit sabar, sedikit keberanian, sedikit waktu. Hasilnya hangat dan menyembuhkan.',
    'Semua terasa kebablasan: terlalu cepat, terlalu banyak, atau terlalu dipaksakan. Tarik napas dan kurangi takarannya.',
  ],
  [
    'devil', ROMAN[15], 'Sang Iblis', 'The Devil', -2,
    ['Ketergantungan', 'Godaan', 'Rantai tak terlihat'],
    ['Lepas belenggu', 'Mulai sadar', 'Bebas'],
    'Ada kebiasaan, orang, atau pikiran yang bikin kamu terikat padahal kuncinya ada di tanganmu sendiri.',
    'Kamu mulai melihat rantainya dan siap melepas. Sedikit tidak nyaman, tapi ini awal yang membebaskan.',
  ],
  [
    'tower', ROMAN[16], 'Menara', 'The Tower', -2,
    ['Guncangan', 'Roboh', 'Kenyataan pahit'],
    ['Takut runtuh', 'Bencana tertunda', 'Bangun ulang'],
    'Sesuatu roboh, mungkin rencana, mungkin keyakinan. Yang runtuh biasanya memang sudah rapuh sejak awal.',
    'Kamu menahan dinding yang sudah retak karena takut gempanya. Atau justru sedang mulai merapikan puing-puing.',
  ],
  [
    'star', ROMAN[17], 'Bintang', 'The Star', 2,
    ['Harapan', 'Pemulihan', 'Cahaya'],
    ['Pesimis', 'Hilang arah', 'Harapan lelah'],
    'Setelah badai, langit kembali jernih. Ini kartu harapan, penyembuhan, dan kepercayaan bahwa semesta berpihak.',
    'Harapan sedang tipis dan kamu ragu pada dirimu sendiri. Kecilkan target hari ini, satu langkah sudah cukup.',
  ],
  [
    'moon', ROMAN[18], 'Bulan', 'The Moon', -1,
    ['Ilusi', 'Tidak pasti', 'Mimpi'],
    ['Kabut reda', 'Rahasia terbuka', 'Takut berlebih'],
    'Tidak semua yang kamu lihat seperti kelihatannya. Ada kabut, salah paham, atau rasa takut yang membesar di dalam kepala.',
    'Kabut mulai tersingkap. Yang tadi bikin overthinking ternyata lebih sederhana dari yang dibayangkan.',
  ],
  [
    'sun', ROMAN[19], 'Matahari', 'The Sun', 2,
    ['Kegembiraan', 'Sukses', 'Kehangatan'],
    ['Percaya diri turun', 'Kabar tertunda', 'Terlalu polos'],
    'Kartu paling cerah di dek: kebahagiaan, pengakuan, dan energi yang bikin orang ikut senang. Rayakan!',
    'Cahayanya masih ada, cuma sedikit tertutup awan, entah itu rasa ragu atau kabar baik yang datang terlambat.',
  ],
  [
    'judgement', ROMAN[20], 'Kebangkitan', 'Judgement', 1,
    ['Bangkit', 'Panggilan', 'Evaluasi'],
    ['Tunda panggilan', 'Ragu diri', 'Kritik berlebih'],
    'Ada panggilan untuk bangkit dan meninjau ulang perjalananmu. Kali ini kamu menjawab dengan lebih dewasa.',
    'Suara panggilan itu ada, tapi kamu menutup telinga karena takut dinilai, entah oleh orang lain atau diri sendiri.',
  ],
  [
    'world', ROMAN[21], 'Dunia', 'The World', 2,
    ['Tuntas', 'Utuh', 'Pencapaian'],
    ['Belum tuntas', 'Ada tertinggal', 'Takut melangkah'],
    'Satu putaran selesai dengan utuh. Kamu sudah sampai, dan pintu untuk babak berikutnya mulai terbuka.',
    'Masih ada satu langkah kecil yang belum dibereskan. Selesaikan dulu sebelum lari ke petualangan baru.',
  ],
]

const ranks = (suit: Exclude<Suit, 'major'>, inputs: MinorInput[]): TarotCard[] => inputs.map((input) => minor(suit, input))

const wands: MinorInput[] = [
  [1, 2, ['Ide baru', 'Semangat', 'Percikan'], ['Ide mandek', 'Ragu memulai', 'Bakat tersalur'], 'Percikan ide yang bikin tangan gatal bertindak. Ini awal proyek, hobi, atau gairah yang menyala-nyala.', 'Ide sudah ada tapi apinya belum nyala. Bisa jadi karena salah waktu, atau kamu menunggu suasana hati yang sempurna.'],
  [2, 1, ['Rencana', 'Pilihan arah', 'Visi jauh'], ['Takut keluar', 'Rencana mentah', 'Ragu'], 'Kamu sedang menimbang dua jalan dan memandang jauh ke depan. Dunia lebih luas dari halaman ini.', 'Rencana masih bagus di kepala, tapi kamu betah duduk di zona nyaman. Pilih satu, lalu jalan.'],
  [3, 1, ['Ekspansi', 'Kolaborasi', 'Progres'], ['Tertunda', 'Kurang kompak', 'Terlalu cepat'], 'Langkah pertama sudah diambil dan cakrawala mulai terbuka. Kerja sama dengan orang yang tepat akan mempercepat.', 'Rencana meleset dari jadwal atau ada yang tidak kompak dalam tim. Periksa lagi pembagian perannya.'],
  [4, 2, ['Perayaan', 'Tonggak baru', 'Hangat'], ['Pesta tertunda', 'Tak betah rumah', 'Konflik kecil'], 'Waktunya merayakan sesuatu: pencapaian, pertemuan, atau momen sederhana yang bikin rumah terasa hangat.', 'Kebahagiaan ada tapi terasa hambar, atau suasana rumah sedang tidak sedamai yang terlihat.'],
  [5, -1, ['Kompetisi', 'Gesekan', 'Berebut'], ['Hindari konflik', 'Kompetisi sehat', 'Reda'], 'Semua orang ingin menang dan ruangnya sempit. Kompetisi ini bisa memantik energi, asal tidak berubah jadi sikut-sikutan.', 'Entah kamu memilih mundur dari keributan yang tidak perlu, atau justru saling diam-diaman yang bikin panas.'],
  [6, 2, ['Kemenangan', 'Pengakuan', 'Kabar baik'], ['Ragu diakui', 'Menang pribadi', 'Ego'], 'Kabar baik dan pengakuan datang. Usahamu terlihat dan dihargai, terima saja pujiannya dengan senyum.', 'Kamu mungkin merasa tidak dihargai, atau malah terlalu butuh tepuk tangan orang lain untuk merasa menang.'],
  [7, 0, ['Bertahan', 'Bela diri', 'Tekanan'], ['Kewalahan', 'Paranoid', 'Melepas'], 'Kamu sedang mempertahankan posisi dari tekanan. Tetap waspada, tapi jangan sampai semua orang dianggap lawan.', 'Terlalu banyak yang harus dilawan sampai kewalahan. Kadang mundur sebentar adalah strategi.'],
  [8, 1, ['Cepat', 'Kabar', 'Progres'], ['Tertunda', 'Salah baca', 'Terburu-buru'], 'Semuanya bergerak cepat: pesan, tawaran, atau perubahan yang datang tiba-tiba. Siapkan diri dan jangan menyia-nyiakan momen.', 'Ada penundaan atau miskomunikasi yang bikin kecepatan melambat. Pastikan pesannya benar sebelum dilempar.'],
  [9, -1, ['Lelah', 'Waspada', 'Hampir sampai'], ['Nyerah', 'Terlalu curiga', 'Istirahat'], 'Kamu sudah menempuh jalan jauh dan tinggal sedikit lagi. Tapi tubuh dan pikiranmu minta dipeluk sebelum lanjut.', 'Pertahanan sudah menipis. Berhenti memukul bayangan, minta bantuan, lalu lanjut dengan tenaga baru.'],
  [10, -2, ['Beban berat', 'Tanggung jawab', 'Kelelahan'], ['Lepas beban', 'Delegasi', 'Pulih'], 'Kamu memikul terlalu banyak sekaligus dan tidak ada yang menawarkan bantuan karena kamu tidak pernah minta.', 'Saatnya menurunkan sebagian beban: delegasikan, bilang tidak, atau akui kamu memang butuh istirahat.'],
  [11, 1, ['Antusias', 'Ide segar', 'Kabar seru'], ['Cepat padam', 'Basa-basi', 'Terlalu cepat'], 'Semangat baru yang menular: berita seru, ide segar, atau ajakan yang bikin mata berbinar.', 'Semangatnya cepat menyala tapi cepat padam. Butuh lebih dari sekadar antusiasme untuk menyelesaikannya.'],
  [12, 1, ['Petualangan', 'Berani', 'Pesona'], ['Egois', 'Moody', 'Kabur'], 'Energi petualang yang berani, memesona, dan tidak sabar. Cocok untuk mengambil risiko yang sudah diperhitungkan.', 'Kelihatan seru di awal, tapi bisa jadi cuma gebrakan tanpa tanggung jawab. Lihat konsistensinya.'],
  [13, 2, ['Karisma', 'Percaya diri', 'Hangat'], ['Iri hati', 'Menuntut', 'Ragu diri'], 'Pesona yang hangat dan percaya diri membuat orang senang berada di dekatmu. Tunjukkan bakatmu tanpa ragu.', 'Cahaya itu sedang redup, mungkin karena sibuk membandingkan diri. Kembalikan panggungmu pelan-pelan.'],
  [14, 2, ['Visi', 'Memimpin', 'Berani risiko'], ['Otoriter', 'Gagasan kosong', 'Ego besar'], 'Kepemimpinan yang berani dan visioner. Kamu tahu mau ke mana dan berani mengambil keputusan besar.', 'Visi boleh besar, tapi jangan sampai jadi bos yang hanya pandai memerintah tanpa mau mendengar.'],
]

const cups: MinorInput[] = [
  [1, 2, ['Cinta baru', 'Perasaan meluap', 'Damai'], ['Menutup hati', 'Kecewa', 'Cinta tertunda'], 'Piala terisi penuh: perasaan baru, cinta, atau kedamaian yang datang dari dalam. Hati sedang terbuka.', 'Ada perasaan yang ditahan atau kekecewaan yang belum selesai. Hati butuh dilonggarkan sebelum bisa menerima.'],
  [2, 2, ['Saling mencintai', 'Kemitraan', 'Cocok'], ['Tak seimbang', 'Salah paham', 'Berjarak'], 'Dua orang saling menyambut dengan tulus. Ini kartu ketertarikan yang timbal balik, persahabatan erat, atau kerja sama yang nyaman.', 'Hubungan terasa berat sebelah atau ada jarak yang belum dibicarakan. Jangan menebak isi hati orang lain.'],
  [3, 2, ['Sahabat', 'Selebrasi', 'Kebersamaan'], ['Gosip', 'Terlalu ramai', 'Tak nyambung'], 'Datang ke acara kumpul, angkat gelas, dan rayakan pertemanan. Kehangatan orang-orang terdekat sedang menopangmu.', 'Lingkaran pertemanan terasa ramai tapi kosong, atau malah ada gosip yang bikin tidak nyaman. Pilih circle dengan bijak.'],
  [4, -1, ['Jenuh', 'Bosan', 'Tak peka'], ['Mulai terbuka', 'Terima tawaran', 'Bangkit'], 'Kamu duduk bersandar sambil bosan, padahal ada tawaran yang diulurkan di dekatmu. Jangan terlalu lama melihat ke bawah.', 'Rasa jenuh mulai retak dan kamu siap melihat sekeliling. Ada hal baik yang selama ini terlewat.'],
  [5, -2, ['Kehilangan', 'Pilu', 'Menyesal'], ['Menerima', 'Memaafkan', 'Pulih'], 'Kecewa karena sesuatu yang tumpah tidak bisa lagi ditampung. Sedih boleh, tapi masih ada dua piala yang tersisa di belakangmu.', 'Kamu mulai mengumpulkan pecahan dan melangkah dari kesedihan. Yang hilang bukan segalanya, lihat sisa yang masih ada.'],
  [6, 1, ['Nostalgia', 'Kebaikan lama', 'Reuni'], ['Terjebak masa lalu', 'Idealis', 'Tak maju'], 'Seseorang dari masa lalu atau kenangan manis datang menyapa. Kehangatan lama terasa dekat, entah lewat kabar atau pertemuan.', 'Terlalu lama menengok ke belakang bikin lupa ada hari ini yang menunggu. Kenangan itu rumah, bukan penjara.'],
  [7, -1, ['Banyak pilihan', 'Fantasi', 'Bingung'], ['Memilih sadar', 'Fokus', 'Ilusi tersibak'], 'Tujuh kemungkinan melayang di depan mata, masing-masing mengaku paling menarik. Waspadai ilusi yang terlalu indah.', 'Kamu mulai bisa membedakan mana yang nyata dan mana yang cuma khayalan. Pilih satu yang paling masuk akal.'],
  [8, 1, ['Pergi mencari', 'Meninggalkan', 'Cari makna'], ['Ragu melangkah', 'Takut sepi', 'Kembali lagi'], 'Kaki mengajak pergi dari tempat yang tidak lagi mengisi. Ada kebutuhan untuk mencari sesuatu yang lebih bermakna.', 'Sebenarnya ingin pergi, tapi takut kehilangan yang dikenal. Mungkin jalan tengahnya belum kamu coba.'],
  [9, 2, ['Kepuasan', 'Keinginan tercapai', 'Nyaman'], ['Bosan', 'Keinginan semu', 'Puas palsu'], 'Kartu keinginan terkabul: harapan kecil maupun besar berpeluang terwujud. Duduk sebentar dan nikmati hasilnya.', 'Banyak hal sudah tercapai, kok rasanya masih kurang? Periksa apakah yang kamu kejar memang keinginanmu.'],
  [10, 2, ['Keluarga bahagia', 'Harmoni', 'Cinta utuh'], ['Harmoni rusak', 'Tegang di rumah', 'Beda nilai'], 'Langit pelangi menyinari rumah: hubungan harmonis, keluarga hangat, dan rasa cukup yang datang dari hal sederhana.', 'Idam-idamannya tidak sesempurna itu; ada ketegangan yang disembunyikan demi menjaga suasana. Bicarakan dengan pelan.'],
  [11, 1, ['Kreatif', 'Peka', 'Undangan'], ['Moody', 'Terlalu sensitif', 'Cuma mimpi'], 'Pribadi yang lembut dan imajinatif membawa kabar, undangan, atau ide kreatif yang menyenangkan hati.', 'Perasaan sedang naik-turun dan gampang tersinggung. Jangan biarkan fantasi mengambil alih keputusan nyata.'],
  [12, 1, ['Romantis', 'Nyatakan cinta', 'Pesona'], ['Cinta berlebihan', 'Gampang berubah', 'Janji kosong'], 'Datang membawa gestur romantis: ajakan kencan, pengakuan perasaan, atau perhatian yang manis.', 'Romantis di kata, tapi komitmennya dipertanyakan. Hati-hati dengan janji yang terdengar terlalu indah.'],
  [13, 2, ['Empati', 'Penyayang', 'Intuitif'], ['Terlalu larut', 'Mengorbankan diri', 'Cemburu'], 'Kelembutan yang menenangkan: kamu bisa memahami perasaan orang tanpa perlu mereka jelaskan. Jaga juga hatimu sendiri.', 'Empati berubah jadi menampung semua emosi orang lain sampai sendiri kewalahan. Batasi, dan jangan lupa memeluk diri.'],
  [14, 2, ['Bijak berperasaan', 'Tenang', 'Dewasa emosi'], ['Manipulatif', 'Emosi disembunyikan', 'Dingin'], 'Kedewasaan emosi: tetap tenang di tengah gejolak dan tahu kapan harus mendengar. Cocok jadi penengah atau sandaran.', 'Tenang di luar, badai di dalam. Atau memakai kepekaan untuk memutar situasi. Jujur-jujuran dulu, yuk.'],
]

const swords: MinorInput[] = [
  [1, 1, ['Kebenaran', 'Ide jernih', 'Terobosan'], ['Bingung', 'Salah bicara', 'Tertunda'], 'Pisau pikiran yang tajam: satu kebenaran jernih menembus kerumitan. Saatnya bicara lugas dan memotong hal yang tidak perlu.', 'Pikiran sedang penuh kabut, atau kata-kata tajam melukai tanpa perlu. Tunda keputusan sampai lebih jernih.'],
  [2, 0, ['Dilema', 'Menutup mata', 'Gencatan senjata'], ['Kebuntuan pecah', 'Memilih', 'Terlalu banyak info'], 'Dua pilihan sama-sama terasa berat, jadi kamu menutup mata dan berharap semuanya beres sendiri. Sayangnya, tidak.', 'Ikatan penutup mata mulai lepas. Kamu bisa memilih dengan informasi yang ada, walau hasilnya belum pasti.'],
  [3, -2, ['Patah hati', 'Kata menyakitkan', 'Sedih'], ['Pemulihan', 'Memaafkan', 'Keluarkan perih'], 'Hati tertusuk, oleh kata, kabar, atau kenyataan yang pahit. Ini luka yang nyata, dan menangisinya tidak bikin lemah.', 'Luka mulai mengering. Kamu siap membicarakannya atau memaafkan, meski bekasnya masih terasa.'],
  [4, 0, ['Istirahat', 'Pemulihan', 'Jeda'], ['Burnout', 'Gelisah', 'Tak bisa berhenti'], 'Waktunya menurunkan pedang dan tidur cukup. Otak dan tubuh butuh jeda sebelum kembali bertarung.', 'Istirahat sudah lewat batas jadi kemalasan, atau kamu terlalu gelisah untuk benar-benar rehat. Esok ada waktunya.'],
  [5, -2, ['Menang curang', 'Konflik', 'Aib'], ['Berdamai', 'Lepas gengsi', 'Menyesal'], 'Kemenangan yang meninggalkan rasa tidak enak: ada yang bermain curang, atau kamu menang dengan merugikan orang lain.', 'Saatnya berhenti memperpanjang perang gengsi. Minta maaf atau move on; menang pun terasa hampa kalau semua menjauh.'],
  [6, 1, ['Pindah', 'Pemulihan', 'Perjalanan tenang'], ['Tertahan', 'Belum siap', 'Beban lama'], 'Perlahan tapi pasti kamu berlayar menjauh dari masa sulit menuju air yang lebih tenang. Perubahan ini lembut dan menyembuhkan.', 'Perahunya terasa berat karena masih membawa beban lama. Kamu tidak harus membawa semuanya ke seberang.'],
  [7, -1, ['Akal-akalan', 'Rahasia', 'Strategi diam'], ['Ketahuan', 'Mengaku', 'Jujur'], 'Ada yang bekerja diam-diam atau mengambil jalan pintas. Waspadai orang yang pintar bicara tapi tidak terus terang.', 'Rahasia mulai terbongkar dan kamu bisa memilih jujur. Mengakui lebih ringan daripada ketahuan.'],
  [8, -1, ['Merasa terjebak', 'Overthinking', 'Tak berdaya'], ['Lepas ikatan', 'Berani keluar', 'Pola pikir baru'], 'Kamu merasa terikat dan tidak berdaya, padahal tali itu lebih longgar dari yang terlihat. Pikiranmu sendiri yang paling banyak mengikat.', 'Mulai bisa melepas belenggu pikiran dan melihat pilihan yang selama ini terhalang rasa takut.'],
  [9, -2, ['Cemas', 'Susah tidur', 'Pikiran terburuk'], ['Fajar', 'Kelegaan', 'Bantuan datang'], 'Jam tiga pagi versi kartu: ketakutan yang dibesar-besarkan di kepala sendiri. Kenyataannya jarang seburuk bayanganmu.', 'Mimpi buruk mulai pudar dan kamu berani cerita ke orang lain. Kecemasan mengecil saat dibagi.'],
  [10, -2, ['Ujung', 'Lelah total', 'Dikhianati'], ['Bangkit', 'Pulih', 'Drama selesai'], 'Sudah di titik terendah, dan justru karena itu tidak ada lagi yang perlu ditakuti. Malam ini gelap, biar lelah dulu.', 'Kamu bangkit dari babak yang menyakitkan, pelan-pelan. Luka-lukamu bukan identitasmu, hanya bagian dari cerita.'],
  [11, 0, ['Ingin tahu', 'Kabar', 'Waspada'], ['Gosip', 'Bicara tanpa pikir', 'Terlalu curiga'], 'Pikiran cepat dan rasa ingin tahu yang besar membawa informasi baru. Kumpulkan fakta dulu sebelum menyimpulkan.', 'Kabar buruk lebih cepat menyebar daripada kebenarannya. Jangan ikut memercayai gosip, apalagi menyebarkannya.'],
  [12, 0, ['Aksi cepat', 'Argumentatif', 'Tanpa kompromi'], ['Nekat', 'Terlalu agresif', 'Tinggalkan kekacauan'], 'Gagasan dikejar dengan ngebut: berani bicara, berani bergerak, berani ambil risiko. Pastikan arahnya benar dulu.', 'Melaju tanpa rem hanya meninggalkan kekacauan. Ketergesaan dan kata-kata tajam bisa merusak lebih banyak dari yang diperbaiki.'],
  [13, 1, ['Jernih', 'Mandiri', 'Jujur lugas'], ['Dingin', 'Terlalu kritis', 'Pahit'], 'Kecerdasan yang jernih dan jujur: kamu melihat situasi apa adanya dan berani bilang bulat-bulat, tanpa kejam.', 'Kejujuran berubah jadi ketajaman yang melukai. Tidak semua hal perlu dikoreksi; kadang orang butuh didengar.'],
  [14, 1, ['Logika', 'Otoritas', 'Keputusan adil'], ['Angkuh', 'Dingin', 'Kontrolling'], 'Penilaian yang tajam dan adil, berdasarkan fakta bukan rasa. Cocok untuk urusan hukum, negosiasi, atau keputusan sulit.', 'Logika dipakai untuk membenarkan ego, bukan mencari kebenaran. Hati-hati jadi orang yang selalu merasa paling benar.'],
]

const pentacles: MinorInput[] = [
  [1, 2, ['Peluang nyata', 'Rezeki', 'Awal subur'], ['Peluang lewat', 'Keuangan goyah', 'Tertunda'], 'Bibit emas ditanam: tawaran kerja, proyek, atau sumber penghasilan baru yang konkret. Peluang ini layak dirawat.', 'Peluangnya ada tapi belum digenggam, mungkin karena ragu atau perencanaan keuangan yang belum rapi.'],
  [2, 1, ['Seimbang', 'Bisa atur banyak', 'Fleksibel'], ['Kewalahan', 'Prioritas kacau', 'Terlalu banyak janji'], 'Kamu sedang melempar bola dengan lihai: pekerjaan, uang, dan hidup pribadi bisa berjalan beriringan asal ritmenya dijaga.', 'Terlalu banyak yang dilempar sekaligus sampai ada yang jatuh. Pilih dua prioritas dulu, sisanya nanti.'],
  [3, 2, ['Kolaborasi', 'Keahlian', 'Kerja diakui'], ['Kurang kompak', 'Kualitas kurang', 'Kerja sendiri'], 'Kerja keras dan keahlianmu mulai diakui. Tim yang saling melengkapi membuat hasilnya lebih bagus dari yang dikerjakan sendirian.', 'Ada yang tidak beres dalam kerja sama: pembagian tugas kacau atau hasilnya setengah matang. Komunikasikan ulang.'],
  [4, 1, ['Menabung', 'Aman', 'Kontrol'], ['Pelit', 'Takut kehilangan', 'Serakah'], 'Pegangan yang aman: tabungan, stabilitas, dan rasa terkendali. Kamu memegang erat apa yang sudah susah payah dikumpulkan.', 'Memegang terlalu erat justru bikin tangan kaku. Keamanan penting, tapi jangan sampai peluang baik lewat karena terlalu takut.'],
  [5, -1, ['Kesulitan', 'Merasa dikucilkan', 'Kering'], ['Pulih', 'Bantuan datang', 'Membaik'], 'Musim paceklik: uang tipis, tenaga menipis, dan seperti tidak ada yang peduli. Padahal pintu tempat berlindung ada di dekatmu.', 'Cuaca mulai membaik. Bantuan atau jalan keluar sudah di depan mata; jangan terlalu gengsi untuk menerimanya.'],
  [6, 2, ['Murah hati', 'Seimbang memberi', 'Dukungan'], ['Terikat utang', 'Tak seimbang', 'Bantuan bersyarat'], 'Ada yang memberi dan ada yang menerima dengan lapang. Rezeki berbagi: mungkin kamu yang dibantu, atau kamu yang bisa menolong.', 'Memberi dan menerima tidak lagi seimbang: entah kamu terus berutang budi, atau bantuan datang dengan syarat yang merepotkan.'],
  [7, 1, ['Evaluasi', 'Investasi panjang', 'Sabar'], ['Gelisah', 'Hasil lambat', 'Cepat puas'], 'Panen butuh waktu. Kamu sedang menanam sesuatu jangka panjang; tinjau lagi apakah caranya sudah tepat, lalu sabar sedikit lagi.', 'Hasilnya terasa lambat dan kamu ingin buru-buru menuai. Jangan buang tanaman sebelum waktunya berbuah.'],
  [8, 1, ['Tekun', 'Belajar', 'Keahlian'], ['Perfeksionis', 'Bosan', 'Stagnan'], 'Tekun mengasah keterampilan, satu jahitan demi satu jahitan. Ini kartu orang yang mau belajar dan mengerjakan hal kecil dengan sepenuh hati.', 'Bekerja keras tapi hanya berputar di tempat karena tidak mau belajar hal baru, atau terlalu perfeksionis sampai tidak pernah selesai.'],
  [9, 2, ['Mapan', 'Kemewahan', 'Mandiri'], ['Gaya di luar kantong', 'Tak nyaman', 'Bergantung'], 'Buah dari kerja keras: hidup mapan, nyaman, dan menikmati hasil sendiri. Kamu boleh berbangga, dengan rendah hati.', 'Gaya hidup dipaksakan melebihi isi kantong, atau kamu belum merasa aman meski sudah tercukupi. Cek lagi ukuran cukupmu.'],
  [10, 2, ['Kekayaan', 'Warisan', 'Keluarga sejahtera'], ['Masalah keluarga', 'Keuangan kacau', 'Kepahitan'], 'Kemakmuran yang mengakar: keluarga, warisan, dan fondasi jangka panjang. Rezeki yang ditata baik akan menopang banyak orang.', 'Urusan harta dan keluarga bercampur baur jadi sengketa, atau fondasi keuangan sedang goyah. Rapikan pembukuan dan batas.'],
  [11, 1, ['Peluang belajar', 'Rencana matang', 'Awal karier'], ['Cepat bosan', 'Prokrastinasi', 'Kurang fokus'], 'Datang kabar tentang peluang nyata: kelas, proyek, atau pekerjaan baru. Pelajari dulu dengan tekun sebelum melompat.', 'Banyak rencana tapi eksekusinya kacau, atau cepat bosan di tengah jalan. Kembali ke satu tujuan saja.'],
  [12, 1, ['Kerja keras', 'Konsisten', 'Bisa diandalkan'], ['Kaku', 'Capek', 'Terlalu rutin'], 'Langkah pelan tapi pasti yang bisa diandalkan. Tidak dramatis, tapi hasilnya terasa, dan orang lain mulai percaya sama kamu.', 'Jadwal padat mulai terasa membosankan sampai bikin lelah. Jangan biarkan rutinitas jadi alasan berhenti peduli.'],
  [13, 2, ['Merawat', 'Makmur', 'Praktis & hangat'], ['Kewalahan', 'Lupa diri', 'Mengorbankan segalanya'], 'Tangan yang hangat dan praktis: merawat rumah, mengelola uang, dan memastikan semua orang makan. Kemakmuran tumbuh di sekitarmu.', 'Sibuk mengurus semua orang sampai lupa merawat diri. Waktu untuk diri sendiri bukan kemewahan, itu bagian dari tanggung jawab.'],
  [14, 2, ['Sukses materi', 'Stabil', 'Murah hati'], ['Materialistis', 'Pelit', 'Fokus harta'], 'Puncak kemapanan: usaha yang berbuah, keputusan finansial yang matang, dan sikap murah hati pada yang membutuhkan.', 'Uang jadi ukuran segalanya, atau kamu terlalu takut kehilangan sampai pelit pada diri sendiri dan orang lain.'],
]

export const CARDS: TarotCard[] = [
  ...majors.map(major),
  ...ranks('wands', wands),
  ...ranks('cups', cups),
  ...ranks('swords', swords),
  ...ranks('pentacles', pentacles),
]

export const CARD_BY_ID: Record<string, TarotCard> = Object.fromEntries(CARDS.map((c) => [c.id, c]))

export const SUIT_NAME: Record<Lang, Record<Suit, string>> = {
  en: { major: 'Major Arcana', wands: 'Wands', cups: 'Cups', swords: 'Swords', pentacles: 'Pentacles' },
  id: { major: 'Arcana Besar', wands: 'Tongkat', cups: 'Piala', swords: 'Pedang', pentacles: 'Keping' },
}

/** Nama berkas gambar kartu domain publik (Rider–Waite–Smith, 1909). */
export const cardImage = (id: string) => `/cards/${id}.jpg`
