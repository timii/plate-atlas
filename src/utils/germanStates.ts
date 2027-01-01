export const states: Record<string, string> = {
  SH: 'Schleswig-Holstein',
  HH: 'Hamburg',
  NI: 'Niedersachsen',
  HB: 'Bremen',
  NW: 'Nordrhein-Westfalen',
  HE: 'Hessen',
  RP: 'Rheinland-Pfalz',
  BW: 'Baden-Württemberg',
  BY: 'Bayern',
  SL: 'Saarland',
  BE: 'Berlin',
  BB: 'Brandenburg',
  MV: 'Mecklenburg-Vorpommern',
  SN: 'Sachsen',
  ST: 'Sachsen-Anhalt',
  TH: 'Thüringen',
}

const english: Record<string, string> = {
  NI: 'Lower Saxony',
  NW: 'North Rhine-Westphalia',
  HE: 'Hesse',
  RP: 'Rhineland-Palatinate',
  BY: 'Bavaria',
  MV: 'Mecklenburg-Western Pomerania',
  SN: 'Saxony',
  ST: 'Saxony-Anhalt',
  TH: 'Thuringia',
}

export function stateLabel(code: string) {
  return [states[code], english[code]].filter(Boolean).join(' ')
}
