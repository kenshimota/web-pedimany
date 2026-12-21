import type { AppConfig } from '../../config/env';
import { ApiError, mapStatusToApiError } from './apiErrors';
import { noSessionTokenProvider, type SessionTokenProvider } from './sessionTokenProvider';

/** Valores permitidos como parámetros de consulta. */
export type QueryValue = string | number | boolean | undefined;

/** Opciones de una petición JSON al API. */
export interface RequestOptions {
  /** Parámetros de consulta opcionales; los `undefined` se omiten. */
  readonly query?: Readonly<Record<string, QueryValue>>;
  /** Cuerpo serializable a JSON para `POST`. */
  readonly body?: unknown;
}

/** Opciones de construcción del cliente API. */
export interface ApiClientOptions {
  /** Configuración validada del API. */
  readonly config: AppConfig;
  /** Proveedor de token de sesión; por defecto sin sesión. */
  readonly tokenProvider?: SessionTokenProvider;
  /** Implementación de `fetch` inyectable para pruebas. */
  readonly fetchImpl?: typeof fetch;
}

const INVALID_RESPONSE_MESSAGE = 'Recibimos una respuesta inesperada del servidor.';
const NETWORK_MESSAGE =
  'No pudimos conectarnos con el servidor. Revisa tu conexión e intenta nuevamente.';
const TIMEOUT_MESSAGE = 'El servidor tardó demasiado en responder. Intenta nuevamente.';

/**
 * Indica si un valor contiene caracteres de control no imprimibles.
 *
 * @param value - Texto a inspeccionar.
 * @returns `true` si contiene caracteres de control.
 */
function hasControlCharacter(value: string): boolean {
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Valida una ruta relativa bajo `/api/v1` antes de construir la URL.
 *
 * @param relativePath - Ruta relativa como `health` o `clients/123`.
 * @returns Ruta relativa saneada.
 */
function sanitizeRelativePath(relativePath: string): string {
  const trimmed = relativePath.trim();
  const unsafe =
    trimmed === '' ||
    trimmed.startsWith('/') ||
    trimmed.includes('?') ||
    trimmed.includes('#') ||
    trimmed.includes('\\') ||
    hasControlCharacter(trimmed);
  if (unsafe) {
    throw new ApiError('invalid-request', 'La ruta solicitada al API no es válida.');
  }
  for (const segment of trimmed.split('/')) {
    if (segment === '' || segment === '.' || segment === '..') {
      throw new ApiError('invalid-request', 'La ruta solicitada al API no es válida.');
    }
  }
  return trimmed;
}

/**
 * Serializa parámetros de consulta omitiendo valores `undefined`.
 *
 * @param query - Parámetros de consulta opcionales.
 * @returns Cadena de consulta sin `?` inicial, o cadena vacía.
 */
function buildQueryString(query: Readonly<Record<string, QueryValue>> | undefined): string {
  if (!query) {
    return '';
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.append(key, String(value));
    }
  }
  return params.toString();
}

/**
 * Construye la URL final versionada bajo `/api/v1`.
 *
 * @param apiBaseUrl - URL base normalizada del API.
 * @param relativePath - Ruta relativa saneada.
 * @param query - Parámetros de consulta opcionales.
 * @returns URL absoluta o relativa lista para `fetch`.
 */
export function buildApiUrl(
  apiBaseUrl: string,
  relativePath: string,
  query?: Readonly<Record<string, QueryValue>>,
): string {
  const safePath = sanitizeRelativePath(relativePath);
  const versionedPath = `api/v1/${safePath}`;
  let url: string;
  if (apiBaseUrl === '') {
    url = `/${versionedPath}`;
  } else if (apiBaseUrl.startsWith('/')) {
    url = `${apiBaseUrl}/${versionedPath}`;
  } else {
    url = new URL(versionedPath, `${apiBaseUrl}/`).toString();
  }
  const queryString = buildQueryString(query);
  return queryString ? `${url}?${queryString}` : url;
}

/**
 * Cliente HTTP centralizado que consume el API bajo `/api/v1`.
 *
 * Construye URLs seguras, adjunta el token de sesión, serializa JSON en
 * camelCase, aplica timeout y traduce fallas HTTP y de red a `ApiError`. No
 * reintenta automáticamente operaciones no idempotentes.
 */
