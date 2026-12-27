export type Candidate = { decision: string; name: string; area: string }

/** Splits CSV text into rows of cells. A quoted cell can hold commas, newlines and "" for ". */
const parseCsv = (csv: string): string[][] => {
  const rows: string[][] = [[]]
  // Each match is one cell, quoted or plain, and the comma or line end after it.
  const cell = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/y
  while (cell.lastIndex < csv.length) {
    const at = cell.lastIndex
    const match = cell.exec(csv)
    if (!match) throw new Error(`candidates.csv has a misplaced quote near character ${at}.`)
    const [, quoted, plain, end] = match
    rows.at(-1)!.push(quoted === undefined ? plain : quoted.replaceAll('""', '"'))
    if (end !== ',' && cell.lastIndex < csv.length) rows.push([])
  }
  return rows
}

/** Reads `candidates.csv`, by column name so the Editor can reorder or add columns. */
export const readCandidates = (csv: string): Candidate[] => {
  const [header, ...rows] = parseCsv(csv.replace(/^\uFEFF/, ''))
  const column = (name: string) => {
    const index = header.indexOf(name)
    if (index === -1) throw new Error(`candidates.csv has no "${name}" column.`)
    return index
  }
  const [decision, name, area] = [column('decision'), column('name'), column('area')]
  const candidates = rows
    .filter((row) => row.some(Boolean))
    .map((row) => ({
      decision: (row[decision] ?? '').trim(),
      name: (row[name] ?? '').trim(),
      area: (row[area] ?? '').trim(),
    }))
  const unknown = candidates.find(({ decision }) => !['trial', 'later', 'drop'].includes(decision))
  if (unknown) {
    throw new Error(
      `candidates.csv: "${unknown.name}" has the decision "${unknown.decision}". Use trial, later or drop.`,
    )
  }
  return candidates
}
