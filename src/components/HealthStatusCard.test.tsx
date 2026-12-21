import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ApiError } from '../core/api/apiErrors';
import type { HealthChecker, HealthReport } from '../core/api/healthService';
import { HealthStatusCard } from './HealthStatusCard';

describe('HealthStatusCard', () => {
  it('muestra el estado disponible cuando el reporte es ok', async () => {
    const check = vi.fn(async (): Promise<HealthReport> => ({
      status: 'ok',
      database: 'connected',
    }));
    const healthChecker: HealthChecker = { check };

    render(<HealthStatusCard healthChecker={healthChecker} />);

    expect(await screen.findByText(/responden correctamente/)).toBeInTheDocument();
    expect(screen.getByText('Disponible')).toBeInTheDocument();
    expect(check).toHaveBeenCalledTimes(1);
  });

  it('muestra advertencia cuando PostgreSQL está desconectado', async () => {
    const healthChecker: HealthChecker = {
      async check() {
        return { status: 'degraded', database: 'disconnected' };
      },
    };

    render(<HealthStatusCard healthChecker={healthChecker} />);

    expect(await screen.findByText(/base de datos no está conectada/)).toBeInTheDocument();
    expect(screen.getByText('Atención')).toBeInTheDocument();
  });

  it('muestra error seguro y permite reintentar la verificación', async () => {
    const user = userEvent.setup();
    const check = vi
      .fn<() => Promise<HealthReport>>()
      .mockRejectedValueOnce(new ApiError('network', 'Sin conexión con el servidor.'))
      .mockResolvedValueOnce({ status: 'ok', database: 'connected' });
    const healthChecker: HealthChecker = { check };

    render(<HealthStatusCard healthChecker={healthChecker} />);

    expect(await screen.findByText('Sin conexión con el servidor.')).toBeInTheDocument();
    expect(screen.getByText('Sin conexión')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Volver a verificar' }));

    expect(await screen.findByText(/responden correctamente/)).toBeInTheDocument();
    expect(check).toHaveBeenCalledTimes(2);
  });

  it('informa cuando no hay verificador configurado', () => {
    render(<HealthStatusCard />);

    expect(screen.getByText('Sin configurar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Volver a verificar' })).toBeDisabled();
  });
});
