import { v4 as uuid } from 'uuid'
import { Employee, HolidayRequest, PerformanceEntry, Vehicle } from './types'
import { currentMonthKey } from './dateKey'

export function seedPerformance(employees: Employee[]): PerformanceEntry[] {
  const e = employees[0]
  if (!e) return []
  return [{
    id: uuid(),
    employeeId: e.id,
    period: 'MONTHLY',
    dateKey: currentMonthKey(),
    createdAt: new Date().toISOString(),
    uniform: 9,
    workQuality: 9,
    attendance: 10,
    behavior: 9,
    overall: 9,
    notes: 'Seed sample'
  }]
}

export function seedVehicles(): Vehicle[] {
  return [{
    id: uuid(),
    category: 'VANS',
    plateNo: 'JED-1234',
    modelNo: '2022',
    company: 'Toyota Hiace',
    registrationNo: 'REG-77881',
    serviceDetails: 'Oil change every 10,000km; last service completed.',
    fahssDate: '2026-02-15',
    tyreChangeDate: '2025-11-20',
    serviceDueDate: '2026-01-25',
    driverId: undefined,
    photos: [],
    createdAt: new Date().toISOString()
  }]
}

export function seedHolidays(employees: Employee[]): HolidayRequest[] {
  const e = employees[0]
  if (!e) return []
  return [{
    id: uuid(),
    employeeId: e.id,
    employeeSnapshot: { name: e.name, designation: e.designation, department: e.department, iqama: e.iqama, company: e.company },
    type: 'ANNUAL',
    ticketSponsoredBy: 'UNITED',
    startDate: '2026-03-01',
    endDate: '2026-03-15',
    lastHolidayDate: '-',
    status: 'PENDING',
    createdAt: new Date().toISOString()
  }]
}
