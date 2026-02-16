export function normalizeMonthKey(monthValue: string): string {
  // input from <input type="month"> is already YYYY-MM
  return monthValue
}

export function currentMonthKey(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}
