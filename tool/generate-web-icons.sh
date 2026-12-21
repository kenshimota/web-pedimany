#!/usr/bin/env bash
# Genera los iconos web/PWA de Pedimany a partir del icono de marca.
# Requiere ImageMagick (magick).
set -euo pipefail

script_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd -- "${script_dir}/.." && pwd)"

brand_icon="${repo_root}/public/brand/pedimany-icon.png"
icons_dir="${repo_root}/public/icons"

if ! command -v magick >/dev/null 2>&1; then
  echo "No se encontró ImageMagick (magick)." >&2
  exit 1
fi
if [[ ! -f "${brand_icon}" ]]; then
  echo "No se encontró el icono de marca en ${brand_icon}." >&2
  exit 1
fi

mkdir -p "${icons_dir}"

magick "${brand_icon}" -resize 32x32 -strip "PNG24:${icons_dir}/favicon-32.png"
magick "${brand_icon}" -resize 180x180 -strip "PNG24:${icons_dir}/apple-touch-icon.png"
magick "${brand_icon}" -resize 192x192 -strip "PNG24:${icons_dir}/icon-192.png"
magick "${brand_icon}" -resize 512x512 -strip "PNG24:${icons_dir}/icon-512.png"

# Icono maskable: el sello queda dentro de la zona segura del 80%.
magick "${brand_icon}" -resize 410x410 -background white -gravity center \
  -extent 512x512 -strip "PNG24:${icons_dir}/maskable-512.png"

echo "Iconos web/PWA de Pedimany generados correctamente."
