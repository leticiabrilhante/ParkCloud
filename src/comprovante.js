import { jsPDF } from 'jspdf'

const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmt = (d) => (d ? new Date(d).toLocaleString('pt-BR') : '-')
const dur = (m) => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}min`

// Gera e baixa o comprovante de pagamento (formato de recibo, 80 mm)
export function gerarComprovante(d) {
  const W = 80
  const doc = new jsPDF({ unit: 'mm', format: [W, 135] })

  doc.setFillColor(18, 53, 138)
  doc.rect(0, 0, W, 20, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15)
  doc.text('Park Cloud', W / 2, 9, { align: 'center' })
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8)
  doc.text('Comprovante de pagamento', W / 2, 15, { align: 'center' })

  let y = 29
  const linha = (k, v) => {
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(91, 100, 121)
    doc.text(k, 6, y)
    doc.setFont('helvetica', 'bold'); doc.setTextColor(29, 34, 48)
    doc.text(String(v), W - 6, y, { align: 'right' })
    y += 6
  }
  linha('Ticket', d.codigo)
  linha('Placa', d.placa)
  linha('Vaga', `${d.vaga} (${d.setor})`)
  linha('Cancela de entrada', d.cancelaEntrada)
  linha('Entrada', fmt(d.entrada))
  linha('Pagamento', fmt(d.pagamento))
  linha('Permanência', dur(d.permanenciaMin))
  linha('Forma', d.forma || 'Sem cobrança')
  linha('Canal', d.canal || '-')

  y += 2
  doc.setDrawColor(255, 194, 14); doc.setLineWidth(0.8); doc.line(6, y, W - 6, y)
  y += 9
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(91, 100, 121)
  doc.text('Valor pago', 6, y)
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(18, 53, 138)
  doc.text(brl(d.valor), W - 6, y, { align: 'right' })

  y += 12
  doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5); doc.setTextColor(91, 100, 121)
  doc.text(doc.splitTextToSize(
    `Saia pela cancela em até ${d.toleranciaMin} minutos após o pagamento. Documento sem valor fiscal, gerado para fins acadêmicos.`, W - 12), 6, y)

  doc.save(`comprovante-${d.codigo}.pdf`)
}
