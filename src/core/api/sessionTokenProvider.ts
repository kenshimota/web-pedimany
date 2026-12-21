/** Proveedor inyectable del token de sesión para las peticiones al API. */
export interface SessionTokenProvider {
  /**
   * Devuelve el token vigente o `null` cuando no hay sesión activa.
   *
   * @returns Token de autorización o `null`.
   */
  getToken(): Promise<string | null>;
}

/** Proveedor sin sesión usado hasta implementar el flujo de autenticación. */
export const noSessionTokenProvider: SessionTokenProvider = {
  /**
   * Devuelve siempre `null` porque aún no existe autenticación.
   *
   * @returns `null`.
   */
  async getToken(): Promise<string | null> {
    return null;
  },
};
