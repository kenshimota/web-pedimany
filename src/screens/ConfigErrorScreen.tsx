import { BrandLogo } from '../components/BrandLogo';

/** Propiedades de la pantalla de error de configuración. */
export interface ConfigErrorScreenProps {
  /** Mensaje seguro que explica cómo corregir la configuración. */
  readonly message: string;
}

/**
 * Muestra un aviso claro cuando falta o es inválida la configuración del API.
 *
 * @param props - Mensaje seguro de configuración.
 * @returns Pantalla centrada con el aviso y la ayuda para corregirlo.
 */
export function ConfigErrorScreen({ message }: ConfigErrorScreenProps) {
  return (
    <main className="config-error">
      <section className="card config-error__card" aria-labelledby="config-error-title">
        <div className="config-error__brand">
          <BrandLogo size={40} decorative />
          <span>Pedimany</span>
        </div>
        <h1 id="config-error-title" className="config-error__title">
          Configuración pendiente
        </h1>
        <p className="config-error__message" role="alert">
          {message}
        </p>
        <p className="config-error__hint">
          Revisa el archivo <code>.env</code> tomando como base <code>.env.example</code> y vuelve a
          iniciar la aplicación.
        </p>
      </section>
    </main>
  );
}
