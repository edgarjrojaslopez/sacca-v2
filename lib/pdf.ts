import PDFDocument from 'pdfkit';

export interface BalanceStatementData {
  memberId: string;
  memberContributionVes: number;
  employerContributionVes: number;
  voluntarySavingsVes: number;
  dividendsVes: number;
  blockedAmountVes: number;
}

export async function generateBalanceStatementPdf(
  data: BalanceStatementData,
): Promise<Buffer> {
  const doc = new PDFDocument({ margin: 50 });

  doc.fontSize(20).text('SACCA - Estado de Cuenta', { align: 'center' });
  doc.fontSize(12).text(`Referencia: ${data.memberId}`, { align: 'center' });
  doc.moveDown();
  doc.fontSize(12);

  const rows: Array<[string, string]> = [
    ['Contribución del socio', String(data.memberContributionVes)],
    ['Contribución patronal', String(data.employerContributionVes)],
    ['Ahorro voluntario', String(data.voluntarySavingsVes)],
    ['Dividendos', String(data.dividendsVes)],
    ['Bloqueado', String(data.blockedAmountVes)],
  ];

  for (const [label, value] of rows) {
    doc.text(`${label}: ${value}`);
  }

  const chunks: Buffer[] = [];
  const buffer = await new Promise<Buffer>((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', (err: Error) => reject(err));
    doc.end();
  });

  return buffer;
}
