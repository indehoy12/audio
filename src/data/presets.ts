import { ScriptTemplate, StylePreset, VocalCue, VoiceProfile } from '../types/audio';

const RIAN_STORY_SCRIPT = `Pernah nggak sih, kalian merasa jadi orang kaya setiap tanggal satu, tapi kembali menjadi rakyat biasa tiga hari kemudian?

Kalau pernah, kenalin, ini Rian.

Rian adalah seorang karyawan swasta berusia dua puluh empat tahun. Setiap pagi dia bangun, mandi, berangkat kerja, menghadapi kemacetan, mengerjakan tugas kantor, dan pulang dengan tenaga yang hampir habis.

Ada satu hal yang membuat Rian tetap semangat menjalani hidupnya.

Gajian.

Tepat tanggal satu, pukul delapan pagi, ponselnya berbunyi.

Gaji sebesar lima juta rupiah berhasil masuk ke rekeningnya.

Seketika, wajah Rian berubah.

Rasa lelah selama sebulan seperti menghilang begitu saja.

Hari ini, Rian bukan lagi karyawan biasa.

Hari ini, Rian adalah sultan.

Dia langsung membuka aplikasi pesan makanan dan memesan menu paling mahal yang selama ini cuma berani dia lihat.

Biasanya dia mencari voucher gratis ongkir.

Hari ini?

Ongkir dua puluh ribu pun tidak masalah.

Siangnya, Dimas mengirim pesan.

"Yan, nongkrong malam ini, yuk!"

Tanpa berpikir panjang, Rian langsung menjawab.

"Gas! Hari ini gue yang traktir!"

Malam itu, Rian makan enak, minum kopi mahal, dan mentraktir teman-temannya.

Sebelum pulang, dia sempat membuka aplikasi belanja online.

Ada sepatu diskon lima puluh persen.

Padahal, sepatu lamanya masih bagus.

Tapi menurut Rian, tidak membeli barang diskon adalah sebuah kerugian.

Akhirnya, sepatu itu masuk keranjang.

Disusul jaket baru, earphone, dan beberapa barang yang bahkan dia sendiri tidak tahu kapan akan digunakan.

Hari kedua, Rian mulai membayar kos, listrik, internet, cicilan, dan berbagai tagihan lainnya.

Setiap notifikasi pembayaran membuat senyumnya semakin berkurang.

Namun, dia tetap optimis.

"Tenang, pasti masih banyak."

Sampai akhirnya, tanggal tiga tiba.

Rian membuka aplikasi mobile banking.

Dia terdiam.

Matanya berkedip beberapa kali.

Saldo rekeningnya tinggal dua puluh tujuh ribu lima ratus rupiah.

Rian mencoba menutup aplikasi, kemudian membukanya kembali.

Dia bahkan mematikan dan menyalakan internet.

Berharap ada kesalahan sistem.

Ternyata tidak ada.

Sistemnya baik-baik saja.

Keuangannya yang tidak baik-baik saja.

Rian melihat kalender.

Masih ada dua puluh tujuh hari sebelum gajian berikutnya.

Dia membuka lemari makan.

Di sana hanya ada dua bungkus mi instan dan satu botol kecap.

Rian menarik napas panjang.

"Ternyata menjadi sultan cuma bertahan tiga hari."

Tiba-tiba, ponselnya kembali berbunyi.

Sebuah pesan masuk dari pemilik kos.

"Mas Rian, maaf, uang kos bulan lalu masih kurang seratus ribu, ya."

Rian menatap layar ponselnya.

Kemudian menatap dua bungkus mi instan di depannya.

Sepertinya, bulan ini akan menjadi bulan yang sangat panjang.`;

