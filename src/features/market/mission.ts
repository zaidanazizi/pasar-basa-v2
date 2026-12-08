import type { VocabularyId } from '../ar/vocabulary'
import type { MarketScene, SellerId } from './scenes'

export type Turn = {
  line: string
  translation: string
  goal: string
  item?: VocabularyId
  options: [response: string, explanation: string][]
  answer: number
}

export type SellerMeta = {
  id: SellerId
  name: string
  scene: MarketScene
  stallLabel: string
  portrait: string
  itemsSummary: string
  completedSummary: string
  turns: Turn[]
}

export const sellerIds: readonly SellerId[] = ['bu-sari', 'pak-budi']

export const sellers: Record<SellerId, SellerMeta> = {
  'bu-sari': {
    id: 'bu-sari',
    name: 'Bu Sari',
    scene: 'kios-sayur',
    stallLabel: 'Kios Sayur',
    portrait: 'bu-sari.webp',
    itemsSummary: 'cabai dan tomat',
    completedSummary: 'Cabai dan tomat sudah dibeli dari Bu Sari.',
    turns: [
      {
        line: 'Sugeng enjing, Mbak. Badhe tumbas menapa?',
        translation: 'Selamat pagi, Mbak. Ingin membeli apa?',
        goal: 'Sapa Bu Sari dan pesan cabai dengan basa krama.',
        item: 'cabai',
        options: [
          ['Sugeng enjing, Bu. Kula badhe tumbas lombok.', 'Lombok berarti cabai. Kula badhe tumbas menyampaikan pesanan dengan basa krama.'],
          ['Aku arep tuku lombok, Bu.', 'Barangnya benar. Untuk latihan ini, gunakan basa krama: kula badhe tumbas.'],
          ['Kula badhe tumbas pisang, Bu.', 'Ragam bahasanya sopan. Ibu meminta cabai untuk pesanan ini.'],
        ],
        answer: 0,
      },
      {
        line: 'Badhe tumbas menapa malih, Mbak?',
        translation: 'Ingin membeli apa lagi, Mbak?',
        goal: 'Tambahkan tomat ke pesanan dengan basa krama.',
        item: 'tomat',
        options: [
          ['Aku arep tuku tomat uga, Bu.', 'Barangnya benar. Gunakan kula badhe tumbas dan ugi dalam basa krama.'],
          ['Kula badhe tumbas tomat ugi, Bu.', 'Ugi berarti juga dalam basa krama. Kamu berhasil menambahkan tomat.'],
          ['Boten, Bu. Sampun cekap.', 'Sampun cekap berarti sudah cukup. Tomat masih perlu dipesan.'],
        ],
        answer: 1,
      },
      {
        line: 'Sampun, Mbak.',
        translation: 'Sudah, Mbak.',
        goal: 'Tanyakan total harga cabai dan tomat.',
        options: [
          ['Pira regane kabeh, Bu?', 'Maksudnya benar. Gunakan pinten reginipun sedaya dalam basa krama.'],
          ['Pinten reginipun tomat, Bu?', 'Bu Sari akan menjawab harga tomat saja. Tanyakan harga semuanya.'],
          ['Pinten reginipun sedaya, Bu?', 'Sedaya berarti semua. Kamu menanyakan total harga dengan sopan.'],
        ],
        answer: 2,
      },
      {
        line: 'Sedayanipun gangsal welas ewu rupiyah, Mbak.',
        translation: 'Totalnya lima belas ribu rupiah, Mbak.',
        goal: 'Bayar pesanan dan ucapkan terima kasih kepada Bu Sari.',
        options: [
          ['Iyo, Bu. Iki dhuwite. Matur nuwun.', 'Maksudnya benar. Gunakan inggih dan menika artanipun untuk membayar dalam basa krama.'],
          ['Inggih, Bu. Menika artanipun. Matur nuwun.', 'Kamu membayar dengan sopan dan mengucapkan terima kasih kepada Bu Sari.'],
          ['Boten tumbas, Bu.', 'Boten tumbas berarti tidak jadi membeli. Bu Sari masih menunggu pembayaran.'],
        ],
        answer: 1,
      },
    ],
  },
  'pak-budi': {
    id: 'pak-budi',
    name: 'Pak Budi',
    scene: 'kios-buah',
    stallLabel: 'Kios Buah',
    portrait: 'pak-budi.webp',
    itemsSummary: 'tiga buah pisang',
    completedSummary: 'Tiga buah pisang sudah dibeli dari Pak Budi.',
    turns: [
      {
        line: 'Sugeng enjing, Mbak. Badhe tumbas menapa?',
        translation: 'Selamat pagi, Mbak. Ingin membeli apa?',
        goal: 'Sapa Pak Budi dan pesan pisang dengan basa krama.',
        options: [
          ['Aku arep tuku gedhang, Pak.', 'Barangnya benar, tetapi masih menggunakan basa ngoko. Gunakan kula badhe tumbas pisang.'],
          ['Sugeng enjing, Pak. Kula badhe tumbas pisang.', 'Gedhang adalah bentuk ngoko, sedangkan pisang adalah bentuk krama. Kamu memesan dengan sopan.'],
          ['Kula badhe tumbas lombok, Pak.', 'Ragam bahasanya sopan. Ibu meminta pisang dari Pak Budi.'],
        ],
        answer: 1,
      },
      {
        line: 'Badhe tumbas pinten, Mbak?',
        translation: 'Ingin membeli berapa, Mbak?',
        goal: 'Sebutkan jumlah tiga buah pisang dengan basa krama.',
        item: 'pisang',
        options: [
          ['Telu wae, Pak.', 'Jumlahnya benar, tetapi telu adalah basa ngoko. Dalam basa krama, tiga adalah tiga.'],
          ['Tiga kemawon, Pak.', 'Tiga berarti tiga dalam basa krama (ngoko: telu). Kamu memesan tiga buah pisang dengan sopan.'],
          ['Kalih kemawon, Pak.', 'Ragam bahasanya sopan, tetapi kalih berarti dua. Ibu meminta tiga buah pisang.'],
        ],
        answer: 1,
      },
      {
        line: 'Badhe dipunbungkus, Mbak?',
        translation: 'Ingin dibungkus, Mbak?',
        goal: 'Minta Pak Budi membungkus pisang dengan basa krama.',
        options: [
          ['Inggih, Pak. Nyuwun dipunbungkus.', 'Nyuwun dipunbungkus berarti mohon dibungkus dalam basa krama.'],
          ['Iyo, Pak. Dibungkus wae.', 'Maksudnya benar, tetapi masih menggunakan basa ngoko. Gunakan inggih dan nyuwun dipunbungkus.'],
          ['Boten, Pak.', 'Boten berarti tidak. Minta Pak Budi membungkus pisang agar mudah dibawa.'],
        ],
        answer: 0,
      },
      {
        line: 'Sampun, Mbak. Sedayanipun sangang ewu rupiyah.',
        translation: 'Sudah, Mbak. Totalnya sembilan ribu rupiah.',
        goal: 'Bayar pesanan dan ucapkan terima kasih kepada Pak Budi.',
        options: [
          ['Iyo, Pak. Iki dhuwite. Matur nuwun.', 'Maksudnya benar. Gunakan inggih dan menika artanipun dalam basa krama.'],
          ['Pinten reginipun, Pak?', 'Pak Budi sudah menyebutkan total harganya. Sekarang lakukan pembayaran.'],
          ['Inggih, Pak. Menika artanipun. Matur nuwun.', 'Kamu membayar pesanan pisang dan mengucapkan terima kasih dengan sopan.'],
        ],
        answer: 2,
      },
    ],
  },
}

