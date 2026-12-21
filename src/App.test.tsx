import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';

describe('App', () => {
  it('muestra la pantalla inicial con la marca y los módulos', () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Pedimany' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Agenda de citas' })).toBeInTheDocument();
    expect(screen.getByText('Sin configurar')).toBeInTheDocument();
  });

  it('muestra el aviso de configuración pendiente cuando falta el entorno', () => {
    render(<App configError="VITE_API_BASE_URL no está configurada." />);

    expect(screen.getByRole('heading', { name: 'Configuración pendiente' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('VITE_API_BASE_URL no está configurada.');
  });
});