const NADIA_5SD_STORY_SCRIPT = `Halo teman-teman! Kenalin, namaku Nadia. Aku masih kelas lima SD, dan hari ini aku mau cerita kejadian paling lucu di kelasku minggu ini.

Pagi itu, waktu bel istirahat berbunyi nyaring, semua murid kelas lima B langsung berlari keluar menuju kantin.

Aku dan sahabatku, Dinda, memilih makan bekal di bangku bawah pohon mangga di pinggir lapangan.

Aku sudah senang banget, soalnya pagi tadi Ibu janji membawakan nasi goreng sosis favoritku.

Pas kubuka kotak bekal warna merah muda itu...

Aku langsung terdiam.

Lho? Kok isinya malah tumis buncis dan tempe orek?

Padahal kotak makanku mirip banget dengan punya Ibu, tapi stiker kucing di tutupnya tidak ada!

Dari arah lapangan, tiba-tiba terdengar suara Bagas yang heboh sekali.

"Eh! Siapa yang tukeran kotak makan sama punyaku? Kok di tasku ada nasi goreng sosis pakai gambar bintang?!"

Aku dan Dinda langsung saling pandang, terus tertawa terpingkal-pingkal.

Ternyata, waktu pagi tadi kami berebut menaruh tas di rak belakang kelas, kotak makan kami yang sama-sama merah muda ketukar!

Lucunya lagi, ternyata Bagas juga diam-diam suka banget sama tempe orek buatan ibunya sendiri.

Akhirnya kami duduk bertiga di bawah pohon mangga.

Kami tidak jadi menukar balik seluruh isinya, tapi malah berbagi nasi goreng sosis dan tempe orek bersama-sama.

Kata Bu Guru, hal kecil seperti berbagi bekal itu bikin kelas terasa lebih hangat.

Menurutku benar banget. Gara-gara kotak makan tertukar hari itu, aku jadi punya satu teman akrab baru di kelas lima B!`;

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'puck_jenaka',
    baseVoice: 'Puck',
    gender: 'male',
    name: 'Arga (Puck Santai)',
    character: 'Pria · Santai, Hidup & Relatable',
    description:
      'Suara lelaki penuh ekspresi dengan tempo santai, penekanan komedi yang pas, dan nada akrab seperti teman bercerita.',
    bestFor: 'Cerita Sehari-hari, Monolog Relatable, Fabel Jenaka',
    defaultStyle:
      'Conversational, lively, relatable Indonesian male storyteller with playful comedic timing, expressive pauses, and warm everyday charm',
    sampleText:
      'Pernah nggak sih, kalian merasa jadi sultan setiap tanggal satu, lalu balik jadi rakyat biasa tiga hari kemudian?',
  },
  {
    id: 'zephyr_lembut',
    baseVoice: 'Zephyr',
    gender: 'female',
    name: 'Sari (Zephyr Lembut)',
    character: 'Perempuan · Halus & Menenangkan',
    description:
      'Suara perempuan sangat lembut, tenang, dan teduh—paling nyaman didengar lama untuk dongeng anak atau kisah persahabatan.',
    bestFor: 'Dongeng Anak, Cerita Persahabatan, Narasi Panjang',
    defaultStyle:
      'Soft, soothing, silky Indonesian female storyteller with calm unhurried pacing, warm reassuring timbre, and gentle emotional nuance, very comfortable and pleasant for long listening.',
    sampleText:
      'Sore itu hujan rintik di halaman sekolah, dan aku masih menunggu di dekat gerbang bersama sahabatku sambil berbagi payung.',
  },
  {
    id: 'zephyr_ringan',
    baseVoice: 'Zephyr',
    gender: 'female',
    name: 'Nadia (Zephyr Ringan)',
    character: 'Perempuan · Ringan, Santai & Ceria',
    description:
      'Suara perempuan ringan dan mengalir halus seperti Sari dengan sentuhan cerita santai ala Arga—tidak berat dan nyaman untuk kisah anak 5 SD.',
    bestFor: 'Kisah Anak 5 SD, Cerita Santai, Monolog Sehari-hari',
    defaultStyle:
      'Light, airy, soft and pleasant Indonesian female storyteller voice. Relaxed, cheerful, and conversational with gentle playful timing and smooth unforced cadence, very easy on the ears for school stories. Never heavy, deep, or shrill.',
    sampleText:
      'Pernah nggak sih, waktu masih kelas lima SD, hal sepele di jam istirahat malah jadi cerita paling lucu yang diingat sampai sekarang?',
  },
  {
    id: 'kore_ringan',
    baseVoice: 'Kore',
    gender: 'female',
    name: 'Lina (Kore Ringan)',
    character: 'Perempuan · Jernih, Ringan & Akrab',
    description:
      'Suara perempuan bersih dan ringan dengan intonasi rileks serta senyum halus—jauh dari kesan berat maupun melengking.',
    bestFor: 'Cerita Sekolah, Pengalaman Seru, Audiobook Ringan',
    defaultStyle:
      'Light, clear, breezy Indonesian female storyteller voice with relaxed conversational pacing, soft gentle warmth, and pleasant unforced tone for everyday and school stories. Never heavy, deep, or overly high-pitched.',
    sampleText:
      'Eh, tahu nggak? Pagi itu di kelas lima B, semua teman langsung ketawa gara-gara kotak bekalku tertukar sama punya Bagas.',
  },
  {
    id: 'puck_hangat_ringan',
    baseVoice: 'Puck',
    gender: 'male',
    name: 'Bima (Puck Hangat)',
    character: 'Pria · Ringan, Hangat & Akrab',
    description:
      'Suara lelaki ringan dan ramah yang mengalir santai tanpa nada berat, cocok untuk kisah perjalanan dan cerita sehari-hari.',
    bestFor: 'Cerpen, Kisah Perjalanan, Podcast Cerita',
    defaultStyle:
      'Light, warm, gentle Indonesian male storyteller with friendly unforced conversational pacing, smooth pleasant timbre, and natural pauses. Never heavy, deep, or booming.',
    sampleText:
      'Duduklah sejenak, akan kuceritakan perjalanan paling berkesan yang pernah kualami di pesisir selatan.',
  },
  {
    id: 'puck_tenang',
    baseVoice: 'Puck',
    gender: 'male',
    name: 'Wira (Puck Tenang)',
    character: 'Pria · Ringan & Tenang',
    description:
      'Suara lelaki yang rapi, tenang, dan tetap ringan didengar untuk kisah legenda, sejarah ringan, atau narasi santai.',
    bestFor: 'Legenda, Kisah Sejarah, Narasi Tenang',
    defaultStyle:
      'Calm, light, composed Indonesian male storyteller narrating legends smoothly with clear gentle pacing and pleasant timbre. Never heavy, deep, or gravelly.',
    sampleText:
      'Malam itu, angin pegunungan berembus pelan membawa kisah lama yang hampir dilupakan waktu.',
  },
  {
    id: 'puck_dramatis_ringan',
    baseVoice: 'Puck',
    gender: 'male',
    name: 'Rendra (Puck Ekspresif)',
    character: 'Pria · Ringan & Ekspresif',
    description:
      'Suara lelaki lincah yang membangun rasa penasaran pada cerita misteri ringan atau petualangan tanpa terdengar berat.',
    bestFor: 'Misteri Ringan, Petualangan, Cerita Seru',
    defaultStyle:
      'Light, crisp, engaging Indonesian male storyteller building gentle curiosity and intrigue with expressive pacing and clean pleasant tone. Never heavy, dark, or booming.',
    sampleText:
      'Tepat ketika lampu teras mulai redup, ada suara ketukan pelan yang bikin kami semua langsung menoleh ke pintu.',
  },
  {
    id: 'puck_senja',
    baseVoice: 'Puck',
    gender: 'male',
    name: 'Danu (Puck Lembut)',
    character: 'Pria · Ringan & Menenangkan',
    description:
      'Suara lelaki lembut dengan tempo pelan dan ringan, nyaman menemani dongeng malam atau cerita renungan panjang.',
    bestFor: 'Dongeng Malam, Monolog Senja, Audiobook',
    defaultStyle:
      'Soft, gentle, soothing Indonesian male storyteller with unhurried relaxed pacing and light comforting warmth, easy to listen to for long stories. Never heavy or deep.',
    sampleText:
      'Di bawah langit senja yang mulai meredup, kakek mulai membuka kembali lembaran buku tua di pangkuannya.',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'arga_relatable',
    label: 'Cerita Santai (Gaya Arga)',
    voiceProfileId: 'puck_jenaka',
    stylePrompt:
      'Conversational, lively, relatable Indonesian male storyteller with playful comedic timing, expressive pauses, and warm everyday charm',
    useFlagship: true,
  },
  {
    id: 'sari_lembut',
    label: 'Perempuan Lembut (Gaya Sari)',
    voiceProfileId: 'zephyr_lembut',
    stylePrompt:
      'Soft, soothing, silky Indonesian female storyteller with calm unhurried pacing, warm reassuring timbre, and gentle emotional nuance, very comfortable and pleasant for long listening.',
    useFlagship: true,
  },
  {
    id: 'nadia_ringan',
    label: 'Perempuan Ringan (Sekolah 5 SD)',
    voiceProfileId: 'zephyr_ringan',
    stylePrompt:
      'Light, airy, soft and pleasant Indonesian female storyteller voice. Relaxed, cheerful, and conversational with gentle playful timing and smooth unforced cadence, very easy on the ears for school stories. Never heavy, deep, or shrill.',
    useFlagship: true,
  },
  {
    id: 'lina_ringan',
    label: 'Perempuan Jernih & Ringan',
    voiceProfileId: 'kore_ringan',
    stylePrompt:
      'Light, clear, breezy Indonesian female storyteller voice with relaxed conversational pacing, soft gentle warmth, and pleasant unforced tone for everyday and school stories. Never heavy, deep, or overly high-pitched.',
    useFlagship: true,
  },
  {
    id: 'bima_ringan',
    label: 'Pria Ringan & Hangat',
    voiceProfileId: 'puck_hangat_ringan',
    stylePrompt:
      'Light, warm, gentle Indonesian male storyteller with friendly unforced conversational pacing, smooth pleasant timbre, and natural pauses. Never heavy, deep, or booming.',
    useFlagship: true,
  },
  {
    id: 'wira_tenang',
    label: 'Pria Tenang & Halus',
    voiceProfileId: 'puck_tenang',
    stylePrompt:
      'Calm, light, composed Indonesian male storyteller narrating legends smoothly with clear gentle pacing and pleasant timbre. Never heavy, deep, or gravelly.',
    useFlagship: true,
  },
];

