# Traducción del catálogo en la vista previa

La vista previa autenticada usa `AP_REVISION_LIVE=1`. Cada proceso carga una vez por idioma el diccionario privado de `catalog-i18n/` y lo consulta desde `/api/traduccion`. La interfaz tiene prioridad sobre el glosario de catálogo y este sobre la traducción automática. El español se mantiene como origen. Los filtros y formularios conservan los valores originales.

La respuesta indica en `missing` los índices sin equivalencia. Esos textos se conservan en español hasta la siguiente actualización. Los nuevos títulos y las modificaciones de una descripción cambian la clave. Los campos vacíos se quedan vacíos. El traductor local preexistente sigue disponible al trabajar fuera de esta revisión.

## Preparación local

1. Usar una copia privada y autorizada del catálogo. El generador excluye las cuatro fichas administrativas de esta revisión. Revisar la lista de exclusiones y la cantidad de piezas cuando cambie la versión del inventario.
2. Ejecutar el generador con el entorno local de traducción y el modelo ya preparado en `.tools/translator/model`. La opción `--device cuda` requiere que el proceso pueda cargar las bibliotecas de NVIDIA. Sin esa opción utiliza CPU.

   ```powershell
   .\.tools\translator\venv\Scripts\python.exe -X utf8 scripts/local/translate-catalog.py $catalogo
   node --import tsx scripts/cpanel/paquete-idiomas.mjs $catalogo solo-diccionarios
   ```

3. Las traducciones se guardan en `.local/catalog-i18n/`. Cada archivo JSONL permite reanudar el trabajo. Las variantes automáticas opcionales de `variantes-IDIOMA.json` usan el texto original como clave. Las correcciones de `revision.json` tienen prioridad y siguen el orden en, fr, de, it, nl, pt, ru, ar, zh. Un valor nulo conserva la traducción automática de ese idioma. Conservar estos archivos en privado.
4. Revisar nombres propios, medidas, terminología y frases ambiguas antes de publicar. Las comprobaciones de cobertura validan las claves disponibles, las cifras originales y las combinaciones que usa el catálogo. La corrección lingüística requiere revisión editorial.
5. Ensayar los diccionarios de `.local/qa-diccionarios/` en la copia de desarrollo aislada. El ensayo HTTP usa `probar-revision.mjs --talleres --idiomas`. Las pruebas de navegador en `catalog-translations.spec.ts` usan `AP_QA_IDIOMAS=1`, una contraseña de sesión efímera y un servidor en 127.0.0.1.

## Entrega privada

La ejecución sin `solo-diccionarios` crea `.local/idiomas.tgz` desde una lista cerrada de archivos. Requiere que `.local/entrega-idiomas/idiomas` esté libre para evitar mezclar versiones. El paquete contiene traducciones de borradores. Mantenerlo fuera de Git y de los directorios web públicos.

El instalador de la primera entrega prepara una copia aislada de la aplicación existente. Compila y prueba el conjunto antes del intercambio y conserva la versión anterior. Si falla la comprobación HTTPS, restaura esa versión. La validación online comprueba el acceso privado, los medios de talleres, las exclusiones, el glosario servido y tres fichas reales en los diez idiomas.

Las siguientes actualizaciones de contenido requieren regenerar los diccionarios con el catálogo vigente, sustituir el conjunto completo con una copia de retorno y reiniciar la vista previa para invalidar la memoria de cada proceso. El instalador inicial se detiene si ya hay un diccionario desplegado. No usar estos datos de revisión en el dominio público.
