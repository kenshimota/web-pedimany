import { describe, expect, it, vi } from 'vitest';

import { ApiClient } from './apiClient';
import { HealthService, parseHealthReport } from './healthService';

/**
 * Crea un servicio de salud con una respuesta HTTP simulada.
 *
 * @param body - Cuerpo JSON de la respuesta.
 * @param status - Código HTTP de la respuesta.
 * @returns Servicio listo para consultar.
 */
function createService(body: unknown, status = 200): HealthService {
  const fetchImpl = vi.fn(
    async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
  );
  const client = new ApiClient({
    config: { apiBaseUrl: '/', requestTimeoutMs: 1000 },
    fetchImpl: fetchImpl as unknown as typeof fetch,
  });
  return new HealthService(client);
}

describe('parseHealthReport', () => {
  it('acepta un reporte válido y recorta espacios', () => {
    expect(parseHealthReport({ status: ' ok ', database: 'connected' })).toEqual({
      status: 'ok',
      database: 'connected',
    });
  });

  it.each([null, 'ok', [], { status: 'ok' }, { status: 1, database: 'connected' }])(
    'rechaza reportes inválidos: %j',
    (value) => {
      expect(() => parseHealthReport(value)).toThrow(/respuesta inesperada/);
    },
  );
});

describe('HealthService', () => {
  it('devuelve el reporte ok cuando el API y PostgreSQL responden', async () => {
    const service = createService({ status: 'ok', database: 'connected' });
    await expect(service.check()).resolves.toEqual({
      status: 'ok',
      database: 'connected',
    });
  });

  it('interpreta 503 como API degradada sin base de datos', async () => {
    const service = createService(
      { error: { code: 'SERVICE_UNAVAILABLE', message: 'db down' } },
      503,
    );
    await expect(service.check()).resolves.toEqual({
      status: 'degraded',
      database: 'disconnected',
    });
  });

  it('propaga errores de servidor distintos de 503', async () => {
    const service = createService({ error: { code: 'INTERNAL', message: 'boom' } }, 500);
    await expect(service.check()).rejects.toMatchObject({
      kind: 'server',
      statusCode: 500,
    });
  });
});
