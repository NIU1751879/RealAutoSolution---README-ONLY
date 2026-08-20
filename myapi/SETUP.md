# Configuración de Variables de Entorno

Antes de lanzar la aplicación a producción, es **CRÍTICO** configurar las variables de entorno correctamente.

## Pasos de Configuración

### 1. Instalar dependencias

```bash
pip install -r requirements.txt
```

### 2. Crear archivo `.env`

Crea un archivo `.env` en la raíz del proyecto con las siguientes variables:

```env
# SECRET_KEY para firmar tokens JWT (OBLIGATORIO - generar una clave segura)
# Generar con: python -c "import secrets; print(secrets.token_urlsafe(32))"
SECRET_KEY=tu_clave_secreta_muy_larga_y_aleatoria_aqui

# Credenciales de Supabase (OBLIGATORIO)
SUPABASE_URL=https://kvmfuskshjpbstmnyoxk.supabase.co
SUPABASE_KEY=tu_supabase_service_role_key_aqui

# Credenciales de Microsoft OAuth (OBLIGATORIO para funcionalidad de correo)
CLIENT_ID=tu_client_id_aqui
CLIENT_SECRET=tu_client_secret_aqui
TENANT_ID=tu_tenant_id_aqui
REDIRECT_URI=https://appibackend.onrender.com/auth/callback

# Configuración de tokens JWT (opcional, tiene valores por defecto)
ACCESS_TOKEN_EXPIRE_MINUTES=43200

# URL para Expo Push Notifications (opcional, tiene valor por defecto)
EXPO_PUSH_URL=https://exp.host/--/api/v2/push/send

# CORS - Orígenes permitidos (IMPORTANTE para producción)
# Para desarrollo: ALLOWED_ORIGINS=*
# Para producción: ALLOWED_ORIGINS=https://tu-dominio.com,https://app.tu-dominio.com
ALLOWED_ORIGINS=*
```

### 3. Generar una SECRET_KEY segura

**IMPORTANTE**: Nunca uses la clave por defecto en producción. Genera una nueva:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Copia el resultado y úsalo como valor de `SECRET_KEY` en tu archivo `.env`.

### 4. Configurar CORS para producción

En producción, **NO** uses `ALLOWED_ORIGINS=*`. En su lugar, especifica tus dominios:

```env
ALLOWED_ORIGINS=https://tu-dominio-frontend.com,https://app.tu-dominio.com
```

### 5. Verificar que `.env` esté en `.gitignore`

El archivo `.env` ya está incluido en `.gitignore`, pero verifica que no se suba al repositorio:

```bash
git status
```

Si aparece `.env` en los archivos a commitear, **NO lo hagas**. Contiene información sensible.

## Configuración en Render.com

Si estás usando Render.com, configura las variables de entorno en el dashboard:

1. Ve a tu servicio en Render
2. Settings → Environment
3. Agrega cada variable de entorno manualmente
4. **NO** subas el archivo `.env` al repositorio

## Migración desde config.json

Si actualmente usas `config.json`, el sistema seguirá funcionando como fallback, pero se recomienda migrar a variables de entorno:

1. Copia los valores de `config.json` a las variables de entorno correspondientes
2. Una vez verificado que funciona, puedes eliminar `config.json` (ya está en `.gitignore`)

## Validación

El sistema mostrará advertencias si:
- `SECRET_KEY` no está configurada (usa valor por defecto inseguro)
- Las credenciales de OAuth no están configuradas (funcionalidad de correo no disponible)

## Seguridad

✅ **COMPLETADO**:
- ✅ Variables de entorno configuradas
- ✅ `.gitignore` protege archivos sensibles
- ✅ CORS configurable
- ✅ Validaciones de seguridad agregadas
- ✅ Sistema de logging implementado (reemplazó todos los prints)
- ✅ Mensajes de error corregidos (no exponen información sensible)
- ✅ SECRET_KEY generada automáticamente en .env

⚠️ **PENDIENTE ANTES DE PRODUCCIÓN**:
- [ ] Configurar ALLOWED_ORIGINS con dominios específicos (actualmente permite todos)
- [ ] Verificar que todas las variables estén configuradas en el servidor (Render.com)
- [ ] Configurar LOG_LEVEL=INFO en producción (ya está en .env)

