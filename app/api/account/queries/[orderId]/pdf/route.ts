import { NextResponse } from 'next/server';
import { findAuthorizedOrder } from '@/lib/guest-checkout';
import { prisma } from '@/lib/prisma';
import { renderReportForProduct } from '@/lib/report-renderer';
import { reportFileName } from '@/lib/report-filename';

export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: { orderId: string } }) {
  const authorized = await findAuthorizedOrder(params.orderId);
  if (!authorized) return NextResponse.json({ error: 'Consulta não encontrada.' }, { status: 404 });
  // O relatório só sai com o pedido pago (ou bonificado), mesmo que já exista.
  const order = await prisma.order.findFirst({
    where: { id: authorized.id, OR: [{ status: { in: ['PAID', 'COMPLETED'] } }, { isBonus: true }] },
    select: { plate: true, customer: { select: { name: true } }, query: { select: { id: true, report: true, normalizedPlate: true, companyStatus: true, providerMessage: true, providerProduct: true } } },
  });
  if (!order) return NextResponse.json({ error: 'Consulta não encontrada.' }, { status: 404 });

  if (!order.query?.report || order.query.companyStatus !== 'COMPLETED') {
    return NextResponse.json(
      { error: order.query?.companyStatus === 'PROCESSING' ? 'O laudo está sendo processado.' : 'Laudo ainda não disponível.' },
      { status: 409 },
    );
  }

  try {
    const { pdf, hash } = await renderReportForProduct({ providerProduct: order.query.providerProduct, report: order.query.report, plate: order.query.normalizedPlate, status: 'COMPLETED', message: order.query.providerMessage || '', customerName: order.customer?.name });

    void prisma.vehicleQuery.update({
      where: { id: order.query.id },
      data: { reportPdf: pdf, reportPdfHash: hash, reportPdfGeneratedAt: new Date() },
    });

    return new NextResponse(pdf, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${reportFileName(order.query.providerProduct, order.query.normalizedPlate || order.plate)}"`,
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
        Expires: '0',
      },
    });
  } catch (error) {
    console.error('Customer PDF: falha ao gerar sob demanda', error);
    return NextResponse.json({ error: 'Não foi possível gerar o PDF.' }, { status: 500 });
  }
}
