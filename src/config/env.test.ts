import { describe, expect, it } from 'vitest';

import { AppConfigError, DEFAULT_REQUEST_TIMEOUT_MS, loadAppConfig, parseApiBaseUrl } from './env';

describe('parseApiBaseUrl', () => {
  it('normaliza barras finales y el sufijo /api/v1 en URLs absolutas', () => {
    expect(parseApiBaseUrl('https://API.Example.Test/')).toBe('https://api.example.test');
    expect(parseApiBaseUrl('https://api.example.test/api/v1/')).toBe('https://api.example.test');
    expect(parseApiBaseUrl('https://api.example.test/pedimany/api/v1')).toBe(
      'https://api.example.test/pedimany',
    );
  });

  it('normaliza rutas relativas al mismo origen', () => {
    expect(parseApiBaseUrl('/')).toBe('');
    expect(parseApiBaseUrl('/api/v1/')).toBe('');
    expect(parseApiBaseUrl('/pedimany/api/v1/')).toBe('/pedimany');
    expect(parseApiBaseUrl(' /api ')).toBe('/api');
  });

  it('permite HTTP solo en hosts locales de desarrollo', () => {
    expect(parseApiBaseUrl('http://localhost:3000')).toBe('http://localhost:3000');
    expect(parseApiBaseUrl('http://127.0.0.1:3000')).toBe('http://127.0.0.1:3000');
    expect(parseApiBaseUrl('http://[::1]:3000')).toBe('http://[::1]:3000');
    expect(() => parseApiBaseUrl('http://api.example.test')).toThrow(AppConfigError);
  });

  it('rechaza valores ausentes, inválidos o protocolos no permitidos', () => {
    expect(() => parseApiBaseUrl(undefined)).toThrow(/no está configurada/);
    expect(() => parseApiBaseUrl('   ')).toThrow(/no está configurada/);
    expect(() => parseApiBaseUrl('api')).toThrow(AppConfigError);
    expect(() => parseApiBaseUrl('ftp://api.example.test')).toThrow(AppConfigError);
    expect(() => parseApiBaseUrl('//evil.example.test')).toThrow(AppConfigError);
  });

  it('rechaza credenciales, query, fragmentos y traversal de ruta', () => {
    expect(() => parseApiBaseUrl('https://user:pass@api.example.test')).toThrow(/credenciales/);
    expect(() => parseApiBaseUrl('https://api.example.test?x=1')).toThrow(/consulta/);
    expect(() => parseApiBaseUrl('https://api.example.test#secreto')).toThrow(/fragmentos/);
    expect(() => parseApiBaseUrl('https://api.example.test/a/../b')).toThrow(/ruta inválida/);
    expect(() => parseApiBaseUrl('https://api.example.test/a/%2e%2e/b')).toThrow(/ruta inválida/);
    expect(() => parseApiBaseUrl('https://api.example.test/a//b')).toThrow(/ruta inválida/);
    expect(() => parseApiBaseUrl('/api/../admin')).toThrow(AppConfigError);
    expect(() => parseApiBaseUrl('/api?x=1')).toThrow(AppConfigError);
  });
});

describe('loadAppConfig', () => {
  it('lee la URL base inyectada y aplica el timeout por defecto', () => {
    const config = loadAppConfig({ VITE_API_BASE_URL: 'https://api.example.test/api/v1/' });
    expect(config).toEqual({
      apiBaseUrl: 'https://api.example.test',
      requestTimeoutMs: DEFAULT_REQUEST_TIMEOUT_MS,
    });
  });

  it('acepta timeout personalizado y rechaza valores no positivos', () => {
    const config = loadAppConfig({ VITE_API_BASE_URL: '/' }, { requestTimeoutMs: 3000 });
    expect(config.requestTimeoutMs).toBe(3000);
    expect(() => loadAppConfig({ VITE_API_BASE_URL: '/' }, { requestTimeoutMs: 0 })).toThrow(
      /mayor que cero/,
    );
    expect(() => loadAppConfig({ VITE_API_BASE_URL: '/' }, { requestTimeoutMs: -5 })).toThrow(
      /mayor que cero/,
    );
  });
});
