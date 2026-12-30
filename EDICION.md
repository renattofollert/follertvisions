# Follert Visions · Tus fotos

Usa una copia local de esta rama con Node 24 y las dependencias instaladas. Ejecuta `npm run dev` y abre `http://localhost:3000/Editor.html` en Chrome o Edge de escritorio. Si Vite indica otro puerto, usa ese puerto. El editor se queda fuera del sitio publicado.

1. En **Portada**, reemplaza una de las cuatro fotos o mueve la que prefieras al primer lugar. Las flechas ordenan las tomas. Ajusta el encuadre con los controles horizontal y vertical. El recorte depende de la proporción de la pantalla.
2. En **Fotos de Inicio**, cambia las cuatro fotos del mosaico. **Series del archivo** modifica las 13 fotos de sus series y **Arte** las 14 piezas de la esfera. Cada selección se edita por separado. Cambiar una foto conserva los datos de la serie. Revisa que la imagen corresponda al proyecto, al año y a los créditos.
3. Escribe un título cuando corresponda y describe la foto para lectores de pantalla. Para incorporar un archivo nuevo, usa JPG, PNG, AVIF o WebP. El navegador exporta una copia WebP de hasta 1920 píxeles por el lado largo.
4. Elige **Guardar en el proyecto** y selecciona la carpeta que contiene package.json. El editor escribe en public/fotos y contenido/fotos.json. Si cierras sin guardar, se descartan las ediciones de esa sesión. Los originales quedan intactos.
5. Revisa el resultado en Inicio, /archivo y /arte. Ejecuta `npm run verify`. Sube los archivos modificados y las copias WebP en uso mediante GitHub. Guardar no publica. Evita subir descartes o material privado al repositorio público.

Para añadir series nuevas, trabaja en src/data/photos.js. El editor reemplaza imágenes existentes. La aprobación de videos sigue en src/data/edicion.js. El enlace a Notas.html abre la edición del blog.

## Fuera de cuadro

La ruta /blog muestra el ensayo de Inicio mientras no haya publicaciones. Con una nota publicada, esa nota ocupa la portada. Siempre aparece Blog en el menú compartido. Notas y series reúne las cinco series fotográficas y las notas publicadas. Puedes buscar por texto y filtrar por tema.

Abre http://localhost:3000/Notas.html desde Chrome o Edge en tu computador. Completa la ficha, elige una portada del archivo si quieres y revisa la vista previa. Hay un solo borrador automático por navegador, que se reemplaza al escribir. Guarda en la carpeta raíz del proyecto. El editor actualiza contenido/notas.json. Reinicia Vite, revisa /blog, ejecuta npm run verify y sube el JSON cuando quieras publicar. El editor queda fuera de dist. Mantén el servidor de desarrollo en localhost.

El lector permite copiar un enlace como /blog#nota/mi-slug. Conserva los slugs al actualizar títulos. Solo published en true se incluye en el sitio compilado. El repositorio es público, así que conserva los borradores privados fuera de Git.
