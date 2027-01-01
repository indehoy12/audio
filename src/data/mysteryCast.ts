import { StorytellerVoiceKey, VoiceGender, VoiceId } from '../types/audio';

export type CastCategory =
  | 'narrator'
  | 'main'
  | 'student'
  | 'staff'
  | 'family';

export interface CharacterProfile {
  no: number; // 0 for Narator, 1..30 for series cast
  name: string;
  assetId?: string;
  aliases?: string[];
  ageRange: string;
  traits: string;
  weakness?: string;
  voiceCharacteristics: string;
  intonation?: string;
  category: CastCategory;
  gender: VoiceGender;
  baseVoice: VoiceId;
  mappedProfileId: StorytellerVoiceKey;
  /** True when baseVoice should override mappedProfileId's default voice */
  useBaseOverride: boolean;
  stylePrompt: string;
  sampleLine: string;
}

export const MYSTERY_CAST: CharacterProfile[] = [
  {
    no: 0,
    name: 'Narator',
    aliases: ['narrator', 'pencerita', 'pengisi suara', 'vo', 'voice over'],
    ageRange: 'Dewasa Muda',
    traits: 'Tenang, mantap, hangat, membangun rasa penasaran tanpa terlalu berat',
    voiceCharacteristics:
      'Pria suara sedang & tenang (Puck), lebih mantap dari Arga namun tidak terlalu berat',
    category: 'narrator',
    gender: 'male',
    baseVoice: 'Puck',
    mappedProfileId: 'puck_tenang',
    useBaseOverride: false,
    stylePrompt:
      'Balanced medium-low Indonesian male storyteller with a calm, steady, warm natural voice for school mystery stories. More composed and grounded than a playful comedian, with smooth clear articulation and unhurried pacing. Never overly heavy, deep, booming, or gravelly.',
    sampleLine:
      'Sore itu bel pulang sekolah baru saja berbunyi, tapi pintu loker nomor tujuh tiba-tiba terbuka sendiri.',
  },

  // 1. Karakter Utama (3)
  {
    no: 1,
    name: 'Bimo Pradana',
    aliases: ['bimo', 'mo'],
    ageRange: '13–15 th',
    traits: 'Cerdas, tenang, observatif, logis',
    weakness: 'Terkadang terlalu yakin dengan teorinya',
    voiceCharacteristics: 'Remaja laki-laki, jernih, agak rendah dan tenang',
    intonation: 'Terukur, tegas ketika menemukan petunjuk',
    category: 'main',
    gender: 'male',
    baseVoice: 'Charon',
    mappedProfileId: 'puck_tenang',
    useBaseOverride: true,
    stylePrompt:
      'Indonesian teenage boy, 13-15, clear calm slightly low youthful voice, smart, observant, logical, measured pacing, firm when spotting a clue. Smooth and natural, never overly heavy or booming adult.',
    sampleLine: 'Tunggu. Ada satu hal yang belum kita periksa.',
  },
  {
    no: 2,
    name: 'Lani Kirana Putri',
    aliases: ['lani', 'lani kirana'],
    ageRange: '13–15 th',
    traits: 'Cerdas, kritis, berani, empatik',
    weakness: 'Terlalu melindungi teman',
    voiceCharacteristics: 'Remaja perempuan, cerah dan hangat',
    intonation: 'Luwes, penuh rasa ingin tahu, tetapi tetap tegas',
    category: 'main',
    gender: 'female',
    baseVoice: 'Kore',
    mappedProfileId: 'kore_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian teenage girl, 13-15, bright warm clear voice, smart, critical, brave and empathetic, natural curious intonation while remaining firm',
    sampleLine: 'Mo, coba lihat dari sisi yang lain.',
  },
  {
    no: 3,
    name: 'Dito Ramadhan',
    aliases: ['dito'],
    ageRange: '13–15 th',
    traits: 'Kocak, spontan, ceria, setia, suka makan',
    weakness: 'Mudah terdistraksi',
    voiceCharacteristics: 'Remaja laki-laki, ringan, agak tinggi',
    intonation: 'Ekspresif, agak cepat, dengan jeda komedi',
    category: 'main',
    gender: 'male',
    baseVoice: 'Puck',
    mappedProfileId: 'puck_jenaka',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian teenage boy, 13-15, light slightly high cheerful voice, funny, spontaneous, loyal food-lover, expressive slightly quick pacing with comedic pauses',
    sampleLine: 'Kalau ini misteri, kenapa aku yang lapar?',
  },

  // 2. Karakter Siswa Pendukung (9)
  {
    no: 4,
    name: 'Raka Mahendra',
    aliases: ['raka'],
    ageRange: '14–16 th',
    traits: 'Aktif, kompetitif, berani',
    voiceCharacteristics: 'Mantap, energik',
    category: 'student',
    gender: 'male',
    baseVoice: 'Fenrir',
    mappedProfileId: 'puck_dramatis_ringan',
    useBaseOverride: true,
    stylePrompt:
      'Indonesian teenage boy, 14-16, steady energetic confident voice, active, competitive, brave, brisk enthusiastic delivery',
    sampleLine: 'Ayo cepat, sebelum tim lain nemuin petunjuknya duluan!',
  },
  {
    no: 5,
    name: 'Fajar Wicaksana',
    aliases: ['fajar'],
    ageRange: '14–16 th',
    traits: 'Analitis, ambisius, skeptis',
    voiceCharacteristics: 'Tenang, tajam, jelas',
    category: 'student',
    gender: 'male',
    baseVoice: 'Charon',
    mappedProfileId: 'puck_tenang',
    useBaseOverride: true,
    stylePrompt:
      'Indonesian teenage boy, 14-16, calm sharp clear youthful voice, analytical, ambitious, skeptical, articulate measured pacing. Never overly heavy, gravelly, or booming.',
    sampleLine: 'Teori tanpa bukti kuat itu cuma kebetulan yang kebetulan rapi.',
  },
  {
    no: 6,
    name: 'Adit Nugraha',
    aliases: ['adit'],
    ageRange: '13–15 th',
    traits: 'Kreatif, penasaran',
    voiceCharacteristics: 'Segar, antusias',
    category: 'student',
    gender: 'male',
    baseVoice: 'Puck',
    mappedProfileId: 'puck_hangat_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian teenage boy, 13-15, fresh enthusiastic bright voice, creative, curious, eager conversational pacing',
    sampleLine: 'Eh, gimana kalau kode di kertas ini ternyata gambar peta lantai dua?',
  },
  {
    no: 7,
    name: 'Naufal Alfarizi',
    aliases: ['naufal'],
    ageRange: '13–15 th',
    traits: 'Teliti, hemat, disiplin',
    voiceCharacteristics: 'Lembut, terukur',
    category: 'student',
    gender: 'male',
    baseVoice: 'Charon',
    mappedProfileId: 'puck_senja',
    useBaseOverride: true,
    stylePrompt:
      'Indonesian teenage boy, 13-15, soft measured calm youthful voice, meticulous, thrifty, disciplined, neat unhurried phrasing. Never heavy or booming.',
    sampleLine: 'Aku sudah catat jam keluar masuk perpustakaan sejak kemarin sore.',
  },
  {
    no: 8,
    name: 'Nisa Azzahra',
    aliases: ['nisa'],
    ageRange: '13–15 th',
    traits: 'Pendiam, cermat, misterius',
    voiceCharacteristics: 'Lembut, agak rendah',
    category: 'student',
    gender: 'female',
    baseVoice: 'Kore',
    mappedProfileId: 'kore_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian teenage girl, 13-15, soft slightly low quiet voice, observant, careful, subtle mysterious calm poise',
    sampleLine: 'Kalau kalian benar-benar mau tahu, jangan lihat yang di depan mata.',
  },
  {
    no: 9,
    name: 'Mira Anggraini',
    aliases: ['mira'],
    ageRange: '14–16 th',
    traits: 'Tegas, disiplin, adil',
    voiceCharacteristics: 'Mantap dan lugas',
    category: 'student',
    gender: 'female',
    baseVoice: 'Kore',
    mappedProfileId: 'kore_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian teenage girl, 14-16, firm direct clear voice, disciplined, fair, composed student council leader tone',
    sampleLine: 'Semua tetap mengikuti aturan. Kita periksa sama-sama dengan adil.',
  },
  {
    no: 10,
    name: 'Tari Sekar Ayuningtyas',
    aliases: ['tari', 'tari sekar'],
    ageRange: '13–15 th',
    traits: 'Artistik, imajinatif',
    voiceCharacteristics: 'Ceria dan ekspresif',
    category: 'student',
    gender: 'female',
    baseVoice: 'Zephyr',
    mappedProfileId: 'zephyr_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian teenage girl, 13-15, cheerful expressive bright light voice, artistic, imaginative, lively melodic tone',
    sampleLine: 'Lihat deh goresan cat birunya, ini mirip sekali sama lukisan di aula!',
  },
  {
    no: 11,
    name: 'Ayu Maharani',
    aliases: ['ayu'],
    ageRange: '13–15 th',
    traits: 'Ramah, sabar, empatik',
    voiceCharacteristics: 'Lembut dan hangat',
    category: 'student',
    gender: 'female',
    baseVoice: 'Zephyr',
    mappedProfileId: 'zephyr_lembut',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian teenage girl, 13-15, soft warm gentle voice, friendly, patient, empathetic, soothing pleasant delivery',
    sampleLine: 'Nggak apa-apa kok, pelan-pelan saja ceritanya. Kami dengerin.',
  },
  {
    no: 12,
    name: 'Salsa Nuraini',
    aliases: ['salsa'],
    ageRange: '14–16 th',
    traits: 'Teliti, kritis, jenaka',
    voiceCharacteristics: 'Jernih, artikulasi rapi',
    category: 'student',
    gender: 'female',
    baseVoice: 'Kore',
    mappedProfileId: 'kore_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian teenage girl, 14-16, crisp clear voice with neat articulation, observant, sharp-witted, lightly humorous',
    sampleLine: 'Menurut catatan yang rapi ini, alasan Dito tadi kurang masuk akal, nih.',
  },

  // 3. Guru dan Staf Sekolah (12)
  {
    no: 13,
    name: 'Pak Arif Wijaya',
    aliases: ['pak arif', 'arif'],
    ageRange: '26–28 th',
    traits: 'Kreatif, reflektif',
    voiceCharacteristics: 'Tenang dan hangat',
    category: 'staff',
    gender: 'male',
    baseVoice: 'Puck',
    mappedProfileId: 'puck_hangat_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Young Indonesian male teacher, 26-28, calm warm thoughtful voice, creative, reflective, friendly unforced conversational tone',
    sampleLine: 'Setiap pertanyaan yang baik biasanya berawal dari hal kecil yang sering kita lewatkan.',
  },
  {
    no: 14,
    name: 'Pak Budi Santoso',
    aliases: ['pak budi', 'budi'],
    ageRange: '43–45 th',
    traits: 'Teratur, formal, adil',
    voiceCharacteristics: 'Agak rendah, terukur',
    category: 'staff',
    gender: 'male',
    baseVoice: 'Charon',
    mappedProfileId: 'puck_tenang',
    useBaseOverride: true,
    stylePrompt:
      'Indonesian male teacher, 43-45, slightly low measured formal voice, orderly, fair, calm respectful authority',
    sampleLine: 'Silakan duduk tertib. Jelaskan kejadiannya dari awal secara berurutan.',
  },
  {
    no: 15,
    name: 'Pak Damar Setiawan',
    aliases: ['pak damar', 'damar'],
    ageRange: '39–41 th',
    traits: 'Praktis, sabar, pekerja keras',
    voiceCharacteristics: 'Rendah, santai',
    category: 'staff',
    gender: 'male',
    baseVoice: 'Charon',
    mappedProfileId: 'puck_hangat_ringan',
    useBaseOverride: true,
    stylePrompt:
      'Indonesian man, 39-41, low relaxed grounded voice, practical, patient, hardworking, warm down-to-earth pacing',
    sampleLine: 'Kunci gudang itu nggak pernah saya tinggalkan, kecuali pas hujan deras kemarin.',
  },
  {
    no: 16,
    name: 'Pak Rizal Hidayat',
    aliases: ['pak rizal', 'rizal'],
    ageRange: '31–33 th',
    traits: 'Sportif, disiplin',
    voiceCharacteristics: 'Enerjik, bersemangat',
    category: 'staff',
    gender: 'male',
    baseVoice: 'Fenrir',
    mappedProfileId: 'puck_dramatis_ringan',
    useBaseOverride: true,
    stylePrompt:
      'Indonesian male sports teacher, 31-33, energetic spirited clear voice, athletic, disciplined, motivating upbeat tone',
    sampleLine: 'Bagus! Semangat boleh tinggi, tapi fokus dan disiplin tetap nomor satu!',
  },
  {
    no: 17,
    name: 'Pak Hendra Saputra',
    aliases: ['pak hendra', 'hendra'],
    ageRange: '48–50 th',
    traits: 'Bijaksana, berwibawa',
    voiceCharacteristics: 'Rendah, mantap',
    category: 'staff',
    gender: 'male',
    baseVoice: 'Fenrir',
    mappedProfileId: 'puck_tenang',
    useBaseOverride: true,
    stylePrompt:
      'Mature Indonesian male principal or senior teacher, 48-50, low steady authoritative voice, wise, dignified, calm composed delivery',
    sampleLine: 'Kejujuran jauh lebih berharga daripada sekadar menang cepat.',
  },
  {
    no: 18,
    name: 'Bu Sari Puspitasari',
    aliases: ['bu sari', 'bu sari puspitasari'],
    ageRange: '26–28 th',
    traits: 'Tenang, cermat, sabar',
    voiceCharacteristics: 'Lembut, agak lambat',
    category: 'staff',
    gender: 'female',
    baseVoice: 'Zephyr',
    mappedProfileId: 'zephyr_lembut',
    useBaseOverride: false,
    stylePrompt:
      'Young Indonesian female teacher, 26-28, soft calm unhurried voice, careful, patient, soothing gentle phrasing',
    sampleLine: 'Coba tarik napas dulu, ya. Nggak perlu terburu-buru menjelaskan.',
  },
  {
    no: 19,
    name: 'Bu Maya Larasati',
    aliases: ['bu maya', 'maya'],
    ageRange: '26–28 th',
    traits: 'Artistik, kreatif',
    voiceCharacteristics: 'Cerah, ekspresif',
    category: 'staff',
    gender: 'female',
    baseVoice: 'Zephyr',
    mappedProfileId: 'zephyr_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Young Indonesian female art teacher, 26-28, bright expressive cheerful voice, artistic, creative, warm inspiring energy',
    sampleLine: 'Wah, warna dan sudut pandangnya menarik sekali! Siapa yang menggambar ini?',
  },
  {
    no: 20,
    name: 'Bu Dewi Rahmawati',
    aliases: ['bu dewi', 'dewi'],
    ageRange: '34–36 th',
    traits: 'Tegas, hangat, adil',
    voiceCharacteristics: 'Jelas, tegas tanpa galak',
    category: 'staff',
    gender: 'female',
    baseVoice: 'Kore',
    mappedProfileId: 'kore_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian female teacher, 34-36, clear warm firm voice without harshness, fair, trustworthy, composed articulation',
    sampleLine: 'Ibu percaya kalian bisa menyelesaikannya tanpa saling menyalahkan.',
  },
  {
    no: 21,
    name: 'Bu Wati Kurniasih',
    aliases: ['bu wati', 'wati'],
    ageRange: '26–28 th',
    traits: 'Ramah, humoris',
    voiceCharacteristics: 'Hangat, natural',
    category: 'staff',
    gender: 'female',
    baseVoice: 'Zephyr',
    mappedProfileId: 'zephyr_lembut',
    useBaseOverride: false,
    stylePrompt:
      'Young Indonesian female teacher, 26-28, warm natural friendly voice, lightly humorous, approachable conversational cadence',
    sampleLine: 'Lho, kok mukanya serius banget? Seperti habis mecahin teka-teki nasional saja.',
  },
  {
    no: 22,
    name: 'Pak Harun Firmansyah',
    assetId: 'pak_guru',
    aliases: ['pak harun', 'harun', 'pak_guru', 'pak guru'],
    ageRange: '52–54 th',
    traits: 'Bijak, berpengalaman',
    voiceCharacteristics: 'Rendah, bersahabat',
    category: 'staff',
    gender: 'male',
    baseVoice: 'Charon',
    mappedProfileId: 'puck_tenang',
    useBaseOverride: true,
    stylePrompt:
      'Senior Indonesian male teacher, 52-54, low warm friendly voice, wise, experienced, comforting grandfatherly mentor tone',
    sampleLine: 'Selama Bapak mengajar di sini, ruang arsip itu selalu menyimpan cerita menarik.',
  },
  {
    no: 23,
    name: 'Bu Anisa Permatasari',
    assetId: 'bu_dokter',
    aliases: ['bu anisa', 'anisa', 'bu_dokter', 'bu dokter'],
    ageRange: '30–32 th',
    traits: 'Profesional, peduli',
    voiceCharacteristics: 'Jernih, menenangkan',
    category: 'staff',
    gender: 'female',
    baseVoice: 'Kore',
    mappedProfileId: 'kore_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian female doctor or health staff, 30-32, clear reassuring calm voice, professional, caring, gentle steady tone',
    sampleLine: 'Tenang, nggak ada luka serius. Duduk sebentar dan minum air hangat dulu, ya.',
  },
  {
    no: 24,
    name: 'Rani Melati (Mbak Koki)',
    aliases: ['rani', 'rani melati', 'mbak koki', 'koki', 'mbak rani'],
    ageRange: '25–27 th',
    traits: 'Lincah, rajin, humoris',
    voiceCharacteristics: 'Ceria, responsif',
    category: 'staff',
    gender: 'female',
    baseVoice: 'Zephyr',
    mappedProfileId: 'zephyr_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Young Indonesian woman working at the school canteen, 25-27, lively cheerful responsive voice, nimble, hardworking, playful humor',
    sampleLine: 'Nah, kalau Dito sudah mampir ke kantin, berarti misterinya lagi istirahat makan siang!',
  },

  // 4. Keluarga dan Warga (6)
  {
    no: 25,
    name: 'Ibu Rina Kartikasari',
    aliases: ['ibu rina', 'bu rina', 'rina', 'ibu'],
    ageRange: '38–40 th',
    traits: 'Penyayang, realistis',
    voiceCharacteristics: 'Hangat dan keibuan',
    category: 'family',
    gender: 'female',
    baseVoice: 'Zephyr',
    mappedProfileId: 'zephyr_lembut',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian mother, 38-40, warm gentle maternal voice, loving, realistic, calm comforting delivery',
    sampleLine: 'Boleh jadi detektif kecil, tapi PR dan makan malam tetap nomor satu, ya.',
  },
  {
    no: 26,
    name: 'Kakek Jaya Suradipa',
    aliases: ['kakek jaya', 'kakek', 'jaya'],
    ageRange: '66–68 th',
    traits: 'Sabar, berpengalaman',
    voiceCharacteristics: 'Rendah, santai',
    category: 'family',
    gender: 'male',
    baseVoice: 'Charon',
    mappedProfileId: 'puck_senja',
    useBaseOverride: true,
    stylePrompt:
      'Elderly Indonesian grandfather, 66-68, low relaxed warm voice, patient, experienced, calm unhurried pacing',
    sampleLine: 'Sabar, Nak. Jawaban yang terburu-buru jarang membawa kita ke tempat yang tepat.',
  },
  {
    no: 27,
    name: 'Kakek Hasan Mulyono',
    aliases: ['kakek hasan', 'hasan'],
    ageRange: '64–66 th',
    traits: 'Ramah, suka bercerita',
    voiceCharacteristics: 'Ringan, agak lambat',
    category: 'family',
    gender: 'male',
    baseVoice: 'Puck',
    mappedProfileId: 'puck_senja',
    useBaseOverride: false,
    stylePrompt:
      'Friendly elderly Indonesian grandfather, 64-66, light gentle slightly slow storytelling voice, warm nostalgic charm',
    sampleLine: 'Dulu, di balik pohon beringin dekat gerbang barat, pernah ada kotak surat rahasia.',
  },
  {
    no: 28,
    name: 'Nenek Ina Widyastuti',
    aliases: ['nenek ina', 'ina'],
    ageRange: '61–63 th',
    traits: 'Praktis, teliti, hemat',
    voiceCharacteristics: 'Hangat dan lugas',
    category: 'family',
    gender: 'female',
    baseVoice: 'Kore',
    mappedProfileId: 'kore_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Mature Indonesian grandmother, 61-63, warm direct crisp voice, practical, observant, thrifty, clear matter-of-fact pacing',
    sampleLine: 'Kalau barang hilang, biasanya ada di tempat yang paling malas kalian rapikan.',
  },
  {
    no: 29,
    name: 'Nenek Sri Handayani',
    aliases: ['nenek sri', 'nenek', 'sri'],
    ageRange: '65–67 th',
    traits: 'Bijaksana, empatik',
    voiceCharacteristics: 'Lembut, tenang',
    category: 'family',
    gender: 'female',
    baseVoice: 'Zephyr',
    mappedProfileId: 'zephyr_lembut',
    useBaseOverride: false,
    stylePrompt:
      'Elderly Indonesian grandmother, 65-67, soft calm soothing voice, wise, empathetic, gentle unhurried warmth',
    sampleLine: 'Hati yang tenang selalu bisa melihat kebaikan di balik rahasia apa pun.',
  },
  {
    no: 30,
    name: 'Pak Bayu Prasetyo (Kurir)',
    aliases: ['pak bayu', 'bayu', 'kurir'],
    ageRange: '29–31 th',
    traits: 'Cekatan, sopan',
    voiceCharacteristics: 'Ringan, agak cepat',
    category: 'family',
    gender: 'male',
    baseVoice: 'Puck',
    mappedProfileId: 'puck_hangat_ringan',
    useBaseOverride: false,
    stylePrompt:
      'Indonesian courier, 29-31, light polite slightly brisk voice, nimble, efficient, friendly everyday energy',
    sampleLine: 'Permisi, paket atas nama sekolah sudah saya titipkan di meja piket tadi pagi.',
  },
];

const NORMALIZED_CAST_LOOKUP = new Map<string, CharacterProfile>();
for (const entry of MYSTERY_CAST) {
  NORMALIZED_CAST_LOOKUP.set(entry.name.toLowerCase(), entry);
  if (entry.assetId) {
    NORMALIZED_CAST_LOOKUP.set(entry.assetId.toLowerCase(), entry);
  }
  for (const alias of entry.aliases ?? []) {
    NORMALIZED_CAST_LOOKUP.set(alias.toLowerCase(), entry);
  }
}

export function findMysteryCharacter(rawName: string): CharacterProfile | undefined {
  const cleaned = rawName.replace(/\s+/g, ' ').trim().toLowerCase();
  if (!cleaned) return undefined;
  return NORMALIZED_CAST_LOOKUP.get(cleaned);
}

export function buildFull30CastScript(): string {
  return MYSTERY_CAST.map((ch) => {
    const tag =
      ch.no === 0
        ? 'narator'
        : ch.assetId
          ? ch.assetId
          : (ch.aliases?.[0] ?? ch.name.toLowerCase());
    return `${tag} : ${ch.sampleLine}`;
  }).join('\n');
}
