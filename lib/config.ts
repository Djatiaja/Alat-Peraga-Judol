export interface PeragaConfig {
  promo: {
    title: string;
    bonus: string;
    description: string;
    countdownSeconds: number;
  };
  slot: {
    spinCost: number;
    winMultiplier: number;
    jackpotMultiplier: number;
    wrScene2: number;
    wrScene3: number;
    wrDecay: number;
    wrFloor: number;
  };
  ads: string[];
  narration: {
    scene2: string[];
    scene3: string[];
    scene4: string[];
    scene5: string[];
  };
  facts: string[];
  helpline: {
    title: string;
    number: string;
    website: string;
  };
}

export const defaultConfig: PeragaConfig = {
  promo: {
    title: "🎉 SELAMAT DATANG! 🎉",
    bonus: "BONUS 100%",
    description: "Deposit pertama Anda kami gandakan! Main sekarang dan menangkan JACKPOT RATUSAN JUTA!",
    countdownSeconds: 300,
  },
  slot: {
    spinCost: 10000,
    winMultiplier: 1.5,
    jackpotMultiplier: 2.5,
    wrScene2: 70,
    wrScene3: 40,
    wrDecay: 8,
    wrFloor: 3,
  },
  ads: [
    "💰 \"Saya WD 50 juta modal cuma 100 ribu!\" - Budi, Jakarta",
    "🔥 Jackpot terus! Ga perlu kerja lagi!",
    "⭐ Rating 4.9 dari 100rb+ pemain!",
    "🎰 Mesin gacor hari ini! RTP 98%!",
    "💸 Cashback 50% setiap hari! Ga mungkin kalah!",
  ],
  narration: {
    scene2: [
      "Selamat datang, calon korban! Lihat betapa MUDAHNYA menang di sini...",
      "Anda menang terus! Uang mengalir deras!",
      "Tapi tunggu... sistem sedang mengamati Anda...",
      "Sekarang win rate Anda mulai turun...",
      "Terus bermain? Atau sudah waktunya sadar?",
    ],
    scene3: [
      "Anda sudah terpancing. Sekarang ilusi berlanjut...",
      "Kadang menang, kadang kalah. Tapi kalah LEBIH BANYAK.",
      "Anda deposit lagi... dan lagi... dan lagi...",
      "Setiap kali kalah, Anda yakin \"pasti menang lagi\"",
      "Inilah yang disebut: THE GAMBLER'S FALLACY",
    ],
    scene4: [
      "Sekarang saya tunjukkan APA YANG SEBENARNYA TERJADI.",
      "Lihat kode di sana? Itulah cara mereka MENGATUR semuanya.",
      "Win rate awal: 70% (untuk menarik Anda)",
      "Win rate sekarang: 3% (Anda sudah ketagihan)",
      "Anda TIDAK PERNAH punya peluang menang.",
    ],
    scene5: [
      "Ini bukan tentang menang atau kalah...",
      "Ini tentang SELURUH hidup Anda yang hancur.",
      "Uang tabungan: HABIS",
      "Hubungan keluarga: RUSAK",
      "Masa depan: GELAP",
    ],
  },
  facts: [
    "Pasal 303 KUHP: Pelaku judi online dipenjara maksimal 10 tahun",
    "UU ITE Pasal 27: Penyelenggara judi online dipidana 6 tahun penjara",
    "Rekening yang digunakan untuk judi akan DIBEKUKAN bank",
    "Data transaksi judi Anda bisa dilacak polisi kapan saja",
    "Lebih dari 30.000 orang Indonesia bunuh diri karena judi online (2023)",
  ],
  helpline: {
    title: "Butuh Bantuan?",
    number: "119 ext 8",
    website: "sabhar.id",
  },
};

const STORAGE_KEY = "peraga-judol-config";

export function loadConfig(): PeragaConfig {
  if (typeof window === "undefined") return defaultConfig;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultConfig;
    return { ...defaultConfig, ...JSON.parse(raw) };
  } catch {
    return defaultConfig;
  }
}

export function saveConfig(config: PeragaConfig): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
}

export function resetConfig(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(STORAGE_KEY);
}
