import employeesSeed from '../data/employees.json'
import { ComplaintItem, Employee, HolidayRequest, PerformanceEntry, Vehicle } from './types'
import { seedHolidays, seedPerformance, seedVehicles } from './seed'

const KEYS = {
  employees: 'upc_employees_v2',
  performance: 'upc_performance_v2',
  holidays: 'upc_holidays_v2',
  complaints: 'upc_complaints_v1',
  vehicles: 'upc_vehicles_v2',
  theme: 'upc_theme',
  lang: 'upc_lang'
} as const

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value))
}

export function getTheme(): 'light'|'dark' { return (localStorage.getItem(KEYS.theme) as any) || 'light' }
export function setTheme(v: 'light'|'dark'){ localStorage.setItem(KEYS.theme, v) }
export function getLang(): 'en'|'ar' { return (localStorage.getItem(KEYS.lang) as any) || 'en' }
export function setLang(v: 'en'|'ar'){ localStorage.setItem(KEYS.lang, v) }

export function getEmployees(): Employee[] {
  const seed = (employeesSeed as any[]).map((e) => e) as Employee[]
  return read<Employee[]>(KEYS.employees, seed)
}
export function setEmployees(v: Employee[]){ write(KEYS.employees, v) }

export function getPerformance(): PerformanceEntry[] {
  return read<PerformanceEntry[]>(KEYS.performance, seedPerformance(getEmployees()))
}
export function setPerformance(v: PerformanceEntry[]){ write(KEYS.performance, v) }

export function getVehicles(): Vehicle[] {
  return read<Vehicle[]>(KEYS.vehicles, seedVehicles())
}
export function setVehicles(v: Vehicle[]){ write(KEYS.vehicles, v) }

export function getHolidays(): HolidayRequest[] {
  return read<HolidayRequest[]>(KEYS.holidays, seedHolidays(getEmployees()).map(h => ({...h, status: 'PENDING'} as any)))
}
export function setHolidays(v: HolidayRequest[]){ write(KEYS.holidays, v) }

export function getComplaints(): ComplaintItem[] {
  return read<ComplaintItem[]>(KEYS.complaints, [])
}
export function setComplaints(v: ComplaintItem[]){ write(KEYS.complaints, v) }
