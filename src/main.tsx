import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';

import App from './App';
import { AppConfigError, loadAppConfig } from './config/env';
import { ApiClient } from './core/api/apiClient';
import { HealthService } from './core/api/healthService';
import './styles/tokens.css';
import './styles/base.css';

/**
 * Monta la aplicación, configura el cliente API y registra el service worker PWA.
 */
function bootstrap(): void {
  if (import.meta.env.PROD) {
    registerSW({ immediate: true });
  }
  const rootElement = document.getElementById('root');
  if (!rootElement) {
    throw new Error('No se encontró el elemento raíz de la aplicación.');
  }
  const root = createRoot(rootElement);
  try {
    const config = loadAppConfig();
    const apiClient = new ApiClient({ config });
    const healthChecker = new HealthService(apiClient);
    root.render(
      <StrictMode>
        <App healthChecker={healthChecker} />
      </StrictMode>,
    );
  } catch (error) {
    const message =
      error instanceof AppConfigError
        ? error.message
        : 'No pudimos iniciar la aplicación. Revisa la configuración e intenta nuevamente.';
    root.render(
      <StrictMode>
        <App configError={message} />
      </StrictMode>,
    );
  }
}

bootstrap();
