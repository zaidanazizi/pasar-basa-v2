import type { VocabularyId } from '../ar/vocabulary'

type Turn = {
  line: string
  translation: string
  goal: string
  item?: VocabularyId
  options: [response: string, explanation: string][]
  answer: number
}

export const missionTurns: Turn[] = [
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
    line: 'Badhe tumbas menapa malih, Mbak?',
    translation: 'Ingin membeli apa lagi, Mbak?',
    goal: 'Pesan tiga buah pisang dengan basa krama.',
    item: 'pisang',
    options: [
      ['Aku arep tuku gedhang telu, Bu.', 'Gedhang telu berarti tiga pisang dalam ngoko. Bentuk kramanya dalam latihan ini adalah pisang tiga.'],
      ['Kula badhe tumbas pisang tiga, Bu.', 'Gedhang adalah bentuk ngoko. Pisang tiga menyebut tiga buah pisang dalam basa krama.'],
      ['Kula badhe tumbas tomat tiga, Bu.', 'Jumlah dan ragam bahasanya sesuai. Ibu meminta pisang untuk pesanan ini.'],
    ],
    answer: 1,
  },
  {
    line: 'Sampun, Mbak.',
    translation: 'Sudah, Mbak.',
    goal: 'Tanyakan total harga semua barang.',
    options: [
      ['Pira regane kabeh, Bu?', 'Maksudnya benar. Gunakan pinten reginipun sedaya dalam basa krama.'],
      ['Pinten reginipun tomat, Bu?', 'Bu Sari akan menjawab harga tomat saja. Tanyakan harga semuanya.'],
      ['Pinten reginipun sedaya, Bu?', 'Sedaya berarti semua. Kamu menanyakan total harga dengan sopan.'],
    ],
    answer: 2,
  },
  {
    line: 'Sedayanipun Rp24.000, Mbak.',
    translation: 'Totalnya Rp24.000, Mbak.',
    goal: 'Bayar pesanan dan ucapkan terima kasih.',
    options: [
      ['Iyo, Bu. Iki dhuwite. Matur nuwun.', 'Maksudnya benar. Gunakan inggih dan menika artanipun untuk membayar dalam basa krama.'],
      ['Inggih, Bu. Menika artanipun. Matur nuwun.', 'Kamu membayar dengan sopan dan mengucapkan terima kasih.'],
      ['Boten tumbas, Bu.', 'Boten tumbas berarti tidak jadi membeli. Bu Sari masih menunggu pembayaran.'],
    ],
    answer: 1,
  },
]

export type MissionProgress = { step: number; attempts: number[][]; uncertainFirst?: number[] }
export const freshMission: MissionProgress = { step: 0, attempts: [] }

export function restoreMission(value: unknown): MissionProgress {
  if (typeof value !== 'object' || value === null || !('attempts' in value) || !Array.isArray(value.attempts)) return freshMission
  const attempts: number[][] = []
  const uncertainFirst: number[] = []
  const savedUncertain = 'uncertainFirst' in value && Array.isArray(value.uncertainFirst) ? value.uncertainFirst : []
  let passed = 0
  for (const [index, turn] of missionTurns.entries()) {
    const saved: unknown = value.attempts[index]
    if (!Array.isArray(saved)) break
    const choices = saved.filter(choice => Number.isInteger(choice) && choice >= 0 && choice < turn.options.length)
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

export function completedItems(mission: MissionProgress) {
  return [...new Set(missionTurns.flatMap((turn, index) =>
    turn.item && mission.attempts[index]?.includes(turn.answer) ? [turn.item] : []))]
}

export function missionComplete(mission: MissionProgress) {
  return mission.step === missionTurns.length && missionTurns.every((turn, index) => mission.attempts[index]?.includes(turn.answer))
}