export class ApiClient {
  private readonly apiBaseUrl: string;
  private readonly requestTimeoutMs: number;
  private readonly tokenProvider: SessionTokenProvider;
  private readonly fetchImpl: typeof fetch;

  /**
   * Crea el cliente con su configuración, proveedor de token y transporte.
   *
   * @param options - Configuración, proveedor de sesión y `fetch` inyectable.
   */
  constructor(options: ApiClientOptions) {
    this.apiBaseUrl = options.config.apiBaseUrl;
    this.requestTimeoutMs = options.config.requestTimeoutMs;
    this.tokenProvider = options.tokenProvider ?? noSessionTokenProvider;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  /**
   * Ejecuta `GET` sobre una ruta relativa y devuelve el JSON tipado.
   *
   * @param relativePath - Ruta relativa bajo `/api/v1`.
   * @param query - Parámetros de consulta opcionales.
   * @returns Cuerpo JSON parseado.
   */
  getJson<T>(relativePath: string, query?: Readonly<Record<string, QueryValue>>): Promise<T> {
    return this.sendJson<T>('GET', relativePath, { query });
  }

  /**
   * Ejecuta `POST` una sola vez y devuelve el JSON tipado de respuesta.
   *
   * @param relativePath - Ruta relativa bajo `/api/v1`.
   * @param body - Cuerpo serializable a JSON.
   * @param query - Parámetros de consulta opcionales.
   * @returns Cuerpo JSON parseado.
   */
  postJson<T>(
    relativePath: string,
    body?: unknown,
    query?: Readonly<Record<string, QueryValue>>,
  ): Promise<T> {
    return this.sendJson<T>('POST', relativePath, { body, query });
  }

  /**
   * Construye los headers de una petición, incluyendo sesión si existe.
   *
   * @param hasBody - Indica si la petición envía cuerpo JSON.
   * @returns Headers HTTP listos para `fetch`.
   */
  private async buildHeaders(hasBody: boolean): Promise<Record<string, string>> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (hasBody) {
      headers['Content-Type'] = 'application/json';
    }
    const token = await this.tokenProvider.getToken();
    const trimmedToken = typeof token === 'string' ? token.trim() : '';
    if (trimmedToken !== '' && !/\s/.test(trimmedToken) && !hasControlCharacter(trimmedToken)) {
      headers.Authorization = `Bearer ${trimmedToken}`;
    }
    return headers;
  }

  /**
   * Serializa el cuerpo como JSON o lanza un error seguro si no es posible.
   *
   * @param body - Cuerpo opcional de la petición.
   * @returns Cuerpo serializado o `undefined`.
   */
  private serializeBody(body: unknown): string | undefined {
    if (body === undefined) {
      return undefined;
    }
    try {
      return JSON.stringify(body);
    } catch {
      throw new ApiError('invalid-request', 'No pudimos preparar la solicitud.');
    }
  }

  /**
   * Ejecuta una petición JSON con timeout y mapeo de errores.
   *
   * @param method - Método HTTP (`GET` o `POST`).
   * @param relativePath - Ruta relativa bajo `/api/v1`.
   * @param options - Consulta y cuerpo opcionales.
   * @returns Cuerpo JSON parseado.
   */
  private async sendJson<T>(
    method: 'GET' | 'POST',
    relativePath: string,
    options: RequestOptions = {},
  ): Promise<T> {
    const url = buildApiUrl(this.apiBaseUrl, relativePath, options.query);
    const serializedBody = this.serializeBody(options.body);
    const headers = await this.buildHeaders(serializedBody !== undefined);
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.requestTimeoutMs);

    try {
      const response = await this.fetchImpl(url, {
        method,
        headers,
        body: serializedBody,
        signal: controller.signal,
      });
      const text = await response.text();
      if (response.status < 200 || response.status >= 300) {
        throw mapStatusToApiError(response.status);
      }
      if (text.trim() === '') {
        return {} as T;
      }
      try {
        return JSON.parse(text) as T;
      } catch {
        throw new ApiError('invalid-response', INVALID_RESPONSE_MESSAGE);
      }
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      if (controller.signal.aborted) {
        throw new ApiError('timeout', TIMEOUT_MESSAGE);
      }
      throw new ApiError('network', NETWORK_MESSAGE);
    } finally {
      clearTimeout(timeoutId);
    }
  }
}