export const VOCAL_CUES: VocalCue[] = [
  {
    token: '<breath>',
    label: 'Napas',
    description: 'Sisipkan jeda tarikan napas alami sebelum bagian penting cerita',
  },
  {
    token: '<laugh>',
    label: 'Tawa',
    description: 'Ekspresi tawa hangat di sela kalimat cerita',
  },
  {
    token: '<gasp>',
    label: 'Tersentak',
    description: 'Reaksi kaget atau terkejut saat momen menegangkan',
  },
  {
    token: '|mhm|',
    label: 'Mhm',
    description: 'Respon menyimak singkat di sela percakapan dua pencerita',
  },
  {
    token: '|yeah|',
    label: 'Yeah',
    description: 'Penegasan akrab di tengah dialog',
  },
];

export const SCRIPT_TEMPLATES: ScriptTemplate[] = [
  {
    id: 'tpl_sultan_tiga_hari',
    title: 'Kisah Rian: Sultan Tiga Hari',
    category: 'Cerita Santai',
    mode: 'single',
    description:
      'Cerita komedi keseharian tentang euforia tanggal gajian hingga kenyataan tanggal tiga, dibawakan dengan gaya santai Arga.',
    singleConfig: {
      voiceProfileId: 'puck_jenaka',
      style:
        'Conversational, lively, relatable Indonesian male storyteller with playful comedic timing, expressive pauses, and warm everyday charm',
      customVoiceDesign: true,
      text: RIAN_STORY_SCRIPT,
    },
  },
  {
    id: 'tpl_nadia_bekal_5sd',
    title: 'Kisah Nadia: Kotak Bekal Tertukar di Kelas 5 SD',
    category: 'Kisah Anak 5 SD',
    mode: 'single',
    description:
      'Cerita seru dan ringan tentang pengalaman anak sekolah kelas 5 SD saat jam istirahat, dibawakan dengan suara lembut Sari.',
    singleConfig: {
      voiceProfileId: 'zephyr_lembut',
      style:
        'Soft, soothing, silky Indonesian female storyteller with calm unhurried pacing, warm reassuring timbre, and gentle emotional nuance, very comfortable and pleasant for long listening.',
      customVoiceDesign: true,
      text: NADIA_5SD_STORY_SCRIPT,
    },
  },
  {
    id: 'tpl_legenda_senja',
    title: 'Legenda Pelaut di Ujung Senja',
    category: 'Kisah Legenda',
    mode: 'single',
    description: 'Narasi cerita rakyat klasik dengan suara lelaki tenang dan ringan.',
    singleConfig: {
      voiceProfileId: 'puck_tenang',
      style:
        'Calm, light, composed Indonesian male storyteller narrating legends smoothly with clear gentle pacing and pleasant timbre. Never heavy, deep, or gravelly.',
      customVoiceDesign: true,
      text: 'Konon, di ujung teluk tempat ombak selatan memecah karang, seorang pelaut tua selalu menyalakan lentera sebelum matahari tenggelam. <breath> Bukan untuk menuntun kapal dagang yang pulang, melainkan untuk mengingatkan setiap anak desa bahwa laut selalu menyimpan janji bagi mereka yang berani menjaga harapan.',
    },
  },
  {
    id: 'tpl_misteri_hutan',
    title: 'Misteri Rumah Kayu di Balik Kabut',
    category: 'Misteri',
    mode: 'single',
    description: 'Pembuka cerita misteri yang membangun rasa penasaran dengan suara lelaki ringan dan ekspresif.',
    singleConfig: {
      voiceProfileId: 'puck_dramatis_ringan',
      style:
        'Light, crisp, engaging Indonesian male storyteller building gentle curiosity and intrigue with expressive pacing and clean pleasant tone. Never heavy, dark, or booming.',
      customVoiceDesign: true,
      text: 'Hujan baru saja reda ketika aku menemukan rumah kayu itu berdiri sendirian di tengah hutan pinus. <breath> Pintu depannya sedikit terbuka, dan dari dalam terdengar detak jam dinding yang berbunyi teratur. <gasp> Padahal, jam itu sudah berhenti berputar tiga puluh tahun yang lalu.',
    },
  },
  {
    id: 'tpl_dialog_arga_nadia',
    title: 'Arga & Sari: Cerita Pulang Sekolah',
    category: 'Dialog Cerita',
    mode: 'dialogue',
    description:
      'Percakapan ringan dan akrab antara Arga dan Sari yang bercerita tentang kejadian seru di kelas 5 SD.',
    dialogueConfig: {
      speakers: [
        {
          id: 'speaker_1',
          name: 'Arga',
          voiceProfileId: 'puck_jenaka',
          style:
            'Conversational, lively, relatable Indonesian male storyteller talking warmly like a friendly older brother',
        },
        {
          id: 'speaker_2',
          name: 'Sari',
          voiceProfileId: 'zephyr_lembut',
          style:
            'Soft, soothing, silky Indonesian female storyteller with calm unhurried pacing, warm reassuring timbre, and gentle emotional nuance, very comfortable and pleasant for long listening.',
        },
      ],
      lines: [
        {
          speakerId: 'speaker_1',
          text: 'Gimana sekolah hari ini, Sari? <breath> Kok senyum-senyum terus dari tadi?',
        },
        {
          speakerId: 'speaker_2',
          text: '<laugh> Kak Arga nggak bakal percaya! Tadi di kelas lima B, kotak bekalku ketukar sama punya Bagas gara-gara sama-sama warna merah muda!',
        },
        {
          speakerId: 'speaker_1',
          text: 'Wah, terus gimana jadinya? Kamu makan apa dong pas istirahat?',
        },
        {
          speakerId: 'speaker_2',
          text: 'Ya kami makan bareng aja di bawah pohon mangga! Ternyata tempe orek buatan ibunya Bagas enak banget, Kak!',
        },
      ],
    },
  },
  {
    id: 'tpl_drama_pohon_mangga',
    title: 'Pohon Mangga Disidang (Narator + 4 Karakter)',
    category: 'Drama Multi-Karakter',
    mode: 'dialogue',
    description:
      'Contoh lengkap format cerita animasi dengan Narator (Arga) dan karakter Dimas, Raka, Mang Ujang, serta Pak RT yang saling menyahut.',
    dialogueConfig: {
      speakers: [
        {
          id: 'speaker_1',
          name: 'Narator',
          voiceProfileId: 'puck_jenaka',
          role: 'narrator',
          style:
            'Conversational, lively, relatable Indonesian male storyteller narrating a neighborhood story with playful comedic timing and expressive pauses',
        },
        {
          id: 'speaker_2',
          name: 'Dimas',
          voiceProfileId: 'puck_jenaka',
          role: 'character',
          style:
            'Energetic, curious, expressive young Indonesian male character reacting spontaneously with bright playful enthusiasm',
        },
        {
          id: 'speaker_3',
          name: 'Raka',
          voiceProfileId: 'puck_tenang',
          role: 'character',
          style:
            'Calm, relaxed, grounded young Indonesian male character speaking casually and honestly to a close friend',
        },
        {
          id: 'speaker_4',
          name: 'Mang Ujang',
          voiceProfileId: 'puck_hangat_ringan',
          baseVoiceOverride: 'Charon',
          genderOverride: 'male',
          role: 'character',
          style:
            'Warm, weathered older Indonesian man speaking gently with neighborhood wisdom and mild concern',
        },
        {
          id: 'speaker_5',
          name: 'Pak RT',
          voiceProfileId: 'puck_dramatis_ringan',
          baseVoiceOverride: 'Fenrir',
          genderOverride: 'male',
          role: 'character',
          style:
            'Clear, composed, friendly authoritative Indonesian neighborhood leader addressing residents calmly',
        },
      ],
      lines: [
        {
          speakerId: 'speaker_1',
          text: 'Badai semalam akhirnya berhenti. <breath> Pagi ini gang RT nol tiga penuh daun berserakan, dan dahan paling panjang dari pohon mangga pos ronda patah menimpa ujung genteng. Jam setengah delapan pagi, kertas pengumuman sudah ditempel di papan pos. Rapat darurat malam ini, agenda: nasib pohon mangga.',
        },
        {
          speakerId: 'speaker_2',
          text: '<gasp> Ka! Pohon mangga kita beneran mau ditebang?!',
        },
        {
          speakerId: 'speaker_3',
          text: 'Belum tentu, Dim. Baru mau dirapatin malam ini.',
        },
        {
          speakerId: 'speaker_2',
          text: 'Kalau ditebang, besok musim mangga kita nggak kebagian rujak gratis lagi! Terus angin adem pos ronda ilang dong!',
        },
        {
          speakerId: 'speaker_3',
          text: 'Jujur, gue juga nggak rela. Itu pohon sudah jadi saksi sejarah gang ini.',
        },
        {
          speakerId: 'speaker_1',
          text: 'Pas mereka masih memandangi dahan yang patah, Mang Ujang lewat sambil menyapu daun basah di depan warungnya.',
        },
        {
          speakerId: 'speaker_4',
          text: 'Wah, bahaya juga kalau angin gede lagi, Dek. Kemarin aja genteng pos sampai pecah tiga biji. Kayaknya banyak warga yang setuju ditebang sekalian.',
        },
        {
          speakerId: 'speaker_2',
          text: 'Jangan dong, Mang! Itu kan tinggal dipangkas aja bagian yang miring!',
        },
        {
          speakerId: 'speaker_1',
          text: 'Jam setengah delapan malam, pos ronda penuh seperti ruang sidang. Pak RT duduk paling depan membawa buku catatan dan pulpen biru.',
        },
        {
          speakerId: 'speaker_5',
          text: 'Baik, bapak-bapak, ibu-ibu, dan anak-anak. Mengingat badai kemarin, kita putuskan malam ini. Pohon mangga ini mau ditebang habis biar aman, atau gimana?',
        },
        {
          speakerId: 'speaker_1',
          text: 'Tangan warga langsung terbelah dua. Hasilnya tetap imbang. <laugh> Dimas dan Raka langsung berdiri di pojok, berasa jadi pengacara gratisan.',
        },
      ],
    },
  },
  {
    id: 'tpl_drama_kelas_5sd',
    title: 'Misteri Bekal Tertukar Kelas 5 SD (Narator Nadia)',
    category: 'Kisah Anak 5 SD',
    mode: 'dialogue',
    description:
      'Cerita sekolah kelas 5 SD dengan Narator suara perempuan ringan (Nadia) ditambah dialog teman kelas dan Bu Rini.',
    dialogueConfig: {
      speakers: [
        {
          id: 'speaker_1',
          name: 'Narator',
          voiceProfileId: 'zephyr_ringan',
          role: 'narrator',
          style:
            'Light, airy, soft and pleasant Indonesian female storyteller voice. Relaxed, cheerful, and conversational with gentle playful timing and smooth unforced cadence, very easy on the ears for school stories. Never heavy, deep, or shrill.',
        },
        {
          id: 'speaker_2',
          name: 'Dinda',
          voiceProfileId: 'kore_ringan',
          role: 'character',
          style:
            'Light, clear, cheerful Indonesian female friend speaking naturally with relaxed conversational warmth',
        },
        {
          id: 'speaker_3',
          name: 'Bagas',
          voiceProfileId: 'puck_jenaka',
          role: 'character',
          style:
            'Energetic, curious, expressive young Indonesian male character reacting spontaneously with bright playful enthusiasm',
        },
        {
          id: 'speaker_4',
          name: 'Bu Rini',
          voiceProfileId: 'zephyr_lembut',
          role: 'character',
          style:
            'Warm, kind, reassuring Indonesian adult female teacher speaking calmly and clearly',
        },
      ],
      lines: [
        {
          speakerId: 'speaker_1',
          text: 'Bel istirahat baru saja berbunyi nyaring di kelas lima B. <breath> Aku langsung lari ke bangku bawah pohon mangga sambil memeluk kotak bekal merah muda kesayanganku. Tapi pas tutupnya kubuka, aku langsung bengong.',
        },
        {
          speakerId: 'speaker_2',
          text: 'Lho, Nad? Kok isinya tumis buncis sama tempe orek? Bukannya tadi pagi kamu bilang dibawain nasi goreng sosis?',
        },
        {
          speakerId: 'speaker_3',
          text: '<gasp> Eh! Siapa yang tukeran kotak makan sama punyaku? Kok di tasku ada nasi goreng sosis pakai stiker kucing?!',
        },
        {
          speakerId: 'speaker_1',
          text: 'Kami bertiga langsung ketawa bareng. <laugh> Ternyata pagi tadi gara-gara berebut rak tas, kotak bekal kami yang sama-sama merah muda ketukar!',
        },
        {
          speakerId: 'speaker_4',
          text: 'Wah, bagus sekali kalian malah saling berbagi. Hal kecil seperti ini yang bikin kelas kita selalu terasa hangat.',
        },
      ],
    },
  },
  {
    id: 'tpl_dialog_api_unggun',
    title: 'Cerita Dua Pengembara di Tepi Api Unggun',
    category: 'Dialog Cerita',
    mode: 'dialogue',
    description: 'Percakapan santai dua pria yang saling bertukar kisah perjalanan di malam hari.',
    dialogueConfig: {
      speakers: [
        {
          id: 'speaker_1',
          name: 'Bima',
          voiceProfileId: 'puck_hangat_ringan',
          role: 'character',
          style:
            'Light, warm, gentle Indonesian male storyteller with friendly unforced conversational pacing, smooth pleasant timbre, and natural pauses. Never heavy, deep, or booming.',
        },
        {
          id: 'speaker_2',
          name: 'Wira',
          voiceProfileId: 'puck_tenang',
          role: 'character',
          style:
            'Calm, light, composed Indonesian male storyteller narrating legends smoothly with clear gentle pacing and pleasant timbre. Never heavy, deep, or gravelly.',
        },
      ],
      lines: [
        {
          speakerId: 'speaker_1',
          text: 'Kau tahu, Wira? <breath> Sepanjang perjalanan menyeberangi lembah tadi, aku merasa seperti berjalan di dalam lukisan kuno.',
        },
        {
          speakerId: 'speaker_2',
          text: '|mhm| Lembah itu memang jarang dilewati orang. Ayahku dulu sering bercerita tentang kabut perak yang turun setiap menjelang tengah malam di sana.',
        },
        {
          speakerId: 'speaker_1',
          text: '<laugh> Untung kita sudah menyalakan api unggun sebelum gelap turun. Rasanya malam ini akan panjang dengan banyak cerita.',
        },
      ],
    },
  },
  {
    id: 'tpl_naya_pagi_kelas5',
    title: 'Pagi Seru di Kelas Lima',
    category: 'Dunia Naya',
    mode: 'dialogue',
    description:
      'Adegan pembuka Naya, Aurel, Raka, Nino, Bu Ratih, dan Bu Siti dengan suasana sekolah & keluarga hangat.',
    dialogueConfig: {
      speakers: [
        {
          id: 'speaker_1',
          name: 'Narator',
          voiceProfileId: 'puck_tenang',
          genderOverride: 'male',
          role: 'narrator',
          style:
            'Balanced medium-low Indonesian male storyteller with a calm, steady, warm natural voice for slice-of-life elementary school and family stories. Composed and engaging with smooth clear articulation and unhurried pacing. Never overly heavy, deep, booming, or goofy.',
        },
        {
          id: 'speaker_2',
          name: 'Naya',
          voiceProfileId: 'zephyr_ringan',
          role: 'character',
          style:
            'Indonesian elementary school girl, 11 years old, bright spontaneous expressive light voice, cheerful curious slightly clumsy yet responsible lead character, lively natural cadence',
        },
        {
          id: 'speaker_3',
          name: 'Aurel',
          voiceProfileId: 'zephyr_lembut',
          role: 'character',
          style:
            'Indonesian elementary school girl, 11 years old, soft clear orderly voice, smart creative caring and calm best friend, gentle neat articulation',
        },
        {
          id: 'speaker_4',
          name: 'Raka',
          voiceProfileId: 'puck_jenaka',
          role: 'character',
          style:
            'Indonesian elementary school boy, 11 years old, relaxed slightly nasal playful humorous voice, clever mischievous yet dependable friend, breezy comedic timing',
        },
        {
          id: 'speaker_5',
          name: 'Bu Ratih',
          voiceProfileId: 'kore_ringan',
          role: 'character',
          style:
            'Indonesian female elementary school teacher, 32 years old, friendly calm authoritative voice, patient wise disciplined homeroom teacher, clear pleasant pacing',
        },
        {
          id: 'speaker_6',
          name: 'Pak Joko',
          voiceProfileId: 'puck_tenang',
          baseVoiceOverride: 'Charon',
          genderOverride: 'male',
          role: 'character',
          style:
            'Indonesian school security guard, 48 years old, slightly deep relaxed familiar voice, humorous attentive kindly uncle tone, warm natural chuckle',
        },
      ],
      lines: [
        {
          speakerId: 'speaker_1',
          text: 'Pagi itu di halaman sekolah, Naya sudah berlari sambil menenteng tas gambar yang resletingnya setengah terbuka.',
        },
        {
          speakerId: 'speaker_2',
          text: 'Aurel! Tunggu dulu, kok pensil penghapusku malah jadi ada dua di tas?',
        },
        {
          speakerId: 'speaker_3',
          text: 'Coba kita urutkan pelan-pelan ya, Nay. Tadi terakhir kamu buka tas di mana?',
        },
        {
          speakerId: 'speaker_4',
          text: 'Santai aja, Nay. Soal cari alasan masuk akal atau trik rapi, aku ahlinya!',
        },
        {
          speakerId: 'speaker_5',
          text: 'Anak-anak, sebelum pelajaran dimulai, mari kita cek lagi jadwal piket kelas lima hari ini.',
        },
        {
          speakerId: 'speaker_6',
          text: 'Hati-hati nyebrangnya ya, Nak. Kalau sepeda rodanya kempes, bawa saja ke dekat pos.',
        },
      ],
    },
  },
  {
    id: 'tpl_naya_rumah_nenek',
    title: 'Kejutan Rumah Nenek (Season 2)',
    category: 'Dunia Naya',
    mode: 'dialogue',
    description:
      'Interaksi hangat keluarga Naya (Nino, Ibu, Ayah) bersama karakter Season 2 (Kak Dinda, Nenek, Kakek, Bu Maya).',
    dialogueConfig: {
      speakers: [
        {
          id: 'speaker_1',
          name: 'Narator',
          voiceProfileId: 'puck_tenang',
          genderOverride: 'male',
          role: 'narrator',
          style:
            'Balanced medium-low Indonesian male storyteller with a calm, steady, warm natural voice for slice-of-life elementary school and family stories. Composed and engaging with smooth clear articulation and unhurried pacing. Never overly heavy, deep, booming, or goofy.',
        },
        {
          id: 'speaker_2',
          name: 'Naya',
          voiceProfileId: 'zephyr_ringan',
          role: 'character',
          style:
            'Indonesian elementary school girl, 11 years old, bright spontaneous expressive light voice, cheerful curious slightly clumsy yet responsible lead character, lively natural cadence',
        },
        {
          id: 'speaker_3',
          name: 'Nino',
          voiceProfileId: 'puck_jenaka',
          role: 'character',
          style:
            'Cute Indonesian kindergarten boy, 5 years old, very light high-pitched playful innocent toddler voice, cheeky clever little brother, bright bouncy child cadence',
        },
        {
          id: 'speaker_4',
          name: 'Ibu',
          voiceProfileId: 'zephyr_lembut',
          role: 'character',
          style:
            'Indonesian mother, 35 years old, warm loving soft maternal voice, patient and gently firm when needed, natural comforting family tone',
        },
        {
          id: 'speaker_5',
          name: 'Ayah',
          voiceProfileId: 'puck_tenang',
          baseVoiceOverride: 'Charon',
          genderOverride: 'male',
          role: 'character',
          style:
            'Indonesian father, 38 years old, relaxed warm medium-low voice, humorous patient responsible dad, easygoing friendly tone without being booming',
        },
        {
          id: 'speaker_6',
          name: 'Nenek',
          voiceProfileId: 'zephyr_lembut',
          role: 'character',
          style:
            'Elderly Indonesian grandmother, 63 years old, slow soft warm affectionate voice, wise loving elder, gentle soothing storytelling tempo',
        },
        {
          id: 'speaker_7',
          name: 'Kakek',
          voiceProfileId: 'puck_tenang',
          baseVoiceOverride: 'Charon',
          genderOverride: 'male',
          role: 'character',
          style:
            'Elderly Indonesian grandfather, 67 years old, low gently raspy natural warm voice, humorous storyteller elder, relaxed affectionate twinkle',
        },
      ],
      lines: [
        {
          speakerId: 'speaker_1',
          text: 'Liburan akhir semester tiba, dan keluarga Naya berkunjung ke rumah Nenek dan Kakek di desa yang sejuk.',
        },
        {
          speakerId: 'speaker_3',
          text: 'Kak Naya, kalau aku ikut beresin mainan, boleh minta susu cokelat nggak?',
        },
        {
          speakerId: 'speaker_4',
          text: 'Naya, sebelum main sama Nino, tas sekolah dan buku PR-nya ditaruh yang rapi dulu, ya.',
        },
        {
          speakerId: 'speaker_5',
          text: 'Wah, kalau sudah ada dua jagoan rumah yang kerja sama, beresin halaman pasti cepat.',
        },
        {
          speakerId: 'speaker_6',
          text: 'Duduk sebentar di teras, Nak. Nenek masih punya cerita lama waktu ibumu masih kecil.',
        },
        {
          speakerId: 'speaker_7',
          text: 'Heh, zaman kakek dulu sepeda belum ada lampu LED, jalannya ditemani cahaya kunang-kunang.',
        },
        {
          speakerId: 'speaker_2',
          text: 'Wah, seru banget! Nanti malam aku mau catat semua ceritanya buat tugas sekolah!',
        },
      ],
    },
  },
  {
    id: 'tpl_srt_tim_inti',
    title: 'Koordinasi Tim Si Hoodie Merah',
    category: 'SRT Kacaurus',
    mode: 'dialogue',
    description:
      'Adegan pembuka karakter inti Kacaurus V8.0: Si Hoodie Merah, Pak Arman, Sari, Naya, Dito, dan Bu Mira.',
    dialogueConfig: {
      speakers: [
        {
          id: 'speaker_1',
          name: 'Narator',
          voiceProfileId: 'puck_tenang',
          genderOverride: 'male',
          role: 'narrator',
          style:
            'Balanced medium-low Indonesian male storyteller with a calm, steady, warm natural voice for animated event, community, and workplace stories. Smooth clear articulation and unhurried pacing. Never overly heavy, deep, booming, or goofy.',
        },
        {
          id: 'speaker_2',
          name: 'Si Hoodie Merah',
          voiceProfileId: 'puck_dramatis_ringan',
          baseVoiceOverride: 'Fenrir',
          genderOverride: 'male',
          role: 'character',
          style:
            'Clear confident approachable young-adult Indonesian male problem solver, crisp helpful lead energy, moderate-bright tone (never overly aggressive).',
        },
        {
          id: 'speaker_3',
          name: 'Pak Arman',
          voiceProfileId: 'puck_dramatis_ringan',
          baseVoiceOverride: 'Fenrir',
          genderOverride: 'male',
          role: 'character',
          style:
            'Firm thorough Indonesian male contractor, 43 years old, grounded decisive authoritative tone.',
        },
        {
          id: 'speaker_4',
          name: 'Sari',
          voiceProfileId: 'zephyr_ringan',
          role: 'character',
          style:
            'Bright agile creative young Indonesian female photographer, 27 years old, light expressive natural tone.',
        },
        {
          id: 'speaker_5',
          name: 'Naya',
          voiceProfileId: 'kore_ringan',
          role: 'character',
          style:
            'Crisp articulate confident Indonesian female wedding planner, 26 years old, brisk organized professional coordinator voice with clear mid-range tone. Distinct from soft shy younger girls.',
        },
        {
          id: 'speaker_6',
          name: 'Dito',
          voiceProfileId: 'puck_jenaka',
          baseVoiceOverride: 'Fenrir',
          genderOverride: 'male',
          role: 'character',
          style:
            'Witty confident expressive Indonesian male MC and entertainer, 29 years old, projecting lively charismatic host voice.',
        },
      ],
      lines: [
        {
          speakerId: 'speaker_1',
          text: 'Pagi itu di area acara SRT Studio, seluruh tim inti sudah sibuk bersiap sebelum tamu pertama tiba.',
        },
        {
          speakerId: 'speaker_2',
          text: 'Tenang, setiap kendala teknis pasti ada jalan keluarnya. Mari kita cek satu per satu!',
        },
        {
          speakerId: 'speaker_3',
          text: 'Rangka tenda dan jalur listrik utama sudah aman, tinggal uji lampu panggung sekali lagi.',
        },
        {
          speakerId: 'speaker_4',
          text: 'Siap, saya sudah ambil posisi kamera di sisi kiri supaya momen pembukaan tertangkap semua.',
        },
        {
          speakerId: 'speaker_5',
          text: 'Daftar tamu VIP juga sudah rapi, tinggal menunggu aba-aba dari Dito di belakang panggung.',
        },
        {
          speakerId: 'speaker_6',
          text: 'Selamat datang semuanya! Hari ini acaranya bakal seru dan penuh kejutan!',
        },
      ],
    },
  },
  {
    id: 'tpl_srt_resepsi',
    title: 'Balik Layar Resepsi & Event',
    category: 'SRT Kacaurus',
    mode: 'dialogue',
    description:
      'Kolaborasi NPC Pernikahan, Event & Seminar, serta Lansia: Aisyah, Arif, Kris, Rina, dan Nabila.',
    dialogueConfig: {
      speakers: [
        {
          id: 'speaker_1',
          name: 'Narator',
          voiceProfileId: 'puck_tenang',
          genderOverride: 'male',
          role: 'narrator',
          style:
            'Balanced medium-low Indonesian male storyteller with a calm, steady, warm natural voice for animated event, community, and workplace stories. Smooth clear articulation and unhurried pacing. Never overly heavy, deep, booming, or goofy.',
        },
        {
          id: 'speaker_2',
          name: 'Aisyah',
          voiceProfileId: 'zephyr_lembut',
          role: 'character',
          style:
            'Indonesian female character, 26 tahun old, role: Pengantin wanita. Traits: pemalu tetapi peduli. Physical rhythm: tenang. Natural conversational Indonesian acting.',
        },
        {
          id: 'speaker_3',
          name: 'Arif',
          voiceProfileId: 'puck_jenaka',
          role: 'character',
          style:
            'Indonesian male character, 29 tahun old, role: Pengantin pria. Traits: santai dan humoris. Physical rhythm: terukur. Natural conversational Indonesian acting.',
        },
        {
          id: 'speaker_4',
          name: 'Kris',
          voiceProfileId: 'puck_tenang',
          baseVoiceOverride: 'Charon',
          genderOverride: 'male',
          role: 'character',
          style:
            'Indonesian male character, 56 tahun old, role: MC event. Traits: teliti dan disiplin. Physical rhythm: sigap. Natural conversational Indonesian acting, warm grounded slightly low tone without being booming.',
        },
        {
          id: 'speaker_5',
          name: 'Nabila',
          voiceProfileId: 'zephyr_lembut',
          role: 'character',
          style:
            'Indonesian female character, senior 77 tahun old, role: Nenek tamu. Traits: ceria dan ekspresif. Physical rhythm: terukur. Natural conversational Indonesian acting.',
        },
      ],
      lines: [
        {
          speakerId: 'speaker_1',
          text: 'Di ruang rias belakang gedung, suasana hangat keluarga menyatu dengan kesibukan panitia resepsi.',
        },
        {
          speakerId: 'speaker_2',
          text: 'Terima kasih banyak ya sudah membantu menyiapkan semuanya dengan begitu rapi.',
        },
        {
          speakerId: 'speaker_3',
          text: 'Yang penting hari ini kita santai saja, nanti kalau grogi tinggal lihat senyum tamu di depan.',
        },
        {
          speakerId: 'speaker_4',
          text: 'Baik, lima menit lagi pintu utama kita buka dan musik pembuka segera dimulai.',
        },
        {
          speakerId: 'speaker_5',
          text: 'Senang sekali melihat cucu dan seluruh keluarga berkumpul sehat dan penuh tawa hari ini.',
        },
      ],
    },
  },
];
