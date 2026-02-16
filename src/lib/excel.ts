import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import { Employee, PerformanceEntry } from './types'

export function exportPerformanceExcel(rows: Array<{
  employee: Employee
  entry: PerformanceEntry
  total: number
  percentage: number
}>, fileName: string){
  const sheetData = rows.map((r, idx) => ({
    'S.No': idx+1,
    'Name': r.employee.name,
    'Designation': r.employee.designation,
    'Department': r.employee.department,
    'Company': r.employee.company,
    'Iqama': r.employee.iqama,
    'Uniform (10)': r.entry.uniform,
    'Work Quality (10)': r.entry.workQuality,
    'Attendance (10)': r.entry.attendance,
    'Behavior (10)': r.entry.behavior,
    'Overall (10)': r.entry.overall,
    'Total (50)': r.total,
    'Percentage': `${r.percentage.toFixed(0)}%`,
    'Period': r.entry.period,
    'Date Key': r.entry.dateKey,
    'Added At': r.entry.createdAt
  }))
  const ws = XLSX.utils.json_to_sheet(sheetData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Performance')
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  saveAs(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileName)
}
