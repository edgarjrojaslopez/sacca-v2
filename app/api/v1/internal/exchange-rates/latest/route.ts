import { NextResponse } from 'next/server';
import https from 'node:https';
import prisma from '../../../../../../lib/prisma';
import { auth } from '../../../../../../lib/auth';
import { canWriteInternal, hasInternalAccess } from '../../../../../../lib/rbac';
import { z } from 'zod';

const MAX_CACHE_AGE_MS = 6 * 60 * 60 * 1000; // 6 horas

function fetchBcvHtml(url: string, timeoutMs = 8000): Promise<string> {
  return new Promise((resolve, reject) => {
    const agent = new https.Agent({
      // El portal del BCV suele presentar cadenas de certificados no estándar en entornos Node
      rejectUnauthorized: false,
    });

    const req = https.get(
      url,
      {
        agent,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml',
        },
      },
      (res) => {
        if (!res.statusCode || res.statusCode < 200 || res.statusCode >= 300) {
          reject(new Error(`BCV respondió con estado ${res.statusCode ?? 'desconocido'}`));
          res.resume();
          return;
        }
        let raw = '';
        res.setEncoding('utf8');
        res.on('data', (chunk) => {
          raw += chunk;
        });
        res.on('end', () => resolve(raw));
      },
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Tiempo de espera agotado consultando bcv.org.ve'));
    });

    req.on('error', reject);
  });
}

function parseBcvUsdRate(html: string): number | null {
  const dolarBlockMatch = html.match(/id=["']dolar["'][\s\S]*?<\/div>\s*<\/div>/i);
  const scope = dolarBlockMatch ? dolarBlockMatch[0] : html;
  const strongMatch = scope.match(/<strong[^>]*>\s*([\d.,]+)\s*<\/strong>/i);
  if (!strongMatch?.[1]) return null;

  const normalized = strongMatch[1].replace(/\./g, '').replace(',', '.').trim();
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function formatRateResponse(record: {
  id: number;
  currencyPair: string;
  rate: unknown;
  source: string;
  effectiveDate: Date;
}) {
  return {
    id: record.id,
    currencyPair: record.currencyPair,
    rate: Number(record.rate),
    source: record.source,
    effectiveDate: record.effectiveDate.toISOString(),
  };
}

export async function GET() {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasInternalAccess(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const latestStored = await prisma.exchangeRate.findFirst({
    where: { currencyPair: 'USD/VES' },
    orderBy: [{ effectiveDate: 'desc' }, { id: 'desc' }],
  });

  const isFresh =
    latestStored &&
    Date.now() - new Date(latestStored.createdAt).getTime() < MAX_CACHE_AGE_MS;

  // Fase 0: un GET de un rol de solo lectura (auditor) nunca escribe en BD;
  // la sincronización con el BCV solo la dispara quien puede escribir.
  if ((isFresh || !canWriteInternal(role)) && latestStored) {
    const payload = formatRateResponse(latestStored);
    console.log('[ExchangeRate GET] Servido desde BD/caché:', payload);
    return NextResponse.json(payload);
  }

  try {
    console.log('[ExchangeRate GET] Consultando https://www.bcv.org.ve ...');
    const html = await fetchBcvHtml('https://www.bcv.org.ve');
    const bcvRate = parseBcvUsdRate(html);
    console.log('[ExchangeRate GET] Tasa extraída del BCV:', bcvRate);

    if (!bcvRate) {
      throw new Error('No se pudo extraer la tasa USD del HTML del BCV');
    }

    const created = await prisma.exchangeRate.create({
      data: {
        currencyPair: 'USD/VES',
        rate: bcvRate,
        source: 'BCV_OFICIAL',
        effectiveDate: new Date(),
        createdBy: session.user.email ?? session.user.id ?? 'system',
      },
    });

    const payload = formatRateResponse(created);
    console.log('[ExchangeRate GET] Guardada y devuelta nueva tasa BCV:', payload);
    return NextResponse.json(payload);
  } catch (error) {
    console.error('[exchange-rates/latest] Error sincronizando con BCV:', error);

    if (latestStored) {
      const payload = formatRateResponse(latestStored);
      console.log('[ExchangeRate GET] Devuelta tasa de respaldo desde BD:', payload);
      return NextResponse.json(payload);
    }

    return NextResponse.json(
      { error: 'No hay tasa registrada ni disponible desde el BCV' },
      { status: 404 },
    );
  }
}

const createExchangeRateSchema = z.object({
  rate: z.number().positive(),
  source: z.string().min(1),
  effectiveDate: z.string().datetime(),
});

export async function POST(
  request: Request,
) {
  const session = await auth();
  const role = session?.user?.role;
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canWriteInternal(role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  const parse = createExchangeRateSchema.safeParse(body);
  if (!parse.success) {
    return NextResponse.json({ error: 'Datos de entrada inválidos', details: parse.error.flatten() }, { status: 422 });
  }

  const { rate, source, effectiveDate } = parse.data;

  try {
    const newRate = await prisma.exchangeRate.create({
      data: {
        currencyPair: 'USD/VES',
        rate,
        source,
        effectiveDate: new Date(effectiveDate),
        createdBy: session.user.email ?? session.user.id ?? null,
      },
    });

    return NextResponse.json(formatRateResponse(newRate));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Error desconocido';
    if (typeof message === 'string' && message.includes('Unique')) {
      return NextResponse.json(
        { error: 'Ya existe una tasa para la fecha indicada' },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: 'No se pudo registrar la tasa' }, { status: 500 });
  }
}