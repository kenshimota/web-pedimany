const FEATURES = [
  {
    title: 'Agenda de citas',
    description: 'Solicitudes, aprobaciones, reprogramaciones y control de asistencia por tienda.',
  },
  {
    title: 'Clientas por tienda',
    description: 'Fichas, contacto e historial de clientas vinculadas a una o varias tiendas.',
  },
  {
    title: 'Catálogo de servicios',
    description: 'Categorías, precios y duración de los servicios disponibles en cada tienda.',
  },
  {
    title: 'Servicios y pagos',
    description: 'Servicios emitidos, pagos parciales y saldos pendientes sin perder trazabilidad.',
  },
] as const;

/**
 * Presenta los módulos principales que administra Pedimany.
 *
 * @returns Sección con la cuadrícula de módulos de la app.
 */
export function FeatureGrid() {
  return (
    <section aria-labelledby="features-title">
      <h2 id="features-title" className="section-heading">
        Lo que administras en Pedimany
      </h2>
      <p className="section-subtitle">
        Una base clara para gestionar citas, equipos y cobros por tienda.
      </p>
      <ul className="feature-grid">
        {FEATURES.map((feature) => (
          <li key={feature.title} className="card feature-card">
            <h3 className="feature-card__title">{feature.title}</h3>
            <p className="feature-card__description">{feature.description}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
