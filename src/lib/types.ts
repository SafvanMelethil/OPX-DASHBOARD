export type CompanyCode = 'UNITED' | 'AFACOM' | 'KAYAN' | 'IMDAD' | string
export type Department = string
export type VehicleCategory = 'HEAVY' | 'VANS' | 'BUSES'

export type Employee = {
  id: string
  name: string
  designation: string
  department: Department
  iqama: string // used as employee login ID
  company: CompanyCode
  area?: string
  nationality?: string
  createdAt: string
  profileImage?: string | null // base64 data URL
  // allow any extra columns in future
  [k: string]: any
}

export type PerformanceEntry = {
  id: string
  employeeId: string
  period: 'MONTHLY'
  dateKey: string // YYYY-MM
  createdAt: string
  uniform: number
  workQuality: number
  attendance: number
  behavior: number
  overall: number
  notes?: string
}

export type HolidayType = 'EMERGENCY' | 'ANNUAL'
export type HolidayStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export type FileAttachment = {
  name: string
  mime: string
  dataUrl: string
}

export type HolidayRequest = {
  id: string
  employeeId: string
  employeeSnapshot: Pick<Employee, 'name' | 'designation' | 'department' | 'iqama' | 'company'>
  type: HolidayType
  reason?: string
  attachments?: FileAttachment[]
  ticketSponsoredBy: string
  startDate: string
  endDate: string
  lastHolidayDate?: string
  status: HolidayStatus
  decidedBy?: string // supervisor username
  decidedAt?: string
  createdAt: string
}

export type ComplaintType = 'COMPLAINT' | 'SUGGESTION'

export type ComplaintItem = {
  id: string
  employeeId: string
  employeeSnapshot: Pick<Employee, 'name' | 'designation' | 'department' | 'iqama' | 'company'>
  type: ComplaintType
  message: string
  attachments?: FileAttachment[]
  status: 'NEW' | 'VIEWED' | 'CLOSED'
  createdAt: string
  handledBy?: string
  handledAt?: string
}

export type Vehicle = {
  id: string
  category: VehicleCategory
  plateNo: string
  modelNo: string
  company: string
  registrationNo: string
  serviceDetails: string
  fahssDate: string
  tyreChangeDate: string
  serviceDueDate?: string
  driverId?: string // link to employee
  photos: string[]
  createdAt: string
}
