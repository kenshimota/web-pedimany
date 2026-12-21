import type { HealthChecker } from './core/api/healthService';
import { ConfigErrorScreen } from './screens/ConfigErrorScreen';
import { HomeScreen } from './screens/HomeScreen';
import './App.css';

/** Propiedades raíz de la aplicación web de Pedimany. */
export interface AppProps {
  /** Mensaje de error de configuración; si existe, muestra la pantalla de aviso. */
  readonly configError?: string | null;
  /** Verificador de salud del API inyectable para pruebas y entorno real. */
  readonly healthChecker?: HealthChecker;
}

/**
 * Componente raíz que alterna entre la pantalla inicial y el aviso de configuración.
 *
 * @param props - Error de configuración y verificador de salud opcionales.
 * @returns Aplicación de Pedimany lista para renderizar.
 */
export function App({ configError, healthChecker }: AppProps) {
  if (configError) {
    return <ConfigErrorScreen message={configError} />;
  }
  return <HomeScreen healthChecker={healthChecker} />;
}

export default App;
