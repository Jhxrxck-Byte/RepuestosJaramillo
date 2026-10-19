# Guía de despliegue web — REPUESTOS JARAMILLO EIRL

## Arquitectura elegida

- **Render Web Service (Docker):** construye los assets React/Vite, ejecuta Flask con Gunicorn y sirve ambos en el mismo origen HTTPS.
- **Supabase PostgreSQL:** única base de datos persistente del sistema.
- **Supabase Storage:** imágenes de productos. El sistema de archivos local solo se utiliza en desarrollo.
- **GitHub:** repositorio fuente para despliegues reproducibles.

Esta configuración evita mantener el backend Express/SQLite antiguo como segundo sistema y evita CORS/cookies entre dominios diferentes. El archivo `render.yaml` configura el servicio Docker de ejemplo.

## 1. Preparar GitHub

1. Crea un repositorio, preferiblemente privado al inicio.
2. Sube el contenido del proyecto, incluidos `Dockerfile`, `.dockerignore`, `render.yaml` y las migraciones.
3. Verifica que `.env`, bases SQLite, `venv`, `node_modules`, imágenes de prueba y claves reales no estén en GitHub.

## 2. Crear el servicio en Render

1. Abre https://render.com y conecta el repositorio GitHub.
2. Crea un servicio mediante **Blueprint** para que Render lea `render.yaml`, o un Web Service configurado con Docker y `Dockerfile` en la raíz.
3. El Dockerfile construye React con Node 22 y después ejecuta Flask bajo Gunicorn en Python 3.13.
4. La variable `SECRET_KEY` se genera automáticamente mediante `render.yaml`. No la sustituyas por una cadena conocida.
5. La ruta de comprobación de salud es `/api/health`.

## 3. Configurar variables de entorno en Render

En el panel del servicio, configura los valores de Supabase:

- `DATABASE_URL`: URL **Session pooler** de Supabase (mantén la cadena exacta del panel; incluye contraseña URL-encoded y SSL).
- `STORAGE_TYPE`: `supabase`.
- `SUPABASE_URL`: URL del proyecto Supabase.
- `SUPABASE_SECRET_KEY`: clave secreta de servidor (`sb_secret_...`), nunca una clave publicada en el frontend. Es una clave privilegiada que omite RLS; debe quedarse únicamente en Render. El backend aún acepta la variable antigua `SUPABASE_SERVICE_ROLE_KEY` por compatibilidad.
- `SUPABASE_BUCKET`: `productos`.
- `FLASK_ENV`: `production`.
- `SECRET_KEY`: generada por Render; mantenla privada y estable entre despliegues.

No subas credenciales reales a GitHub ni las envíes por chat. Configúralas en la sección de variables secretas del proveedor.

## 4. Primera publicación y esquema

El inicio del contenedor ejecuta `flask --app run.py db upgrade` antes de arrancar Gunicorn. Si la migración falla, el contenedor no iniciará y el error debe revisarse en los logs de Render; no marques el despliegue como correcto hasta revisar `/api/health`.

Después crea el primer usuario administrador con el comando `flask --app run.py create-admin` desde un entorno seguro que tenga las variables de conexión a Supabase configuradas. No crees cuentas con contraseñas predeterminadas y no ejecutes el seed de demostración en la base remota.

## 5. Verificación después de publicar

1. Abre la URL `https://<tu-servicio>.onrender.com` y comprueba que aparece la interfaz visual, no JSON.
2. Abre `/api/health`; debe devolver `status: ok` y `database: reachable`.
3. Comprueba el catálogo público y confirma que no muestra costos de compra.
4. Inicia sesión con el administrador creado de forma segura.
5. Registra un producto de prueba, actualiza precio, registra un ajuste de stock y revisa el Kardex.
6. Sube una imagen; confirma que la URL de la imagen corresponde a Supabase Storage.
7. Comprueba compras, recepción, venta, pago parcial, saldo pendiente y exportación CSV.
8. Revisa los logs del servidor y comprueba que un usuario sin sesión recibe HTTP 401 al consultar `/api/admin/...`.

## 6. Costes y disponibilidad

El Blueprint queda en plan Free para las primeras pruebas. En Render, los servicios web gratuitos se duermen tras 15 minutos sin tráfico y el arranque puede tardar alrededor de un minuto; además, el sistema de archivos local es efímero. Por eso la base está en Supabase y las imágenes en Storage. Para una tienda real con necesidad de disponibilidad estable, cambia el servicio web a un plan siempre activo y revisa también el plan de Supabase: los proyectos gratuitos de Supabase se pueden pausar por poca actividad durante siete días.

Comprueba los planes y límites directamente antes de desplegar, pues pueden cambiar:

- Render: https://render.com/docs/free
- Supabase: https://supabase.com/docs/guides/platform/free-project-pausing

## Estado y limitaciones

Este repositorio queda preparado para desplegar una versión integrada, pero antes de tratarla como producción hay que ejecutar la suite completa con las dependencias instaladas y hacer una prueba de aceptación en un proyecto Supabase de prueba. No se ha creado una cuenta, no se ha conectado a un proyecto remoto ni se ha publicado la aplicación desde este entorno.
