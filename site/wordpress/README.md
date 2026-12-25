# Código propio en WordPress

`recercle.php` va en `wp-content/mu-plugins/` (WordPress lo carga solo, no aparece como plugin activable). Hace dos cosas:

- **Idiomas.** El inglés vive en la raíz y el español en `/es/`. Cada idioma son páginas normales de Elementor, con su cabecera, pie, menús y formulario. El archivo pone el idioma del documento, los `hreflang` y el enlace del selector (elemento de menú con la clase `rcl-lang`).
- **Carga.** Fija los ajustes de LiteSpeed Cache, quita CSS y JS que no se usan, adelanta las tipografías y ajusta tamaño y prioridad de las fotos.

Página nueva en los dos idiomas: crea la española como hija de "Inicio" (`/es/`) y añade la pareja de identificadores a `RCL_PAIRS`.

Después de cambiar el archivo, súbelo al servidor y vacía la caché de LiteSpeed. Los archivos multimedia se guardan un año en el navegador: si cambia un vídeo o una foto, súbelo con otro nombre.
