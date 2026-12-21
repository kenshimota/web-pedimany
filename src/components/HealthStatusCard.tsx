import { useEffect, useState } from 'react';

import { ApiError } from '../core/api/apiErrors';
import type { HealthChecker, HealthReport } from '../core/api/healthService';

/** Estado interno de la verificación de salud del API. */
type HealthState =
  | { readonly phase: 'loading' }
  | { readonly phase: 'ready'; readonly report: HealthReport }
  | { readonly phase: 'error'; readonly message: string }
  | { readonly phase: 'unconfigured' };

/** Propiedades de la tarjeta de estado del API. */
export interface HealthStatusCardProps {
  /** Verificador de salud inyectable; si falta, se muestra sin verificación. */
  readonly healthChecker?: HealthChecker;
}

/**
 * Determina el tono visual y la etiqueta accesible de un reporte de salud.
 *
 * @param report - Reporte devuelto por el API.
 * @returns Tono visual, etiqueta y detalle del estado.
 */
function describeHealth(report: HealthReport): {
  readonly tone: 'ok' | 'warning';
  readonly label: string;
  readonly detail: string;
} {
  if (report.status === 'ok' && report.database === 'connected') {
    return {
      tone: 'ok',
      label: 'Disponible',
      detail: 'El API y la base de datos responden correctamente.',
    };
  }
  if (report.status === 'degraded' || report.database === 'disconnected') {
    return {
      tone: 'warning',
      label: 'Atención',
      detail: 'El API responde, pero la base de datos no está conectada.',
    };
  }
  return {
    tone: 'warning',
    label: 'Estado inesperado',
    detail: `El API reportó estado "${report.status}" y base de datos "${report.database}".`,
  };
}

/**
 * Muestra el estado de conexión con el API y permite reintentar la verificación.
 *
 * @param props - Verificador de salud inyectable.
 * @returns Tarjeta con carga, éxito, advertencia o error accionable.
 */
export function HealthStatusCard({ healthChecker }: HealthStatusCardProps) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<HealthState>(() =>
    healthChecker ? { phase: 'loading' } : { phase: 'unconfigured' },
  );

  useEffect(() => {
    if (!healthChecker) {
      return undefined;
    }
    let active = true;
    healthChecker
      .check()
      .then((report) => {
        if (active) {
          setState({ phase: 'ready', report });
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        const message =
          error instanceof ApiError
            ? error.userMessage
            : 'No pudimos verificar el estado del API. Intenta nuevamente.';
        setState({ phase: 'error', message });
      });
    return () => {
      active = false;
    };
  }, [healthChecker, attempt]);

  return (
    <section className="card health-card" aria-labelledby="health-card-title">
      <div className="health-card__header">
        <h2 id="health-card-title" className="health-card__title">
          Estado del API
        </h2>
        <HealthBadge state={state} />
      </div>
      <div className="health-card__content">
        <HealthDetails state={state} />
        <button
          type="button"
          className="button"
          onClick={() => {
            setState({ phase: 'loading' });
            setAttempt((current) => current + 1);
          }}
          disabled={state.phase === 'loading' || state.phase === 'unconfigured'}
        >
          {state.phase === 'loading' ? 'Verificando…' : 'Volver a verificar'}
        </button>
      </div>
    </section>
  );
}

/**
 * Dibuja la etiqueta semántica del estado de salud.
 *
 * @param props - Estado actual de la verificación.
 * @returns Insignia con tono y texto accesible.
 */
function HealthBadge({ state }: { readonly state: HealthState }) {
  if (state.phase === 'loading') {
    return (
      <span className="status-badge">
        <span className="status-badge__dot" aria-hidden="true" />
        Verificando
      </span>
    );
  }
  if (state.phase === 'ready') {
    const descriptor = describeHealth(state.report);
    return (
      <span className={`status-badge status-badge--${descriptor.tone}`}>
        <span className="status-badge__dot" aria-hidden="true" />
        {descriptor.label}
      </span>
    );
  }
  if (state.phase === 'error') {
    return (
      <span className="status-badge status-badge--error">
        <span className="status-badge__dot" aria-hidden="true" />
        Sin conexión
      </span>
    );
  }
  return (
    <span className="status-badge">
      <span className="status-badge__dot" aria-hidden="true" />
      Sin configurar
    </span>
  );
}

/**
 * Dibuja el detalle textual del estado de salud.
 *
 * @param props - Estado actual de la verificación.
 * @returns Mensaje seguro y accionable para la usuaria.
 */
function HealthDetails({ state }: { readonly state: HealthState }) {
  if (state.phase === 'loading') {
    return (
      <p className="health-card__hint" role="status">
        Consultando el estado del API…
      </p>
    );
  }
  if (state.phase === 'ready') {
    return (
      <p className="health-card__message" role="status">
        {describeHealth(state.report).detail}
      </p>
    );
  }
  if (state.phase === 'error') {
    return (
      <p className="health-card__message" role="alert">
        {state.message}
      </p>
    );
  }
  return (
    <p className="health-card__hint" role="status">
      No hay un verificador de salud configurado en este entorno.
    </p>
  );
}
