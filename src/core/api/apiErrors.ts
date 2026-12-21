/** Categorías de error de dominio producidas por el cliente del API. */
export type ApiErrorKind =
  | 'validation'
  | 'unauthorized'
  | 'forbidden'
  | 'not-found'
  | 'conflict'
  | 'server'
  | 'network'
  | 'timeout'
  | 'invalid-response'
  | 'unexpected-status'
  | 'invalid-request';

/** Error de dominio con mensaje seguro para mostrar a la usuaria. */
export class ApiError extends Error {
  /** Categoría del error para ramificar la interfaz. */
  readonly kind: ApiErrorKind;
  /** Mensaje accionable y seguro; nunca expone trazas ni detalles internos. */
  readonly userMessage: string;
  /** Código HTTP asociado cuando la falla proviene de una respuesta del API. */
  readonly statusCode: number | undefined;

  /**
   * Crea un error de dominio del API.
   *
   * @param kind - Categoría del error.
   * @param userMessage - Mensaje seguro para la usuaria.
   * @param statusCode - Código HTTP opcional.
   */
  constructor(kind: ApiErrorKind, userMessage: string, statusCode?: number) {
    super(userMessage);
    this.name = 'ApiError';
    this.kind = kind;
    this.userMessage = userMessage;
    this.statusCode = statusCode;
  }
}

/**
 * Traduce un código HTTP de error a un error de dominio tipificado.
 *
 * @param status - Código HTTP recibido fuera del rango 2xx.
 * @returns Error de dominio con mensaje accionable.
 */
export function mapStatusToApiError(status: number): ApiError {
  if (status === 400 || status === 422) {
    return new ApiError(
      'validation',
      'Revisa los datos ingresados: hay campos inválidos o incompletos.',
      status,
    );
  }
  if (status === 401) {
    return new ApiError(
      'unauthorized',
      'Tu sesión expiró o no es válida. Vuelve a iniciar sesión.',
      status,
    );
  }
  if (status === 403) {
    return new ApiError(
      'forbidden',
      'No tienes permisos para realizar esta acción en esta tienda.',
      status,
    );
  }
  if (status === 404) {
    return new ApiError('not-found', 'No encontramos el recurso solicitado.', status);
  }
  if (status === 409) {
    return new ApiError(
      'conflict',
      'Ya existe un registro con esos datos o el horario se solapa.',
      status,
    );
  }
  if (status >= 500) {
    return new ApiError(
      'server',
      'El servicio no está disponible en este momento. Intenta nuevamente más tarde.',
      status,
    );
  }
  return new ApiError(
    'unexpected-status',
    'No pudimos completar la solicitud. Intenta nuevamente.',
    status,
  );
}
