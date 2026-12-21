/** Milisegundos por defecto antes de abortar una petición al API. */
export const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;

const API_VERSION_SUFFIX = '/api/v1';
const LOCAL_DEV_HOSTS = new Set(['localhost', '127.0.0.1', '10.0.2.2', '::1', '[::1]']);

/** Error de configuración de entorno con mensaje seguro para la usuaria. */
export class AppConfigError extends Error {
  /**
   * Crea un error de configuración legible.
   *
   * @param message - Mensaje que explica cómo corregir la variable de entorno.
   */
  constructor(message: string) {
    super(message);
    this.name = 'AppConfigError';
  }
}

/** Configuración inmutable de la aplicación leída desde `import.meta.env`. */
export interface AppConfig {
  /** URL base validada del API, sin `/api/v1`; vacía significa mismo origen. */
  readonly apiBaseUrl: string;
  /** Tiempo máximo de espera de cada petición al API en milisegundos. */
  readonly requestTimeoutMs: number;
}

/** Fuente mínima de variables de entorno para facilitar pruebas sin Vite. */
export interface EnvironmentSource {
  /** Variable que define la URL base del API. */
  readonly VITE_API_BASE_URL?: string | undefined;
}

/** Opciones opcionales para construir la configuración. */
export interface LoadConfigOptions {
  /** Sobrescribe el timeout por defecto en milisegundos. */
  readonly requestTimeoutMs?: number;
}

/**
 * Indica si un texto contiene caracteres de control no imprimibles.
 *
 * @param value - Texto a inspeccionar.
 * @returns `true` si contiene algún carácter de control.
 */
function containsControlCharacter(value: string): boolean {
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Determina si un segmento decodificado de ruta puede facilitar traversal.
 *
 * @param segment - Segmento ya decodificado.
 * @returns `true` si el segmento es inseguro.
 */
function isUnsafePathSegment(segment: string): boolean {
  return (
    segment === '.' ||
    segment === '..' ||
    segment.includes('/') ||
    segment.includes('\\') ||
    containsControlCharacter(segment)
  );
}

/**
 * Crea el error seguro usado cuando la ruta base contiene componentes prohibidos.
 *
 * @returns Instancia de error de configuración.
 */
function invalidPathError(): AppConfigError {
  return new AppConfigError('VITE_API_BASE_URL contiene una ruta inválida.');
}

/**
 * Rechaza barras dobles, segmentos `.`/`..` y caracteres de control en la ruta.
 *
 * @param rawPath - Ruta sin procesar tomada de la configuración.
 */
function validateRawPath(rawPath: string): void {
  if (rawPath.includes('//')) {
    throw invalidPathError();
  }
  for (const segment of rawPath.split('/')) {
    if (segment === '') {
      continue;
    }
    let decoded: string;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      throw invalidPathError();
    }
    if (isUnsafePathSegment(decoded)) {
      throw invalidPathError();
    }
  }
}

/**
 * Quita barras finales y el sufijo `/api/v1` de una ruta normalizada.
 *
 * @param path - Ruta a normalizar.
 * @returns Ruta normalizada sin barras finales.
 */
