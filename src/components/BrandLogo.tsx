/** Variantes publicadas del sello de Pedimany. */
export type BrandLogoVariant = 'standard' | 'dark';

/** Propiedades del componente de logo de marca. */
export interface BrandLogoProps {
  /** Variante `standard` para fondos claros o `dark` para fondos navy. */
  readonly variant?: BrandLogoVariant;
  /** Tamaño cuadrado del sello en píxeles. */
  readonly size?: number;
  /** Si es decorativo, se oculta a lectores de pantalla. */
  readonly decorative?: boolean;
  /** Texto alternativo cuando no es decorativo. */
  readonly alt?: string;
  /** Clase CSS adicional para el elemento de imagen. */
  readonly className?: string;
}

/**
 * Muestra el sello oficial de Pedimany sin recolorear ni deformar.
 *
 * @param props - Variante, tamaño y accesibilidad del sello.
 * @returns Elemento de imagen con el logo de marca.
 */
export function BrandLogo({
  variant = 'standard',
  size = 40,
  decorative = false,
  alt,
  className,
}: BrandLogoProps) {
  const baseUrl = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  const fileName = variant === 'dark' ? 'pedimany-logo-dark.png' : 'pedimany-logo.png';
  const resolvedAlt = decorative ? '' : (alt ?? 'Pedimany');
  const classes = className ? `brand-logo ${className}` : 'brand-logo';

  return (
    <img
      className={classes}
      src={`${baseUrl}brand/${fileName}`}
      width={size}
      height={size}
      alt={resolvedAlt}
      aria-hidden={decorative ? true : undefined}
      style={{ width: size, height: size, flexShrink: 0 }}
      draggable={false}
    />
  );
}