export type SellerProgress = {
  step: number
  attempts: number[][]
  uncertainFirst?: number[]
}

export type MissionProgress = {
  activeSeller?: SellerId
  sellers: Record<SellerId, SellerProgress>
}

export const totalMissionTurns = sellerIds.reduce((sum, id) => sum + sellers[id].turns.length, 0)

export function isSellerId(value: unknown): value is SellerId {
  return typeof value === 'string' && Object.hasOwn(sellers, value)
}

export function createFreshMission(): MissionProgress {
  return {
    sellers: {
      'bu-sari': { step: 0, attempts: [] },
      'pak-budi': { step: 0, attempts: [] },
    },
  }
}

export const freshMission: MissionProgress = createFreshMission()

function restoreSellerProgress(sellerId: SellerId, value: unknown): SellerProgress {
  if (typeof value !== 'object' || value === null || !('attempts' in value) || !Array.isArray(value.attempts)) {
    return { step: 0, attempts: [] }
  }
  const turns = sellers[sellerId].turns
  const attempts: number[][] = []
  const uncertainFirst: number[] = []
  const savedUncertain = 'uncertainFirst' in value && Array.isArray(value.uncertainFirst) ? value.uncertainFirst : []
  let passed = 0
  for (const [index, turn] of turns.entries()) {
    const saved: unknown = value.attempts[index]
    if (!Array.isArray(saved)) break
    const choices = saved.filter(
      (choice): choice is number => Number.isInteger(choice) && choice >= 0 && choice < turn.options.length,
    )
    if (savedUncertain.includes(index) || (saved.length > 0 && saved[0] !== choices[0])) uncertainFirst.push(index)
    const success = choices.indexOf(turn.answer)
    attempts.push(success === -1 ? choices : choices.slice(0, success + 1))
    if (success === -1) break
    passed++
  }
  const requested = 'step' in value && typeof value.step === 'number' && Number.isInteger(value.step) ? value.step : passed
  const step = Math.min(passed, Math.max(passed - 1, requested, 0))
  return { step, attempts, uncertainFirst }
}

