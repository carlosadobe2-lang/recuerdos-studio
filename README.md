# Recuerdos Studio

Editor web de presentaciones audiovisuales para quinceaños, cumpleaños, bodas, homenajes y videos de recuerdos.

## Ejecutar localmente
Por usar módulos ES y FFmpeg.wasm, se recomienda servir el proyecto desde un servidor HTTP (no abrir `index.html` directamente).

```bash
python3 -m http.server 8080
```
Abrí http://localhost:8080

## Publicar gratis
1. Creá un repositorio público en GitHub.
2. Subí todos los archivos de esta carpeta a la raíz del repositorio.
3. En GitHub: Settings → Pages → Deploy from a branch → `main` → `/ (root)`.
4. Guardá. GitHub Pages publicará la aplicación en unos minutos.

## Funciones incluidas
- Importación múltiple de fotografías.
- Línea de tiempo con reordenamiento por arrastrar y soltar.
- Duración individual por fotografía.
- Transiciones configurables: fundido, barrido, zoom y corte.
- Aplicación automática de un estilo de transiciones.
- Formatos horizontal 16:9, vertical 9:16 y cuadrado 1:1.
- Música de fondo y control de volumen.
- Exportación MP4 H.264 con resolución, FPS, bitrate y CRF configurables.
- Procesamiento local en el navegador.

## Consideraciones
La exportación utiliza FFmpeg.wasm desde CDN. El primer uso descarga el motor y puede tardar. El render de cientos de fotos en 4K consume bastante RAM; para equipos modestos se recomienda 1080p o 720p. La exportación funciona en navegadores modernos con soporte para WebAssembly y SharedArrayBuffer según el entorno. Este MVP no incluye todavía proyectos en la nube, títulos animados, múltiples pistas de video ni edición avanzada de audio.