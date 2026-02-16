import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { HolidayRequest } from './types'

export function buildLeaveRequestPdf(req: HolidayRequest, opts?: { lang?: 'en'|'ar' }){
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const margin = 48
  const w = doc.internal.pageSize.getWidth()
  const title = opts?.lang === 'ar' ? 'نموذج طلب إجازة' : 'LEAVE REQUEST FORM'

  // header
  doc.setFont('helvetica','bold')
  doc.setFontSize(18)
  doc.text(title, w/2, 72, { align: 'center' })

  doc.setFont('helvetica','normal')
  doc.setFontSize(11)
  doc.text(`Generated: ${new Date(req.createdAt).toLocaleString()}`, margin, 96)

  const body = [
    ['Employee Name', req.employeeSnapshot.name],
    ['Designation', req.employeeSnapshot.designation],
    ['Department', req.employeeSnapshot.department],
    ['Iqama Number', req.employeeSnapshot.iqama],
    ['Company', req.employeeSnapshot.company],
    ['Holiday Type', req.type],
    ['Air Ticket Sponsored By', req.ticketSponsoredBy],
    ['Leave Start Date', req.startDate],
    ['Leave End Date', req.endDate],
    ['Last Holiday', req.lastHolidayDate || '-']
  ]

  autoTable(doc, {
    startY: 116,
    head: [['Field', 'Value']],
    body,
    styles: { fontSize: 10, cellPadding: 6 },
    headStyles: { fillColor: [20, 30, 50] },
    margin: { left: margin, right: margin }
  })

  const afterY = (doc as any).lastAutoTable.finalY + 30

  // signature area (3 columns)
  const colW = (w - margin*2) / 3
  const sigY = afterY + 10
  doc.setFont('helvetica','bold')
  doc.text('Supervisor', margin + colW/2, sigY, { align: 'center' })
  doc.text('Manager', margin + colW + colW/2, sigY, { align: 'center' })
  doc.text('Head of Department', margin + 2*colW + colW/2, sigY, { align: 'center' })

  doc.setDrawColor(120)
  doc.setLineWidth(1)
  const lineY = sigY + 46
  doc.line(margin + 16, lineY, margin + colW - 16, lineY)
  doc.line(margin + colW + 16, lineY, margin + 2*colW - 16, lineY)
  doc.line(margin + 2*colW + 16, lineY, margin + 3*colW - 16, lineY)

  doc.setFont('helvetica','normal')
  doc.text('Signature', margin + colW/2, lineY + 16, { align: 'center' })
  doc.text('Signature', margin + colW + colW/2, lineY + 16, { align: 'center' })
  doc.text('Signature', margin + 2*colW + colW/2, lineY + 16, { align: 'center' })

  return doc
}
