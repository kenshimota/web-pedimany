import type { ApiClient } from './apiClient';
import { ApiError } from './apiErrors';

/** Reporte tipificado de salud del API y de PostgreSQL. */
export interface HealthReport {
  /** Estado general del API (`ok` o `degraded`). */
  readonly status: string;
  /** Estado de conexión a PostgreSQL (`connected` o `disconnected`). */
  readonly database: string;
}

/** Contrato para consultar la salud del API y de PostgreSQL. */
export interface HealthChecker {
  /**
   * Ejecuta la verificación de salud y devuelve el reporte tipificado.
   *
   * @returns Reporte de salud del API.
   */
  check(): Promise<HealthReport>;
}

/**
 * Lee una cadena no vacía de un objeto JSON con longitud máxima.
 *
 * @param json - Objeto JSON a inspeccionar.
 * @param key - Clave a leer.
 * @param maxLength - Longitud máxima aceptada.
 * @returns Cadena recortada o `null` si falta o es inválida.
 */
function readString(json: Record<string, unknown>, key: string, maxLength = 60): string | null {
  const value = json[key];
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    return null;
  }
  return trimmed.length <= maxLength ? trimmed : trimmed.slice(0, maxLength);
}

/**
 * Convierte un JSON desconocido en un reporte de salud defendido ante tipos raros.
 *
 * @param value - Valor devuelto por el API.
 * @returns Reporte de salud validado.
 */
export function parseHealthReport(value: unknown): HealthReport {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new ApiError('invalid-response', 'Recibimos una respuesta inesperada del servidor.');
  }
  const json = value as Record<string, unknown>;
  const status = readString(json, 'status');
  const database = readString(json, 'database');
  if (status === null || database === null) {
    throw new ApiError('invalid-response', 'Recibimos una respuesta inesperada del servidor.');
  }
  return { status, database };
}

/**
 * Servicio de salud respaldado por `ApiClient` sobre `GET /api/v1/health`.
 */
export class HealthService implements HealthChecker {
  private readonly client: ApiClient;

  /**
   * Crea el servicio de salud con el cliente API inyectado.
   *
   * @param client - Cliente API centralizado.
   */
  constructor(client: ApiClient) {
    this.client = client;
  }

  /**
   * Consulta `GET /api/v1/health`.
   *
   * Un estado 503 se interpreta como API disponible con PostgreSQL
   * desconectado; otros errores se propagan como `ApiError`.
   *
   * @returns Reporte de salud del API.
   */
  async check(): Promise<HealthReport> {
    try {
      const json = await this.client.getJson<unknown>('health');
      return parseHealthReport(json);
    } catch (error) {
      if (error instanceof ApiError && error.kind === 'server' && error.statusCode === 503) {
        return { status: 'degraded', database: 'disconnected' };
      }
      throw error;
    }
  }
}
