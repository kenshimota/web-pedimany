import { describe, expect, it, vi } from 'vitest';

import { ApiError, mapStatusToApiError } from './apiErrors';
import { ApiClient, buildApiUrl } from './apiClient';

/**
 * Crea una respuesta JSON simulada para las pruebas del cliente.
 *
 * @param body - Cuerpo a serializar.
 * @param status - Código HTTP de la respuesta.
 * @returns Respuesta `Response` equivalente.
 */
function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Crea un cliente de prueba con `fetch` y token inyectables.
 *
 * @param fetchImpl - Simulación de `fetch`.
 * @param timeoutMs - Timeout de petición para la prueba.
 * @param token - Token opcional devuelto por el proveedor de sesión.
 * @returns Cliente API listo para probar.
 */
function createTestClient(
  fetchImpl: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>,
  timeoutMs = 1000,
  token: string | null = null,
): ApiClient {
  return new ApiClient({
    config: { apiBaseUrl: 'https://api.example.test', requestTimeoutMs: timeoutMs },
    tokenProvider: {
      async getToken() {
        return token;
      },
    },
    fetchImpl: fetchImpl as unknown as typeof fetch,
  });
}

describe('buildApiUrl', () => {
  it('construye URLs versionadas para base relativa, prefijo y absoluta', () => {
    expect(buildApiUrl('', 'health')).toBe('/api/v1/health');
    expect(buildApiUrl('/pedimany', 'clients')).toBe('/pedimany/api/v1/clients');
    expect(buildApiUrl('https://api.example.test/pedimany', 'health')).toBe(
      'https://api.example.test/pedimany/api/v1/health',
    );
  });

  it('serializa query params omitiendo undefined', () => {
    const url = buildApiUrl('', 'clients', {
      page: 2,
      active: true,
      search: 'ana perez',
      empty: undefined,
    });
    expect(url).toBe('/api/v1/clients?page=2&active=true&search=ana+perez');
  });

  it('rechaza rutas relativas inseguras', () => {
    expect(() => buildApiUrl('', '../health')).toThrow(ApiError);
    expect(() => buildApiUrl('', '/health')).toThrow(ApiError);
    expect(() => buildApiUrl('', 'health?x=1')).toThrow(ApiError);
    expect(() => buildApiUrl('', 'health//x')).toThrow(ApiError);
    expect(() => buildApiUrl('', '')).toThrow(ApiError);
  });
});

describe('ApiClient', () => {
  it('adjunta headers JSON, token Bearer y devuelve el JSON parseado', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ status: 'ok', database: 'connected' }));
    const client = createTestClient(fetchMock, 1000, 'token-123');

    const result = await client.getJson<{ status: string }>('health');

    expect(result).toEqual({ status: 'ok', database: 'connected' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.example.test/api/v1/health');
    expect(init.method).toBe('GET');
    expect(init.headers).toEqual({
      Accept: 'application/json',
      Authorization: 'Bearer token-123',
    });
    expect(init.body).toBeUndefined();
  });

  it('serializa POST una sola vez con Content-Type JSON', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ data: { id: 1 } }, 201));
    const client = createTestClient(fetchMock);

    await client.postJson('clients', { fullName: 'Ana' }, { storeId: 's1' });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.example.test/api/v1/clients?storeId=s1');
    expect(init.method).toBe('POST');
    expect(init.body).toBe('{"fullName":"Ana"}');
    expect(init.headers).toEqual({
      Accept: 'application/json',
      'Content-Type': 'application/json',
    });
  });

  it('no adjunta tokens con espacios o caracteres de control', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({}));
    const client = createTestClient(fetchMock, 1000, 'bad token');

    await client.getJson('health');

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.headers).toEqual({ Accept: 'application/json' });
  });

  it('devuelve objeto vacío ante respuestas 2xx sin cuerpo', async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    const client = createTestClient(fetchMock);

    await expect(client.getJson('health')).resolves.toEqual({});
  });

  it('mapea códigos HTTP de error a ApiError sin reintentar', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ error: { code: 'CONFLICT' } }, 409));
    const client = createTestClient(fetchMock);

    await expect(client.postJson('clients', {})).rejects.toMatchObject({
      kind: 'conflict',
      statusCode: 409,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('detecta respuestas JSON inválidas', async () => {
    const fetchMock = vi.fn(async () => new Response('no-es-json', { status: 200 }));
    const client = createTestClient(fetchMock);

    await expect(client.getJson('health')).rejects.toMatchObject({ kind: 'invalid-response' });
  });

  it('convierte errores de red en ApiError de red', async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError('fetch failed');
    });
    const client = createTestClient(fetchMock);

    await expect(client.getJson('health')).rejects.toMatchObject({ kind: 'network' });
  });

  it('aborta y reporta timeout cuando la petición tarda demasiado', async () => {
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );
    const client = createTestClient(fetchMock, 10);

    await expect(client.getJson('health')).rejects.toMatchObject({ kind: 'timeout' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('rechaza cuerpos no serializables a JSON', async () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const fetchMock = vi.fn(async () => jsonResponse({}));
    const client = createTestClient(fetchMock);

    await expect(client.postJson('clients', cyclic)).rejects.toMatchObject({
      kind: 'invalid-request',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('mapStatusToApiError', () => {
  it.each([
    [400, 'validation'],
    [422, 'validation'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [404, 'not-found'],
    [409, 'conflict'],
    [500, 'server'],
    [503, 'server'],
    [418, 'unexpected-status'],
  ])('mapea %i a %s', (status, kind) => {
    const error = mapStatusToApiError(status);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.kind).toBe(kind);
    expect(error.statusCode).toBe(status);
    expect(error.userMessage.length).toBeGreaterThan(0);
  });
});