export function restoreMission(value: unknown): MissionProgress {
  if (typeof value !== 'object' || value === null || !('sellers' in value) || typeof value.sellers !== 'object' || value.sellers === null) {
    return createFreshMission()
  }
  const rawSellers = value.sellers as Record<string, unknown>
  const activeSeller = 'activeSeller' in value && isSellerId(value.activeSeller) ? value.activeSeller : undefined
  return {
    activeSeller,
    sellers: {
      'bu-sari': restoreSellerProgress('bu-sari', rawSellers['bu-sari']),
      'pak-budi': restoreSellerProgress('pak-budi', rawSellers['pak-budi']),
    },
  }
}

export function sellerComplete(mission: MissionProgress, sellerId: SellerId): boolean {
  const tx = mission.sellers[sellerId]
  const turns = sellers[sellerId].turns
  return tx.step === turns.length && turns.every((turn, index) => tx.attempts[index]?.includes(turn.answer))
}

export function completedSellers(mission: MissionProgress): SellerId[] {
  return sellerIds.filter(id => sellerComplete(mission, id))
}

export function completedItems(mission: MissionProgress): VocabularyId[] {
  return [
    ...new Set(
      sellerIds.flatMap(sellerId => {
        const tx = mission.sellers[sellerId]
        return sellers[sellerId].turns.flatMap((turn, index) =>
          turn.item && tx.attempts[index]?.includes(turn.answer) ? [turn.item] : [],
        )
      }),
    ),
  ]
}

export function missionComplete(mission: MissionProgress): boolean {
  return sellerIds.every(id => sellerComplete(mission, id))
}

export function sellerFirstAttemptOutcomes(mission: MissionProgress, sellerId: SellerId): (boolean | null)[] {
  const tx = mission.sellers[sellerId]
  return tx.attempts.map((choices, index) =>
    choices.length && !tx.uncertainFirst?.includes(index) ? choices[0] === sellers[sellerId].turns[index].answer : null,
  )
}

export function dialogueAssessment(mission: MissionProgress): { known: boolean; correct: number; total: number } {
  let known = true
  let correct = 0
  for (const sellerId of sellerIds) {
    const tx = mission.sellers[sellerId]
    const turns = sellers[sellerId].turns
    for (const [index, turn] of turns.entries()) {
      const choices = tx.attempts[index]
      if (!choices?.length || tx.uncertainFirst?.includes(index)) {
        known = false
      } else if (choices[0] === turn.answer) {
        correct++
      }
    }
  }
  return { known, correct, total: totalMissionTurns }
}