function normalizePath(path: string): string {
  let normalized = path;
  while (normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  if (normalized.endsWith(API_VERSION_SUFFIX)) {
    normalized = normalized.slice(0, -API_VERSION_SUFFIX.length);
  }
  while (normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
}

/**
 * Valida la ruta de una URL absoluta antes de que `URL` resuelva segmentos.
 *
 * @param rawUrl - URL absoluta sin procesar.
 */
function validateRawAbsoluteUrl(rawUrl: string): void {
  const schemeSeparator = rawUrl.indexOf('://');
  if (schemeSeparator < 0) {
    return;
  }
  const authorityAndRest = rawUrl.slice(schemeSeparator + 3);
  const authorityEnd = authorityAndRest.search(/[/?#]/);
  if (authorityEnd < 0 || authorityAndRest[authorityEnd] !== '/') {
    return;
  }
  const pathAndRest = authorityAndRest.slice(authorityEnd);
  const pathEnd = pathAndRest.search(/[?#]/);
  const rawPath = pathEnd < 0 ? pathAndRest : pathAndRest.slice(0, pathEnd);
  validateRawPath(rawPath);
}

/**
 * Comprueba si un hostname corresponde a un entorno local de desarrollo.
 *
 * @param hostname - Hostname normalizado por `URL`.
 * @returns `true` si se permite HTTP sin TLS.
 */
function isLocalDevelopmentHost(hostname: string): boolean {
  return LOCAL_DEV_HOSTS.has(hostname.toLowerCase());
}

/**
 * Valida y normaliza una URL base relativa al mismo origen.
 *
 * @param rawUrl - Ruta relativa que comienza con `/`.
 * @returns Ruta base normalizada; cadena vacía para el origen raíz.
 */
function parseRelativeBaseUrl(rawUrl: string): string {
  if (rawUrl.startsWith('//')) {
    throw invalidPathError();
  }
  if (rawUrl.includes('?') || rawUrl.includes('#')) {
    throw new AppConfigError(
      'VITE_API_BASE_URL no debe incluir parámetros de consulta ni fragmentos.',
    );
  }
  validateRawPath(rawUrl);
  return normalizePath(rawUrl);
}

/**
 * Valida y normaliza una URL absoluta del API.
 *
 * @param rawUrl - URL absoluta sin procesar.
 * @returns URL base sin barras finales ni sufijo `/api/v1`.
 */
function parseAbsoluteBaseUrl(rawUrl: string): string {
  validateRawAbsoluteUrl(rawUrl);
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new AppConfigError(
      'VITE_API_BASE_URL no es una URL válida. Usa una URL como https://tu-api.example.com o /.',
    );
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new AppConfigError('VITE_API_BASE_URL debe usar http o https.');
  }
  if (parsed.username !== '' || parsed.password !== '') {
    throw new AppConfigError(
      'VITE_API_BASE_URL no debe incluir credenciales: usuario, contraseña ni tokens.',
    );
  }
  if (parsed.search !== '' || parsed.hash !== '') {
    throw new AppConfigError(
      'VITE_API_BASE_URL no debe incluir parámetros de consulta ni fragmentos.',
    );
  }
  validateRawPath(parsed.pathname);
  if (parsed.protocol === 'http:' && !isLocalDevelopmentHost(parsed.hostname)) {
    throw new AppConfigError(
      'VITE_API_BASE_URL debe usar HTTPS. Solo se permite HTTP en localhost para desarrollo local.',
    );
  }
  return `${parsed.origin}${normalizePath(parsed.pathname)}`;
}

/**
 * Valida y normaliza una URL base sin procesar.
 *
 * Acepta una ruta relativa al mismo origen (`/` o `/prefijo`) o una URL
 * absoluta HTTP(S); normaliza barras finales y el sufijo `/api/v1`.
 *
 * @param rawApiBaseUrl - Valor crudo de `VITE_API_BASE_URL`.
 * @returns URL base normalizada.
 */
export function parseApiBaseUrl(rawApiBaseUrl: string | undefined): string {
  const trimmed = (rawApiBaseUrl ?? '').trim();
  if (trimmed === '') {
    throw new AppConfigError(
      'VITE_API_BASE_URL no está configurada. Copia .env.example a .env y define la URL base del API.',
    );
  }
  if (trimmed.startsWith('/')) {
    return parseRelativeBaseUrl(trimmed);
  }
  return parseAbsoluteBaseUrl(trimmed);
}

/**
 * Lee el entorno de Vite y devuelve la configuración validada de la app.
 *
 * @param source - Variables de entorno; por defecto `import.meta.env`.
 * @param options - Opciones opcionales como el timeout de peticiones.
 * @returns Configuración validada.
 */
export function loadAppConfig(
  source: EnvironmentSource = import.meta.env,
  options: LoadConfigOptions = {},
): AppConfig {
  const requestTimeoutMs = options.requestTimeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
  if (!Number.isFinite(requestTimeoutMs) || requestTimeoutMs <= 0) {
    throw new AppConfigError('El timeout de peticiones debe ser mayor que cero.');
  }
  return {
    apiBaseUrl: parseApiBaseUrl(source.VITE_API_BASE_URL),
    requestTimeoutMs,
  };
}
