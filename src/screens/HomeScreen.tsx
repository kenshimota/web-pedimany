import { BrandLogo } from '../components/BrandLogo';
import { FeatureGrid } from '../components/FeatureGrid';
import { HealthStatusCard } from '../components/HealthStatusCard';
import type { HealthChecker } from '../core/api/healthService';

/** Propiedades de la pantalla inicial de Pedimany. */
export interface HomeScreenProps {
  /** Verificador de salud del API que alimenta la tarjeta de estado. */
  readonly healthChecker?: HealthChecker;
}

/**
 * Pantalla inicial web/PWA con la identidad visual y el estado del API.
 *
 * @param props - Verificador de salud inyectable.
 * @returns Maquetación principal de la aplicación.
 */
export function HomeScreen({ healthChecker }: HomeScreenProps) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-header__brand">
            <BrandLogo size={32} decorative />
            <span>Pedimany</span>
          </div>
          <span className="app-header__tag">Web · PWA</span>
        </div>
      </header>

      <main className="app-main">
        <section className="hero on-navy" aria-labelledby="hero-title">
          <div className="hero__header">
            <BrandLogo size={64} variant="dark" decorative />
            <div>
              <h1 id="hero-title" className="hero__title">
                Pedimany
              </h1>
              <p className="hero__subtitle">Administración de tiendas de manicura</p>
            </div>
          </div>
          <p className="hero__copy">
            Organiza la agenda, las clientas y el cobro de servicios de cada tienda en un solo
            lugar, con una vista clara por sede y manicurista.
          </p>
          <div className="hero__accent" aria-hidden="true" />
        </section>

        <HealthStatusCard healthChecker={healthChecker} />
        <FeatureGrid />
      </main>
    </div>
  );
}
