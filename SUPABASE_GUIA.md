# Guía de Supabase — REPUESTOS JARAMILLO EIRL

Supabase se utiliza para PostgreSQL (datos del negocio) y Storage (imágenes). La aplicación React y la API Flask se publican desde un único servicio Docker para que compartan dominio y las cookies de sesión no dependan de CORS.

## 1. Crear el proyecto

1. Entra en https://supabase.com y crea un proyecto llamado `repuestos-jaramillo`.
2. Escoge la región más cercana disponible, normalmente São Paulo para usuarios de Perú.
3. Define una contraseña de base de datos fuerte y guárdala en un gestor de contraseñas. No la compartas en el chat ni la guardes en el repositorio.
4. Espera a que la base PostgreSQL termine de aprovisionarse.

## 2. Obtener `DATABASE_URL`

1. En el proyecto, pulsa **Connect** y abre la información de conexión de PostgreSQL.
2. Para el servicio alojado en Render, copia la URL de **Session pooler** y reemplaza el marcador de contraseña por tu contraseña real. Usa la URI exacta proporcionada por el panel, incluido el host y usuario del pooler; no construyas el host manualmente.
3. Si la contraseña contiene caracteres especiales (`@`, `#`, `?`, `/`, `&` o espacios), deben estar codificados en la URI. No compartas la URL completa.
4. La configuración del backend añade `sslmode=require` a las URLs PostgreSQL si falta.

La conexión del servidor utiliza SQLAlchemy/psycopg2. La web no accede directamente a PostgreSQL ni recibe la contraseña de base de datos.

## 3. Crear el bucket para fotos

1. Abre **Storage → New Bucket** y crea un bucket llamado `productos`.
2. Marca el bucket como público únicamente porque las imágenes de productos deben aparecer en el catálogo público. Esto permite que cualquiera con el enlace vea las imágenes; no concede permisos públicos para subir, cambiar ni borrar archivos.
3. El backend realiza las cargas utilizando una clave de servidor guardada como secreto en el servicio web. Nunca pongas esa clave en React, `VITE_*`, `index.html` o GitHub. Supabase recomienda las nuevas claves secretas `sb_secret_...`; el código también mantiene una alternativa temporal para proyectos que aún usan la variable antigua `SUPABASE_SERVICE_ROLE_KEY`.

Variables de entorno del backend:

```env
STORAGE_TYPE=supabase
SUPABASE_URL=https://TU_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=sb_secret_CLAVE_SECRETA_SOLO_DEL_SERVIDOR
SUPABASE_BUCKET=productos
```

Obtén la clave secreta en el panel de Supabase. No utilices la clave publicable ni coloques la clave secreta en el frontend. Las claves secretas omiten las políticas RLS, por lo que solo deben usarse en el servidor.

## 4. Crear las tablas

La migración inicial está versionada en `backend_flask/migrations/versions`. El Dockerfile aplica `flask db upgrade` antes de arrancar Gunicorn.

Para aplicar o verificar una migración manualmente en tu entorno local, con `backend_flask/.env` apuntando deliberadamente al proyecto remoto, ejecuta desde `backend_flask`:

```powershell
flask --app run.py db upgrade
```

Ten cuidado: si `DATABASE_URL` apunta a Supabase, el comando modifica la base de datos remota. No ejecutes `python seed.py` contra Supabase; ese script crea datos ficticios y solo está permitido con SQLite local.

## 5. Crear el primer administrador de Supabase

Una vez creada la base y aplicada la migración, configura temporalmente `backend_flask/.env` con la URL real de Supabase, una `SECRET_KEY` local generada al azar y `FLASK_ENV=production`. Desde `backend_flask`, ejecuta:

```powershell
flask --app run.py create-admin
```

El comando pide usuario, contraseña (mínimo 12 caracteres), nombre y correo. La contraseña se almacena con hash. No utiliza la cuenta de demostración `admin/admin123`.

Al terminar, elimina de tu `.env` local la URL y los secretos de producción o restaura la configuración SQLite. No compartas esos valores.

## 6. Límites del plan gratuito

El nivel gratuito es útil para probar la integración, pero Supabase puede pausar proyectos con poca actividad durante siete días. Para una tienda que debe estar disponible de forma continua, evalúa un plan que evite la pausa y que ofrezca las copias de seguridad adecuadas. Revisa las condiciones y cuotas actuales antes de publicar.
