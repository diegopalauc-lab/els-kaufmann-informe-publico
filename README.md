# Informe público ELS Kaufmann

## 1. Configura las bases

Extrae el ZIP. Abre `wrangler.jsonc` en Bloc de notas y reemplaza
`REEMPLAZA_UUID_ZETROS` y `REEMPLAZA_UUID_AROCS` por los Database ID de tus
bases actuales. Conserva las comillas. Guarda el archivo.

## 2. Sube el proyecto a GitHub

Crea un repositorio nuevo llamado `els-kaufmann-informe-publico`. Puedes
dejarlo privado. En GitHub, sube el contenido de la carpeta extraída,
conservando la carpeta `src`. En la raíz del repositorio deben quedar
`wrangler.jsonc`, `README.md` y `src`. Confirma con **Commit changes**.

## 3. Despliega desde Cloudflare

En **Workers & Pages**, crea un Worker nuevo e importa el nuevo repositorio
de GitHub. Usa `els-kaufmann-informe-publico` como nombre, deja la raíz del
repositorio como directorio y el campo de comando de compilación vacío.
El comando de despliegue es `npx wrangler deploy --no-x-provision`.
Pulsa **Deploy**.

## 4. Abre el informe

En el Worker nuevo, entra a **Domains** y habilita **Production** si aparece
apagado. Copia la dirección de esa fila y ábrela en incógnito. El informe
abre sin inicio de sesión, clave ni token. Cualquiera con la dirección puede
consultar los avances, comentarios, historial y fotos. El Worker solo
ejecuta consultas de lectura sobre las bases existentes.

## Uso

- **Puntos con comentarios** muestra el comentario más reciente por revisión.
  Haz clic en el punto para ver todos los comentarios y fotos de avance.
- **Puntos reabiertos** mantiene los puntos que volvieron a pendiente aunque
  hoy estén solucionados. El detalle muestra cada cierre y reapertura.
- Filtra por **proyecto**, **VIN** y **estado**. Elegir un VIN muestra su avance.
  Las fotos de referencia del Excel quedan fuera del conteo de evidencia.
- El avance de Zetros se calcula sobre 2.310 revisiones y el de Arocs sobre 3.328,
  según los catálogos usados en los tableros actuales.
