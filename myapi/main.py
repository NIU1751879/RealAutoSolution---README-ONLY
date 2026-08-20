from fastapi import FastAPI, HTTPException, Request, Header, Form, File, UploadFile, WebSocket, WebSocketDisconnect, BackgroundTasks
from fastapi.responses import JSONResponse, RedirectResponse
from pydantic import BaseModel
from supabase import create_client, Client
import tempfile
import traceback
from jose import JWTError, jwt
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List
import uuid
import aiofiles
import shutil
import os
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.base import MIMEBase
from email import encoders
from postgrest.exceptions import APIError
import re
import uuid
import json
import base64
import requests
import secrets
import tempfile
import asyncio
import logging
import sys
from dotenv import load_dotenv
import redis
from nudenet import NudeDetector
import cv2
import mimetypes
import time


# Cargar variables de entorno desde archivo .env
load_dotenv()

# Configurar sistema de logging
# Determinar nivel de log según entorno (DEBUG en desarrollo, INFO en producción)
log_level = os.getenv("LOG_LEVEL", "INFO").upper()
if log_level not in ["DEBUG", "INFO", "WARNING", "ERROR", "CRITICAL"]:
    log_level = "INFO"

# Configurar formato de logs
log_format = logging.Formatter(
    '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    datefmt='%Y-%m-%d %H:%M:%S'
)

# Configurar handler para stdout (útil para servicios como Render)
handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(log_format)

# Configurar logger principal
logger = logging.getLogger("appibackend")
logger.setLevel(getattr(logging, log_level))
logger.addHandler(handler)

# Evitar que los logs de bibliotecas externas sean demasiado verbosos
logging.getLogger("httpx").setLevel(logging.WARNING)
logging.getLogger("httpcore").setLevel(logging.WARNING)
logging.getLogger("urllib3").setLevel(logging.WARNING)

# Clase para manejar OAuth 2.0 de Microsoft Outlook
class OutlookPersonalEmail:
    def __init__(self, config_file: Optional[str] = None):
        """Inicializa la aplicación para correos personales"""
        # Intentar cargar desde variables de entorno primero, luego desde archivo si existe
        self.config = self._load_config_from_env()
        if not self.config and config_file:
            # Fallback a archivo JSON si existe (para compatibilidad)
            self.config = self._load_config_from_file(config_file)
        if not self.config:
            raise ValueError("No se encontró configuración. Configura las variables de entorno o proporciona un archivo config.json")
    
    def _load_config_from_env(self) -> Optional[Dict[str, Any]]:
        """Carga la configuración desde variables de entorno"""
        client_id = os.getenv("CLIENT_ID")
        client_secret = os.getenv("CLIENT_SECRET")
        tenant_id = os.getenv("TENANT_ID")
        redirect_uri = os.getenv("REDIRECT_URI")
        
        if client_id and client_secret and tenant_id and redirect_uri:
            return {
                "client_id": client_id,
                "client_secret": client_secret,
                "tenant_id": tenant_id,
                "redirect_uri": redirect_uri
            }
        return None
        
    def _load_config_from_file(self, config_file: str) -> Optional[Dict[str, Any]]:
        """Carga la configuración desde el archivo JSON (fallback)"""
        try:
            with open(config_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except FileNotFoundError:
            return None
    
    def get_authorization_url(self) -> str:
        """Genera la URL de autorización para OAuth 2.0"""
        state = secrets.token_urlsafe(32)
        params = {
            'client_id': self.config['client_id'],
            'response_type': 'code',
            'redirect_uri': self.config['redirect_uri'],
            'scope': 'https://graph.microsoft.com/Mail.Send https://graph.microsoft.com/User.Read',
            'response_mode': 'query',
            'state': state
        }
        
        base_url = f"https://login.microsoftonline.com/{self.config['tenant_id']}/oauth2/v2.0/authorize"
        query_string = "&".join([f"{k}={v}" for k, v in params.items()])
        return f"{base_url}?{query_string}"
    
    def get_access_token(self, authorization_code: str) -> Dict[str, Any]:
        """Intercambia el código de autorización por un token de acceso"""
        token_url = f"https://login.microsoftonline.com/{self.config['tenant_id']}/oauth2/v2.0/token"
        
        data = {
            'client_id': self.config['client_id'],
            'client_secret': self.config['client_secret'],
            'code': authorization_code,
            'redirect_uri': self.config['redirect_uri'],
            'grant_type': 'authorization_code'
        }
        
        response = requests.post(token_url, data=data)
        response.raise_for_status()
        return response.json()
    
    def get_user_info(self, access_token: str) -> Dict[str, Any]:
        """Obtiene información del usuario autenticado"""
        headers = {'Authorization': f'Bearer {access_token}'}
        response = requests.get('https://graph.microsoft.com/v1.0/me', headers=headers)
        response.raise_for_status()
        return response.json()
    
    def send_personal_email(self, access_token: str, to_email: str, subject: str, body: str,
                           is_html: bool = False, cc_emails: List[str] = None,
                           bcc_emails: List[str] = None, reply_to: str = None,
                           attachments: List[str] = None) -> bool:
        """
        Envía correo personal desde la cuenta del usuario autenticado
        """
        try:
            # Preparar destinatarios
            to_recipients = [{"emailAddress": {"address": to_email}}]
            
            # Preparar el mensaje
            message = {
                "message": {
                    "subject": subject,
                    "body": {
                        "contentType": "HTML" if is_html else "Text",
                        "content": body
                    },
                    "toRecipients": to_recipients
                }
            }
            
            # Agregar CC si existe
            if cc_emails:
                message["message"]["ccRecipients"] = [{"emailAddress": {"address": email}} for email in cc_emails]
            
            # Agregar BCC si existe
            if bcc_emails:
                message["message"]["bccRecipients"] = [{"emailAddress": {"address": email}} for email in bcc_emails]
            
            # Agregar Reply-To si se especifica
            if reply_to:
                message["message"]["replyTo"] = [{"emailAddress": {"address": reply_to}}]
            
            # Agregar archivos adjuntos si existen
            if attachments:
                message["message"]["attachments"] = []
                for attachment_path in attachments:
                    if os.path.exists(attachment_path):
                        with open(attachment_path, 'rb') as f:
                            content = base64.b64encode(f.read()).decode('utf-8')
                        
                        attachment = {
                            "@odata.type": "#microsoft.graph.fileAttachment",
                            "name": os.path.basename(attachment_path),
                            "contentBytes": content
                        }
                        message["message"]["attachments"].append(attachment)
            
            # Enviar el correo
            graph_url = "https://graph.microsoft.com/v1.0/me/sendMail"
            headers = {
                'Authorization': f'Bearer {access_token}',
                'Content-Type': 'application/json'
            }
            
            response = requests.post(graph_url, headers=headers, json=message)
            response.raise_for_status()
            return True
            
        except Exception as e:
            logger.error(f"Error al enviar correo personal: {e}")
            return False

# Cargar configuración desde variables de entorno
SECRET_KEY = os.getenv("SECRET_KEY", "superclaveultrasecreta")  # Fallback temporal para compatibilidad
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "43200"))
EXPO_PUSH_URL = os.getenv("EXPO_PUSH_URL", "https://exp.host/--/api/v2/push/send")

# Validar que SECRET_KEY esté configurada (advertir si usa el fallback)
if SECRET_KEY == "superclaveultrasecreta":
    logger.warning("⚠️ ADVERTENCIA: SECRET_KEY no está configurada. Usando valor por defecto inseguro. Configura SECRET_KEY en variables de entorno.")

def crear_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def verificar_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except JWTError:
        return None

app = FastAPI()
from fastapi.middleware.cors import CORSMiddleware

# Configurar CORS desde variables de entorno
# Por defecto, permitir todos los orígenes (para compatibilidad), pero se puede restringir
allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "*")
if allowed_origins_env == "*":
    # Si es "*", mantener comportamiento actual (todos los orígenes)
    allowed_origins = ["*"]
else:
    # Si hay orígenes específicos, separarlos por comas
    allowed_origins = [origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()]

app.add_middleware( 
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allow_headers=["*"],
)


# Cargar credenciales de Supabase desde variables de entorno
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://kvmfuskshjpbstmnyoxk.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt2bWZ1c2tzaGpwYnN0bW55b3hrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0ODA5NjYxMiwiZXhwIjoyMDYzNjcyNjEyfQ.QU_ufQp8QiiTRdXpup6hVvEIuciUBQ8dIU0ggKb-GX4")

# Validar que las credenciales estén configuradas
if not SUPABASE_URL or not SUPABASE_KEY:
    raise ValueError("SUPABASE_URL y SUPABASE_KEY deben estar configuradas en variables de entorno")

supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

# Inicializar el NudeDetector
detector = NudeDetector()

#Etiquetas NSFW reconocidas
NSFW_CLASSES = {
    "EXPOSED_BREAST",
    "EXPOSED_GENITALS",
    "SEXUAL_ACTIVITY",
    "VIOLENCE",
    "FEMALE_GENITALIA_COVERED",
    "MALE_GENITALIA", 
    "ANUS"
}

# Función análisis NSFW videos/fotos con logging completo
async def validar_nsfw_api(
    file_path: str,
    folder_path: str,
    is_video=False
):
    nsfw_threshold = 0.5

    def es_nsfw(d):
        return d.get("class") in NSFW_CLASSES and d.get("score", 0) > nsfw_threshold

    try:
        if not is_video:
            result = detector.detect(file_path)
            # Imprime labels detectadas para debug
            labels_img = [f"{r['class']} ({r['score']:.2f})" for r in result]
            logger.info(f"[NSFW][IMG] Detectado: {labels_img}")

            if any(es_nsfw(r) for r in result):
                borrar_carpeta("Archivos", folder_path)
                raise HTTPException(status_code=400, detail="Contingut inadequat detectat a la imatge.")
            return result

        else:
            cap = cv2.VideoCapture(file_path)
            total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
            fps = cap.get(cv2.CAP_PROP_FPS)
            duration = total_frames / fps if fps > 0 else 0

            # CALCULAMOS EXACTAMENTE 3 POSICIONES: 10%, 50%, 90% del video
            frames_to_check = [
                int(total_frames * 0.1),
                int(total_frames * 0.5),
                int(total_frames * 0.9)
            ]
            
            logger.info(f"[NSFW][VIDEO] Analitzant 3 frames de {total_frames} totals. Durada: {duration:.2f}s")

            for i, frame_idx in enumerate(frames_to_check):
                cap.set(cv2.CAP_PROP_POS_FRAMES, frame_idx)
                ret, frame = cap.read()
                if not ret: continue

                # Redimensionar para velocidad (640px ancho)
                height, width = frame.shape[:2]
                scale = 640 / width
                frame = cv2.resize(frame, (640, int(height * scale)))

                with tempfile.NamedTemporaryFile(delete=False, suffix=".jpg") as tmp:
                    cv2.imwrite(tmp.name, frame)
                    result = detector.detect(tmp.name)
                    
                    # Imprimir labels detectadas por frame
                    labels_frame = [f"{r['class']} ({r['score']:.2f})" for r in result]
                    logger.info(f"[NSFW][VIDEO] Frame {i+1}/3 (idx:{frame_idx}): {labels_frame}")
                    
                    os.unlink(tmp.name)

                if any(es_nsfw(r) for r in result):
                    cap.release()
                    borrar_carpeta("Archivos", folder_path)
                    raise HTTPException(status_code=400, detail="Contingut inadequat detectat al vídeo.")

            cap.release()
            return {"status": "safe", "frames_checked": 3}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[NSFW][ERROR] {str(e)}")
        raise HTTPException(status_code=500, detail="Error en l'anàlisi de contingut.")



#Eliminar videos/fotos de un upload fallido

def borrar_carpeta(bucket: str, folder_path: str):
    """
    Elimina todos los archivos dentro de una carpeta de Supabase
    """
    try:
        files = supabase.storage.from_(bucket).list(folder_path)

        if not files:
            logger.info(f"[CLEANUP] Carpeta vacía o inexistente: {folder_path}")
            return

        paths = [
            f"{folder_path}/{f['name']}".replace("//", "/")
            for f in files
            if f.get("name")
        ]

        if paths:
            supabase.storage.from_(bucket).remove(paths)
            logger.info(f"[CLEANUP] Archivos eliminados: {paths}")

    except Exception as e:
        logger.error(f"[CLEANUP] Error limpiando carpeta {folder_path}: {e}")


# Inicializar la aplicación de correos OAuth
# Intentar desde variables de entorno, con fallback a config.json si existe
try:
    email_app = OutlookPersonalEmail()
except ValueError:
    # Si no hay variables de entorno, intentar con config.json (compatibilidad hacia atrás)
    try:
        email_app = OutlookPersonalEmail(config_file="config.json")
    except Exception as e:
        logger.warning("⚠️ ADVERTENCIA: No se pudo inicializar OAuth. Configura las variables de entorno CLIENT_ID, CLIENT_SECRET, TENANT_ID, REDIRECT_URI")
        email_app = None

#Cargamos URL privada
REDIS_URL = os.getenv("REDIS_URL")
r = redis.from_url(REDIS_URL, decode_responses=True) 

def check_rate_limit(user_id: str, action: str, limit: int, folder_path: str = None, window: int = 600):
    key = f"rate:{user_id}:{action}"
    now = int(time.time())

    # Añadir timestamp del intento
    r.lpush(key, now)
    r.expire(key, window)  # Mantener la lista durante la ventana

    # Contar solicitudes actuales
    count = r.llen(key)

    logger.info(
        f"[RATE_LIMIT] user={user_id} | action={action} | count={count}/{limit} | window={window}s"
    )

    # Bloquear si llega al límite
    if count >= limit:
        logger.warning(
            f"[RATE_LIMIT][BLOCKED] user={user_id} alcanzó límite para {action} ({count}/{limit})"
        )
        # Solo borrar carpeta si se pasó folder_path
        if folder_path:
            borrar_carpeta("Archivos", folder_path)
        raise HTTPException(
            status_code=429,
            detail=f"Demasiadas solicitudes para {action}. Espera unos minutos."
        )


    
# Función helper para procesar adjuntos base64
def procesar_adjuntos_base64(adjuntos_data: List[dict]) -> List[str]:
    """
    Procesa una lista de adjuntos en formato base64 y los convierte a archivos temporales.
    
    Args:
        adjuntos_data: Lista de diccionarios con formato:
            [{"nombre": "archivo.pdf", "contenido": "data:application/pdf;base64,...", "tipo": "application/pdf"}]
    
    Returns:
        Lista de rutas de archivos temporales
    """
    archivos_temporales = []
    
    for adjunto in adjuntos_data:
        try:
            # Extraer el contenido base64 puro (remover el prefijo data:...)
            if ',' in adjunto['contenido']:
                base64_content = adjunto['contenido'].split(',')[1]
            else:
                base64_content = adjunto['contenido']
            
            # Decodificar el base64
            file_content = base64.b64decode(base64_content)
            
            # Crear archivo temporal con nombre más descriptivo
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            nombre_archivo = adjunto['nombre']
            # Remover extensión del nombre original para crear nombre más legible
            nombre_base = os.path.splitext(nombre_archivo)[0]
            extension = os.path.splitext(nombre_archivo)[1]
            nombre_mejorado = f"Adjunto_{nombre_base}_{timestamp}{extension}"
            
            with tempfile.NamedTemporaryFile(delete=False, suffix=f"_{nombre_mejorado}") as temp_file:
                temp_file.write(file_content)
                archivos_temporales.append(temp_file.name)
                
        except Exception as e:
            logger.error(f"Error procesando adjunto {adjunto.get('nombre', 'desconocido')}: {e}")
            continue
    
    return archivos_temporales

# Almacenamiento global de OAuth (token, refresh y expiración)
oauth_store = {
    "access_token": None,
    "refresh_token": None,
    "expires_at": None,  # ISO string
    "user": None,        # datos básicos del usuario Microsoft
}

async def refresh_oauth_tokens_internal() -> bool:
    """
    Refresca los tokens usando refresh_token almacenado.
    Actualiza oauth_store con nuevos valores. Devuelve True si se refrescó.
    """
    try:
        if not email_app:
            return False
            
        refresh_token = oauth_store.get("refresh_token")
        if not refresh_token:
            return False

        token_url = f"https://login.microsoftonline.com/{email_app.config['tenant_id']}/oauth2/v2.0/token"
        data = {
            'client_id': email_app.config['client_id'],
            'client_secret': email_app.config['client_secret'],
            'grant_type': 'refresh_token',
            'refresh_token': refresh_token,
            'redirect_uri': email_app.config['redirect_uri']
        }
        resp = requests.post(token_url, data=data)
        resp.raise_for_status()
        token_data = resp.json()

        access_token = token_data.get('access_token')
        new_refresh = token_data.get('refresh_token', refresh_token)
        expires_in = int(token_data.get('expires_in', 0))
        expires_at_dt = datetime.now() + timedelta(seconds=expires_in)

        if not access_token:
            return False

        oauth_store.update({
            "access_token": access_token,
            "refresh_token": new_refresh,
            "expires_at": expires_at_dt.isoformat(),
        })
        return True
    except Exception as e:
        logger.error(f"Error al refrescar tokens OAuth: {e}")
        return False

# Función helper para obtener token OAuth automáticamente
async def get_oauth_token_for_aseguranza():
    """
    Obtiene un token OAuth para envío automático de correos a aseguradoras
    """
    try:
        # Si no hay token almacenado, retornar None
        if not oauth_store.get("access_token"):
            return None

        # Si hay expiración y está caducado, intentar refrescar
        if oauth_store.get("expires_at"):
            try:
                expires_at_dt = datetime.fromisoformat(oauth_store["expires_at"])  # naive local time
                # Refrescar si faltan menos de 0 segundos (expirado) o no hay margen
                if (expires_at_dt - datetime.now()).total_seconds() <= 0:
                    await refresh_oauth_tokens_internal()
            except Exception:
                pass

        # Validar que el token actual funcione
        try:
            if not email_app:
                return None
            email_app.get_user_info(oauth_store["access_token"])  # validación ligera
            return oauth_store["access_token"]
        except Exception:
            # Intentar refrescar y retornar nuevo token si procede
            await refresh_oauth_tokens_internal()
            return oauth_store.get("access_token")
    except Exception as e:
        logger.error(f"Error al obtener token OAuth: {e}")
        return None


class LoginRequest(BaseModel):
    email: str
    codigo: str

class PropertyData(BaseModel):
    direccion: str
    piso: str
    metros_cuadrados: int
    habitaciones: int
    banos: int
    precio: float
    tipo: str

class Archivo(BaseModel):
    base64: str
    type: str  # 'image' o 'video'

class ArchivoSubido(BaseModel):
    type: str  # 'image' o 'video'
    path: str  # Ruta final en el bucket

# Modelos para OAuth y envío de correos
class MicrosoftEmailRequest(BaseModel):
    to_email: str
    subject: str
    body: str
    is_html: bool = False
    cc_emails: Optional[List[str]] = None
    bcc_emails: Optional[List[str]] = None
    reply_to: Optional[str] = None
    attachments: Optional[List[str]] = None

class OAuthSession(BaseModel):
    access_token: str
    refresh_token: Optional[str] = None
    user_info: Optional[Dict[str, Any]] = None


@app.get("/welcome")
async def welcome():
    return {"message": "La API está funcionando correctamente"}

# ===== ENDPOINTS OAUTH 2.0 MICROSOFT =====

@app.get("/auth/microsoft")
async def microsoft_auth():
    """
    Inicia el proceso de autenticación OAuth 2.0 con Microsoft
    """
    try:
        if not email_app:
            raise HTTPException(
                status_code=503,
                detail="Servicio OAuth no configurado. Configure las variables de entorno CLIENT_ID, CLIENT_SECRET, TENANT_ID, REDIRECT_URI"
            )
        auth_url = email_app.get_authorization_url()
        return {
            "status": "success",
            "auth_url": auth_url,
            "message": "Redirigir al usuario a la URL de autorización"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error al generar URL de autorización: {e}")
        raise HTTPException(
            status_code=500,
            detail="Error al generar URL de autorización de Microsoft"
        )

@app.get("/auth/callback")
async def microsoft_callback(code: str = None, error: str = None):
    """
    Maneja el callback de OAuth 2.0 de Microsoft
    """
    try:
        if not email_app:
            raise HTTPException(
                status_code=503,
                detail="Servicio OAuth no configurado"
            )
            
        if error:
            raise HTTPException(
                status_code=400,
                detail=f"Error en la autorización: {error}"
            )
        
        if not code:
            raise HTTPException(
                status_code=400,
                detail="Código de autorización no recibido"
            )
        
        # Intercambiar código por token de acceso
        token_data = email_app.get_access_token(code)
        
        # Obtener información del usuario
        user_info = email_app.get_user_info(token_data['access_token'])

        # Guardar tokens y expiración
        try:
            access_token = token_data['access_token']
            refresh_token = token_data.get('refresh_token')
            expires_in = int(token_data.get('expires_in', 0))
            expires_at_dt = datetime.now() + timedelta(seconds=expires_in)
            oauth_store.update({
                "access_token": access_token,
                "refresh_token": refresh_token,
                "expires_at": expires_at_dt.isoformat(),
                "user": {
                    "display_name": user_info.get('displayName'),
                    "email": user_info.get('mail') or user_info.get('userPrincipalName'),
                    "id": user_info.get('id')
                }
            })
        except Exception as e:
            logger.error(f"Error guardando tokens OAuth: {e}")

        # Redirigir al frontend con el token
        frontend_url = "https://bimatroincidencias-og8ts5kub-embi44s-projects.vercel.app/oauth/callback"
        redirect_url = f"{frontend_url}?access_token={token_data['access_token']}&status=success"
        
        return RedirectResponse(url=redirect_url)
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en callback OAuth: {e}")
        raise HTTPException(
            status_code=500,
            detail="Error interno durante la autenticación"
        )

@app.get("/oauth-status")
async def oauth_status():
    """
    Indica si el token OAuth para aseguradoras está configurado y es válido.
    No requiere autenticación estricta.
    """
    try:
        # Si no hay token, no está configurado
        if not oauth_store.get("access_token"):
            return {"configured": False, "expires_at": None}

        # Intento proactivo: refrescar si faltan < 300s
        try:
            if oauth_store.get("expires_at"):
                expires_at_dt = datetime.fromisoformat(oauth_store["expires_at"])
                if (expires_at_dt - datetime.now()).total_seconds() < 300:
                    await refresh_oauth_tokens_internal()
        except Exception:
            pass

        # Validar token actual
        try:
            if not email_app:
                return {"configured": False, "expires_at": None}
            email_app.get_user_info(oauth_store["access_token"])
            return {"configured": True, "expires_at": oauth_store.get("expires_at")}
        except Exception:
            return {"configured": False, "expires_at": oauth_store.get("expires_at")}
    except Exception:
        return {"configured": False, "expires_at": None}

@app.post("/oauth/refresh")
async def oauth_refresh():
    """
    Intercambia el refresh_token por nuevos tokens y actualiza almacenamiento.
    Retorna 200 siempre que el intento se procese; si no hay refresh_token, 400.
    """
    try:
        if not oauth_store.get("refresh_token"):
            raise HTTPException(status_code=400, detail="No hay refresh_token almacenado")
        refreshed = await refresh_oauth_tokens_internal()
        if not refreshed:
            raise HTTPException(status_code=401, detail="No fue posible refrescar el token")
        return {"status": "ok", "expires_at": oauth_store.get("expires_at")}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error en /oauth/refresh: {e}")
        raise HTTPException(status_code=500, detail="Error interno al refrescar tokens")

@app.post("/send-email")
async def send_microsoft_email(
    email_data: MicrosoftEmailRequest,
    access_token: str = Header(..., alias="Authorization")
):
    """
    Envía un correo usando Microsoft Graph API con OAuth 2.0
    """
    try:
        # Limpiar el token del header "Bearer "
        if access_token.startswith("Bearer "):
            access_token = access_token[7:]
        
        # Validar que el token no esté vacío
        if not access_token:
            raise HTTPException(
                status_code=401,
                detail="Token de acceso requerido"
            )
        
        # Enviar el correo
        success = email_app.send_personal_email(
            access_token=access_token,
            to_email=email_data.to_email,
            subject=email_data.subject,
            body=email_data.body,
            is_html=email_data.is_html,
            cc_emails=email_data.cc_emails,
            bcc_emails=email_data.bcc_emails,
            reply_to=email_data.reply_to,
            attachments=email_data.attachments
        )
        
        if success:
            return {
                "status": "success",
                "message": "Correo enviado exitosamente",
                "to_email": email_data.to_email,
                "subject": email_data.subject
            }
        else:
            raise HTTPException(
                status_code=500,
                detail="Error al enviar el correo"
            )
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error al enviar correo: {e}")
        raise HTTPException(
            status_code=500,
            detail="Error interno al enviar correo"
        )

@app.get("/user-info")
async def get_microsoft_user_info(
    access_token: str = Header(..., alias="Authorization")
):
    """
    Obtiene información del usuario autenticado con Microsoft
    """
    try:
        # Limpiar el token del header "Bearer "
        if access_token.startswith("Bearer "):
            access_token = access_token[7:]
        
        # Validar que el token no esté vacío
        if not access_token:
            raise HTTPException(
                status_code=401,
                detail="Token de acceso requerido"
            )
        
        # Validar que email_app esté configurado
        if not email_app:
            raise HTTPException(
                status_code=503,
                detail="Servicio OAuth no configurado"
            )
        
        # Obtener información del usuario
        user_info = email_app.get_user_info(access_token)
        
        return {
            "status": "success",
            "user_info": {
                "display_name": user_info.get('displayName'),
                "email": user_info.get('mail') or user_info.get('userPrincipalName'),
                "id": user_info.get('id'),
                "job_title": user_info.get('jobTitle'),
                "office_location": user_info.get('officeLocation'),
                "business_phones": user_info.get('businessPhones', []),
                "mobile_phone": user_info.get('mobilePhone')
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error al obtener información del usuario: {e}")
        raise HTTPException(
            status_code=500,
            detail="Error interno al obtener información del usuario"
        )

@app.post("/configurar-token-aseguranza")
async def configurar_token_aseguranza(
    access_token: str = Header(..., alias="Authorization")
):
    """
    Configura un token OAuth para envío automático a aseguradoras
    """
    try:
        # Limpiar el token del header "Bearer "
        if access_token.startswith("Bearer "):
            access_token = access_token[7:]
        
        # Validar que el token no esté vacío
        if not access_token:
            raise HTTPException(
                status_code=401,
                detail="Token de acceso requerido"
            )
        
        # Validar que email_app esté configurado
        if not email_app:
            raise HTTPException(
                status_code=503,
                detail="Servicio OAuth no configurado"
            )
        
        # Verificar que el token es válido obteniendo información del usuario
        try:
            user_info = email_app.get_user_info(access_token)
            
            # Almacenar el token para uso automático (en producción usar Redis/DB)
            # Por ahora, lo almacenamos en una variable global
            global oauth_token_aseguranza
            oauth_token_aseguranza = access_token
            
            return {
                "status": "success",
                "message": "Token configurado correctamente para envío automático a aseguradoras",
                "user_info": {
                    "display_name": user_info.get('displayName'),
                    "email": user_info.get('mail') or user_info.get('userPrincipalName')
                }
            }
            
        except Exception as e:
            raise HTTPException(
                status_code=401,
                detail="Token inválido o expirado"
            )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error al configurar token: {e}")
        raise HTTPException(
            status_code=500,
            detail="Error interno al configurar token"
        )

@app.post("/login")
async def login(data: LoginRequest, request: Request):
    try:
        email = data.email.strip()
        codigo = data.codigo.strip()
        logger.info(f"[API][LOGIN] Inicio login cliente | ip={request.client.host if request and request.client else 'unknown'} | email_len={len(email)} | codigo_len={len(codigo)}")

        esquema_resp = (
            supabase
            .from_("inmobiliarias_registradas")
            .select("inmobiliaria_esquema")
            .eq("inmobiliaria_codigo", codigo)
            .execute()
        )

        logger.debug(f"[API][LOGIN] Resp esquema status | has_data={bool(esquema_resp.data)}")

        if not esquema_resp.data:
            raise HTTPException(status_code=400, detail="Código de inmobiliaria no válido")

        esquema = esquema_resp.data[0]["inmobiliaria_esquema"]
        logger.info(f"[API][LOGIN] Esquema encontrado | esquema={esquema}")

        cliente_resp = supabase.rpc(
            "verificar_cliente",
            {
                "email_input": email,
                "esquema_input": esquema
            }
        ).execute()

        logger.debug(f"[API][LOGIN] Resp verificar_cliente | has_data={bool(cliente_resp.data)}")

        if not cliente_resp.data:
            raise HTTPException(status_code=401, detail="Cliente no encontrado")

        token = crear_token({"email": email, "esquema": esquema})
        logger.info(f"[API][LOGIN] Token creado correctamente")
        return {"token": token}

    except HTTPException as he:
        logger.warning(f"[API][LOGIN] HTTPException | status={he.status_code} | detail={he.detail}")
        raise
    except Exception as e:
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno en el servidor.")
    
@app.get("/detalles-incidencia")
async def mis_incidencias(
    id_incidencia: str,
    authorization: str = Header(...)
):
    try:
        # Validación del token (código existente)
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        esquema = payload.get("esquema")
        if not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Obtener la incidencia
        resp = supabase.rpc(
            "obtener_incidencia_por_id_foto",
            {
                "esquema_input": esquema,
                "id_incidencia": id_incidencia
            }
        ).execute()

        if not resp.data:
            return {"incidencia": []}

        # Generar URLs firmadas para cada medio
        incidencia = resp.data[0]
        if incidencia.get('medios'):
            logger.info(f"[API] url: {incidencia['medios']}")
            for medio in incidencia['medios']:
                url = supabase.storage.from_('Archivos').create_signed_url(
                    medio['path'],
                    3600  # 1 hora de expiración
                )
                logger.info(f"[API] url={url}")
                logger.info(f"[API] url: {medio['path']}")
                medio['url'] = url

        return {"incidencia": incidencia}

    except Exception as e:
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno al recuperar incidencias.")


class Medio(BaseModel):
    type: str  # "image" o "video"  
    url: str   # URL pública de Supabase

def crear_marca_bloqueo(folder_path: str):
    """Crea un archivo vacío en Supabase para señalizar que la carpeta está prohibida."""
    try:
        # Creamos un archivo de texto vacío
        supabase.storage.from_("Archivos").upload(
            path=f"{folder_path}/.bloqueado",
            file=b"NSFW_DETECTED",
            file_options={"content-type": "text/plain"}
        )
    except Exception as e:
        logger.error(f"Error creando marca de bloqueo: {e}")

def existe_marca_bloqueo(folder_path: str) -> bool:
    """Verifica si existe el archivo de bloqueo en la carpeta."""
    try:
        # Listamos los archivos de la carpeta
        files = supabase.storage.from_("Archivos").list(folder_path)
        return any(f['name'] == '.bloqueado' for f in files)
    except Exception:
        return False
    

async def procesar_archivo_completo(tmp_path, file_path, content_type, folder_path, is_video, incidencia_id, esquema):
    try:
        # 1. ¿Ya ha fallado otro archivo de este lote?
        if existe_marca_bloqueo(folder_path):
            logger.info(f"Omitiendo {file_path}, la incidencia {incidencia_id} ya está bloqueada.")
            return

        # 2. Validar NSFW (Pesado: 2-20 seg)
        await validar_nsfw_api(tmp_path, folder_path=folder_path, is_video=is_video)

        # 3. Si es seguro, subir a Supabase
        with open(tmp_path, "rb") as f:
            supabase.storage.from_("Archivos").upload(
                file_path, f, file_options={"content-type": content_type}
            )

        public_url = supabase.storage.from_("Archivos").get_public_url(file_path)
        
        archivo_obj = {
            "url": public_url,
            "type": "video" if is_video else "image"
        }

        # Llamamos a la RPC creada en el paso 1
        supabase.rpc("agregar_archivo_incidencia", {
            "id_incidencia": incidencia_id,
            "nuevo_archivo": archivo_obj
        }).execute()
        logger.info(f"[SUCCESS] Archivo subido correctamente: {file_path}")

    except HTTPException as e:
        if e.status_code == 400: # Caso NSFW detectado
            logger.warning(f"¡NSFW DETECTADO! Bloqueando incidencia {incidencia_id}")
            
            # A. Bloqueo físico en Storage
            borrar_carpeta("Archivos", folder_path)
            crear_marca_bloqueo(folder_path)

            # B. Bloqueo lógico y obtención de tokens mediante RPC
            try:
                tokens_resp = supabase.rpc(
                    "bloquear_incidencia_nsfw",
                    {
                        "id_incidencia_input": incidencia_id,
                        "esquema_input": esquema
                    }
                ).execute()

                # C. Enviar notificaciones push
                tokens = tokens_resp.data or []
                for t in tokens:
                    try:
                        send_push_notification(
                            expo_token=t["expo_token"],
                            title="Contingut inapropiat detectat",
                            body="La teva incidència ha estat bloquejada per seguretat. Contacta amb suport si creus que és un error.",
                            data={"incidencia_id": incidencia_id, "status": "rechazada"}
                        )
                    except Exception as push_err:
                        logger.error(f"Error enviando push individual: {push_err}")

            except Exception as db_err:
                logger.error(f"Error en RPC bloquear_incidencia_nsfw: {db_err}")

    finally:
        # Limpieza de archivo temporal siempre
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)

# ERROR DE TIEMPO DE EJECUCIÓN + ERROR VISUALIZACIÓN FOTOS + Modificar para subir primero, revisar contenido NFWS luego
@app.post("/upload")
async def upload_file(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    authorization: str = Header(...),
    incidencia_temp_id: str = Form(...),
):
    tmp_path = None
    try:
        # 1. VALIDACIÓN TOKEN
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]
        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")
        user_id = payload.get("email")
        if not user_id:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        esquema = payload.get("esquema")

        # 2. DEFINICIÓN DE RUTAS
        hoy = datetime.now()
        # Ruta virtual en Supabase
        folder_path = f"incidencias/{user_id}/{hoy.year}/{hoy.month:02d}/{hoy.day:02d}/{incidencia_temp_id}"
        file_name = f"{int(hoy.timestamp())}-{file.filename}"
        file_path = os.path.join(folder_path, file_name)
        
        logger.info(f"[UPLOAD] Procesando archivo: {file_name}")

        # 3. RATE LIMIT (Usando tu función existente)
        check_rate_limit(
            user_id=user_id,
            action="upload",
            limit=10,
            window=600,
            folder_path=folder_path
        )

        # 4. GUARDAR ARCHIVO TEMPORAL (Localmente en el servidor)
        # delete=False es crucial porque la BackgroundTask lo necesitará después
        with tempfile.NamedTemporaryFile(delete=False, dir="/tmp") as tmp:
            content = await file.read()
            tmp.write(content)
            tmp_path = tmp.name
        
        logger.info(f"[UPLOAD] Guardado en temporal: {tmp_path}")

        # 5. VALIDACIÓN NSFW (Síncrona)
        # Determinamos si es video
        file_mime = mimetypes.guess_type(file.filename)[0] or file.content_type
        is_video = "video" in (file_mime or "").lower()


        background_tasks.add_task(
            procesar_archivo_completo,
            tmp_path,
            file_path,
            file.content_type,
            folder_path,
            is_video,
            incidencia_temp_id, # Usado como ID real
            esquema
        )

        # 7. OBTENER URL PÚBLICA (Generada determinísticamente o consultada)
        # Nota: get_public_url suele funcionar aunque el archivo no exista aún físicamente
        public_url = supabase.storage.from_("Archivos").get_public_url(file_path)

        # Retornamos al frontend inmediatamente
        return {"status": "queued"}

    except HTTPException as he:
        # Si fue error de NSFW (400) o RateLimit (429), limpiamos el temp local
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)
        raise he
    except Exception as e:
        # Errores inesperados
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)
        logger.error(f"[UPLOAD] Error inesperado: {str(e)}")
        raise HTTPException(status_code=500, detail="Error interno procesando el archivo")

        

class NuevaIncidencia(BaseModel):
    id: str
    titulo: str
    descripcion: str
    tipo: str
    propiedad_id: str
    urgencia: str
    estado: Optional[str] = 'pendiente'
    fecha_creacion: Optional[datetime] = None
    actualizado_en: Optional[datetime] = None
    archivos: List[Medio] = []

@app.post("/nueva-incidencia")
async def crear_incidencia(
    incidencia: NuevaIncidencia,
    authorization: str = Header(...)
):
    try:
        # Validar token
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")

        token = authorization.split(" ")[1]
        payload = verificar_token(token)

        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")

        if not email or not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")
        
        logger.debug(f"BODY RECIBIDO: {incidencia.dict()}")

        # Preparar archivos para la DB
        medios_urls = [{"type": archivo.type, "url": archivo.url} for archivo in incidencia.archivos]

        # Llamada a la función RPC incluyendo el ID del móvil
        resp = supabase.rpc(
            "crear_nueva_incidencia",
            {
                "id_input": str(incidencia.id),  # <--- NUEVO: Enviamos el ID del móvil
                "email_input": str(email),
                "esquema_input": str(esquema),
                "titulo_input": str(incidencia.titulo),
                "descripcion_input": str(incidencia.descripcion),
                "propiedad_input": str(incidencia.propiedad_id),
                "tipo_input": str(incidencia.tipo),
                "urgencia_input": str(incidencia.urgencia),
                "estado_input": str(incidencia.estado),
                "medios_input": []
            }
        ).execute()

        if hasattr(resp, "error") and resp.error:
            logger.error(f"ERROR RPC: {resp.error}")
            raise HTTPException(status_code=400, detail="Error al procesar la solicitud")
        
        return {
            "status": "success",
            "mensaje": "Incidencia creada correctamente",
            "incidencia": resp.data
        }

    except HTTPException as e:
        raise e
    except Exception as e:
        logger.error(f"ERROR inesperado en crear_incidencia: {e}")
        raise HTTPException(status_code=500, detail="Error interno del servidor")


    
@app.get("/obtener_incidencias")
async def obtener_contratos_con_incidencias(authorization: str = Header(...)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Token no válido")

    token = authorization.split(" ")[1]

    payload = verificar_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    email = payload.get("email")
    esquema = payload.get("esquema")

    if not email or not esquema:
        raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

    try:
        # Llamar a la nueva función RPC que devuelve contratos con sus incidencias
        resp = supabase.rpc('obtener_contratos_con_incidencias', {"p_esquema": esquema}).execute()

        if hasattr(resp, 'error') and resp.error:
            raise HTTPException(status_code=403, detail=resp.error.message or "No autorizado")

        if not resp.data:
            return {"contratos": []}

        # La función RPC devuelve contratos con incidencias anidadas
        return {"contratos": resp.data}

    except Exception as e:
        logger.error(f"Error en backend: {e}")
        raise HTTPException(status_code=500, detail="Error interno del servidor")
    
class LoginRequest(BaseModel):
    email: str
    
@app.post("/login-inmobiliaria")
async def login(data: LoginRequest, request: Request):
    try:
        email = data.email.strip()
        logger.info(f"[API][LOGIN-INMO] Inicio login inmobiliaria | ip={request.client.host if request and request.client else 'unknown'} | email_len={len(email)}")

        # Consulta la tabla inmobiliarias_registradas buscando el email en la columna correo_admin_inmobiliaria
        esquema_resp = (
            supabase
            .from_("inmobiliarias_registradas")
            .select("inmobiliaria_esquema")
            .eq("correo_admin_inmobiliaria", email)
            .single()
            .execute()
        )

        logger.debug(f"[API][LOGIN-INMO] Resp esquema status | has_data={bool(esquema_resp.data)}")

        if not esquema_resp.data:
            raise HTTPException(status_code=400, detail="Código de inmobiliaria no válido")

        esquema = esquema_resp.data["inmobiliaria_esquema"]
        logger.info(f"[API][LOGIN-INMO] Esquema encontrado | esquema={esquema}")

        token = crear_token({"email": email, "esquema": esquema})
        logger.info(f"[API][LOGIN-INMO] Token creado correctamente")
        return {"token": token}

    except HTTPException as he:
        logger.warning(f"[API][LOGIN-INMO] HTTPException | status={he.status_code} | detail={he.detail}")
        raise
    except Exception as e:
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno en el servidor.")

@app.get("/get_user_properties")
async def get_user_properties(authorization: str = Header(...)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Token no válido")

    token = authorization.split(" ")[1]
    payload = verificar_token(token)
    if not payload:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    email = payload.get("email")
    esquema = payload.get("esquema")
    if not email or not esquema:
        raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

    try:
        resp = supabase.rpc(
            "get_user_properties",
            {"schema_name": esquema, "email_input": email}
        ).execute()

        if hasattr(resp, "error") and resp.error:
            raise HTTPException(status_code=403, detail=resp.error.message or "No autorizado")

        if not resp.data:
            return {"properties": []}

        return {"properties": resp.data}

    except Exception as e:
        logger.error(f"Error en backend: {e}")
        raise HTTPException(status_code=500, detail="Error interno al recuperar propiedades")


@app.get("/property-incidents/{property_id}")
async def get_property_incidents(property_id: str, authorization: str = Header(...)):
    try:
        logger.info(f"[API][PROPERTY-INCIDENTS] Inicio | property_id={property_id}")
        
        # Validar token
        if not authorization or not authorization.startswith("Bearer "):
            logger.warning("[API][PROPERTY-INCIDENTS] Error: Token no válido")
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            logger.warning("[API][PROPERTY-INCIDENTS] Error: Token inválido o expirado")
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        esquema = payload.get("esquema")
        email = payload.get("email")
        logger.info(f"[API][PROPERTY-INCIDENTS] Token válido | esquema={esquema} | email={email}")
        
        if not esquema:
            logger.warning("[API][PROPERTY-INCIDENTS] Error: Esquema no encontrado en el token")
            raise HTTPException(status_code=401, detail="Esquema no encontrado en el token")

        # Llamar a la función RPC para obtener incidencias
        logger.debug(f"[API][PROPERTY-INCIDENTS] Llamando RPC obtener_incidencias_propiedad con schema_name={esquema} y p_property_id={property_id}")
        
        resp = supabase.rpc(
            "obtener_incidencias_propiedad",  # nombre correcto de la función
            {
                "schema_name": esquema,
                "p_property_id": property_id  # coincide con el parámetro de la función PL/pgSQL
            }
        ).execute()

        logger.debug(f"[API][PROPERTY-INCIDENTS] Respuesta RPC | has_data={bool(resp.data)} | data_length={len(resp.data) if resp.data else 0}")
        
        if hasattr(resp, 'error') and resp.error:
            logger.error(f"[API][PROPERTY-INCIDENTS] Error en RPC: {resp.error}")
            raise HTTPException(status_code=500, detail="Error interno al recuperar incidencias")

        if not resp.data:
            logger.info("[API][PROPERTY-INCIDENTS] No se encontraron incidencias")
            return {"incidents": []}

        logger.info(f"[API][PROPERTY-INCIDENTS] Éxito | incidencias_encontradas={len(resp.data)}")
        return {"incidents": resp.data}

    except HTTPException:
        # Re-lanzar HTTPExceptions para mantener el código de estado
        raise
    except Exception as e:
        logger.error(f"[API][PROPERTY-INCIDENTS] Error inesperado: {str(e)}")
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno al recuperar incidencias.")


@app.get("/property-details/{property_id}")
async def get_property_details(property_id: int, authorization: str = Header(...)):
    try:
        # Validar token
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        esquema = payload.get("esquema")
        if not esquema:
            raise HTTPException(status_code=401, detail="Esquema no encontrado en el token")

        # Llamar a la función RPC para obtener detalles de la propiedad
        resp = supabase.rpc(
            "obtener_detalles_propiedad",
            {
                "schema_name": esquema,
                "property_id": property_id
            }
        ).execute()

        if not resp.data:
            raise HTTPException(status_code=404, detail="Propiedad no encontrada")

        return {"property": resp.data[0]}

    except Exception as e:
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno al recuperar detalles de la propiedad.")

@app.get("/industriales")
async def obtener_industriales(
    authorization: str = Header(...)
):
    try:
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        esquema = payload.get("esquema")
        if not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Llamar a la función RPC obtener_industriales
        rpc_response = supabase.rpc(
            "obtener_industriales",
            {
                "esquema_input": esquema
            }
        ).execute()

        # Verificar respuesta RPC
        if rpc_response.data is None:
            raise HTTPException(status_code=500, detail="No se recibió respuesta válida de la función RPC")

        return {
            "status": "success",
            "industriales": rpc_response.data
        }

    except HTTPException:
        # Re-lanzar HTTPExceptions para mantener el código de estado correcto
        raise
    except Exception as e:
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno al recuperar industriales.")
    
class NuevaGestion(BaseModel):
    incidencia_id: str
    descripcion: str
    visibility: Optional[str] = "todos"  # "todos" o "interno", por defecto "todos"
    aseguranza: Optional[bool] = False  # Campo booleano para aseguramiento

class AdjuntoBase64(BaseModel):
    nombre: str
    contenido: str  # "data:application/pdf;base64,..."
    tipo: str  # "application/pdf"

class EmailRequest(BaseModel):
    destinatario_aseguranza: str
    asunto_aseguranza: str
    mensaje_aseguranza: str
    incidencia_id: str
    adjuntos: Optional[List[AdjuntoBase64]] = []  # Lista de adjuntos en base64

class CambiarEstadoRequest(BaseModel):
    incidencia_id: str
    nuevo_estado: str
    aseguranza_input: Optional[bool] = False  # Campo booleano para aseguramiento (renombrado para coincidir con frontend)

class AsignarIndustrialRequest(BaseModel):
    incidencia_id: str
    correo_gestion: str
    nombre_industrial: Optional[str] = None
    correo_industrial: Optional[str] = None
    archivos: Optional[dict] = None
    telefono_industrial: Optional[str] = None
    pdf_adjunto: Optional[AdjuntoBase64] = None  # PDF adjunto en base64
    logo_url: Optional[str] = None  # URL opcional del logo para el correo
    # Campos del inquilino/llogater
    inquilino_nombre: Optional[str] = None
    inquilino_email: Optional[str] = None
    inquilino_telefono: Optional[str] = None

@app.post("/nueva-gestion")
async def crear_gestion(
    gestion: NuevaGestion,
    authorization: str = Header(...),
):
    try:
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")
        if not email or not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Validar visibility
        if gestion.visibility not in ["todos", "interno"]:
            raise HTTPException(status_code=400, detail="El campo 'visibility' debe ser 'todos' o 'interno'")

        # Insertar gestión usando RPC
        rpc_response = supabase.rpc(
            "añadir_gestion",
            {
                "esquema_input": esquema,
                "usuario_input": email,
                "id_incidencia_input": gestion.incidencia_id,
                "descripcion_input": gestion.descripcion,
                "visibility_input": gestion.visibility
            }
        ).execute()

        if rpc_response.data is None or not isinstance(rpc_response.data, dict):
            raise HTTPException(status_code=500, detail="Respuesta inesperada de la RPC")

        result = rpc_response.data
        if result.get("status") != "success":
            raise HTTPException(status_code=500, detail=f"Error RPC: {result.get('message', 'Error desconocido')}")

       # ------------------------------
        # Enviar notificaciones push
        # ------------------------------

        # Si la visibilidad es "interno", no enviar notificaciones
        if gestion.visibility != "interno":
            # Obtener tokens desde Supabase usando la función RPC
            tokens_resp = supabase.rpc(
                "obtener_tokens_para_incidencia",
                {
                    "esquema_input": esquema,
                    "id_incidencia_input": gestion.incidencia_id
                }
            ).execute()

            tokens = tokens_resp.data or []

            # Enviar notificaciones push a cada token
            for t in tokens:
                send_push_notification(
                    expo_token=t["token"],
                    title="Nova gestió en la teva incidència",
                    body=f"S'ha afegit una nova gestió a la teva incidència!",
                    data={"incidencia_id": gestion.incidencia_id}
                )

        return {
            "status": "success",
            "mensaje": "Gestión añadida correctamente",
            "gestion": result.get("data")
        }

    except Exception as e:
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno del servidor")


@app.get("/historial-gestiones/{incidencia_id}")
async def historial_gestiones(
    incidencia_id: str,
    authorization: str = Header(...)
):
    try:
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")

        if not email or not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        rpc_response = supabase.rpc(
            "historial_gestiones",
            {
                "esquema_input": esquema,
                "id_incidencia_input": incidencia_id
            }
        ).execute()

        # Si rpc_response.data es None -> fallo de la consulta o incidencia no existe
        if rpc_response.data is None:
            raise HTTPException(status_code=404, detail="No se encontró la incidencia")

        # Mapear el campo 'visible_para' de la base de datos a 'visibility' para el frontend
        gestiones_mapeadas = []
        if rpc_response.data:
            for gestion in rpc_response.data:
                gestion_mapeada = dict(gestion)
                # Mapear visible_para -> visibility
                if 'visible_para' in gestion_mapeada:
                    gestion_mapeada['visibility'] = gestion_mapeada.pop('visible_para')
                gestiones_mapeadas.append(gestion_mapeada)

        return {
            "status": "success",
            "gestiones": gestiones_mapeadas
        }

    except Exception as e:
        logger.error(f"Error inesperado: {str(e)}")
        raise HTTPException(status_code=500, detail="Error interno del servidor")

@app.delete("/eliminar-incidencias")
async def eliminar_incidencia(
    incidencia_id: str,
    authorization: str = Header(...)
):
    try:
        logger.info(f"[API][DELETE] Inicio eliminación | incidencia_id={incidencia_id}")
        
        # Validar que el ID sea un UUID
        try:
            incidencia_id = str(uuid.UUID(incidencia_id))
            logger.debug(f"[API][DELETE] UUID válido: {incidencia_id}")
        except ValueError:
            logger.warning(f"[API][DELETE] Error: UUID inválido: {incidencia_id}")
            raise HTTPException(status_code=400, detail="ID inválido")

        # Validar token
        if not authorization or not authorization.startswith("Bearer "):
            logger.warning("[API][DELETE] Error: Token no válido")
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            logger.warning("[API][DELETE] Error: Token inválido o expirado")
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")
        logger.info(f"[API][DELETE] Token válido | email={email} | esquema={esquema}")
        
        if not email or not esquema:
            logger.warning("[API][DELETE] Error: Datos insuficientes en el token")
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Llamada a Supabase
        logger.debug(f"[API][DELETE] Llamando eliminar_incidencia con esquema={esquema}, incidencia_id={incidencia_id}")
        resp = supabase.rpc(
            "eliminar_incidencia",
            {
                "esquema_input": str(esquema),
                "incidencia_id_input": incidencia_id
            }
        ).execute()
        
        logger.debug(f"[API][DELETE] Respuesta: {resp.data}")
        
        if hasattr(resp, 'error') and resp.error:
            logger.error(f"[API][DELETE] Error en RPC: {resp.error}")
            raise HTTPException(status_code=500, detail="Error interno del servidor")

        # Manejar la respuesta de la función RPC
        if not resp.data:
            logger.error("[API][DELETE] Error: No se recibió respuesta de la base de datos")
            raise HTTPException(status_code=500, detail="No se recibió respuesta de la base de datos")
        
        data = resp.data[0]["data"]
        archivos = data.get("archivos", [])
        
        # Eliminar archivos del bucket
        for archivo in archivos:
            file_path = archivo.get("url")
            if file_path:
                delete_resp = supabase.storage.from_("Archivos").remove([file_path])
                logger.info(f"[API][DELETE] Archivo eliminado | path={file_path} | resp={delete_resp}")

        result = resp.data
        logger.debug(f"[API][DELETE] Resultado procesado: {result}")
        
        # Si la función devuelve un objeto con status
        if isinstance(result, dict) and result.get('status') == 'error':
            logger.warning(f"[API][DELETE] Error en función: {result.get('message')}")
            raise HTTPException(status_code=400, detail=result.get('message', 'Error al eliminar incidencia'))
        
        # Si es una lista (caso poco probable pero defensivo)
        if isinstance(result, list) and len(result) > 0:
            result = result[0]
            if result.get('status') == 'error':
                logger.warning(f"[API][DELETE] Error en función (lista): {result.get('message')}")
                raise HTTPException(status_code=400, detail=result.get('message', 'Error al eliminar incidencia'))

        logger.info(f"[API][DELETE] Éxito: Incidencia eliminada correctamente")
        return {
            "status": "success", 
            "mensaje": "Incidencia eliminada correctamente", 
            "incidencia_id": incidencia_id
        }
        
    except HTTPException:
        # Re-lanzar HTTPExceptions para mantener el código de estado
        raise
    except APIError as e:
        logger.error(f"[API][DELETE] Error de API: {e}")
        error_details = str(e)
        if "invalid input syntax for type integer" in error_details:
            raise HTTPException(status_code=500, detail="Error en la estructura de la base de datos. La columna esperada no coincide.")
        else:
            raise HTTPException(status_code=500, detail="Error interno del servidor")
    except Exception as e:
        logger.error(f"[API][DELETE] Error inesperado: {str(e)}")
        logger.exception("[API][DELETE] Traceback:")
        raise HTTPException(status_code=500, detail="Error interno del servidor")

@app.post("/enviar-email-aseguranza")
async def enviar_email(
    email_data: EmailRequest,
    authorization: str = Header(...)
):
    """
    Envía un email a aseguradoras usando OAuth 2.0 de Microsoft.
    Los correos se envían automáticamente a bielmaritrote@gmail.com y gestio@cafur.es
    """
    try:
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")

        if not email or not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Obtener token OAuth para aseguradoras
        access_token = await get_oauth_token_for_aseguranza()
        if not access_token:
            raise HTTPException(
                status_code=401,
                detail="Token OAuth no configurado. Use /configurar-token-aseguranza primero."
            )

        # Destinatarios fijos para aseguradoras
        destinatarios_aseguranza = [
            "bielmaritrote@gmail.com",
            "bmari@cafur.es"
        ]
        
        # Asunto fix i cos amb formatat millorat
        asunto_aseguranza = "Nova Incidència a gestionar (Dept. d'incidències)"
        mensaje_aseguranza = f"""
<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #333; margin-bottom: 10px; font-size: 18px;">NOVA INCIDÈNCIA A GESTIONAR</h2>
    <p style="margin: 0 0 20px 0; font-weight: bold;">Dept. d'incidències</p>
    
    <h3 style="color: #333; margin: 20px 0 10px 0; font-size: 16px;">DETALLS DE LA INCIDÈNCIA</h3>
    <p><b>Assumpte:</b> {email_data.asunto_aseguranza}</p>
    <p><b>Descripció:</b> {email_data.mensaje_aseguranza}</p>
    <p><b>Usuari que reporta:</b> {email}</p>
    <p><b>Data i hora:</b> {datetime.now().strftime('%d/%m/%Y a les %H:%M:%S')}</p>
    
    <p style="margin: 20px 0;">Per fer el seguiment podeu accedir a través d'aquest <a href="https://bimatroincidencias-og8ts5kub-embi44s-projects.vercel.app//GestionIncidencia/{email_data.incidencia_id}" style="color: #333; text-decoration: underline;">enllaç</a>.</p>
    
    <p style="margin-top: 30px;">Salutacions,<br>
    <b>Dept. d'incidències</b></p>
    
    <p style="font-style: italic; color: #666; font-size: 12px;">Aquest és un missatge automàtic del sistema</p>
</div>
        """.strip()

        # Procesar adjuntos base64
        archivos_adjuntos = []
        if email_data.adjuntos:
            try:
                # Convertir los adjuntos base64 a archivos temporales
                adjuntos_data = [adjunto.dict() for adjunto in email_data.adjuntos]
                archivos_adjuntos = procesar_adjuntos_base64(adjuntos_data)
                logger.info(f"[API][EMAIL-ASEGURANZA] Procesados {len(archivos_adjuntos)} adjuntos")
            except Exception as e:
                logger.error(f"[API][EMAIL-ASEGURANZA] Error procesando adjuntos: {e}")

        # Enviar a cada destinatario usando OAuth (con intento de refresh en 401)
        resultados_envio = []
        for destinatario in destinatarios_aseguranza:
            try:
                success = email_app.send_personal_email(
                    access_token=access_token,
                    to_email=destinatario,
                    subject=asunto_aseguranza,
                    body=mensaje_aseguranza,
                    is_html=True,
                    attachments=archivos_adjuntos
                )
                
                if success:
                    resultados_envio.append({
                        "destinatario": destinatario,
                        "estado": "enviado",
                        "metodo": "OAuth"
                    })
                else:
                    # Intentar refrescar tokens y reintentar una vez
                    refreshed = await refresh_oauth_tokens_internal()
                    if refreshed and oauth_store.get("access_token"):
                        retry_success = email_app.send_personal_email(
                            access_token=oauth_store["access_token"],
                            to_email=destinatario,
                            subject=asunto_aseguranza,
                            body=mensaje_aseguranza,
                            is_html=True,
                            attachments=archivos_adjuntos
                        )
                        if retry_success:
                            resultados_envio.append({
                                "destinatario": destinatario,
                                "estado": "enviado",
                                "metodo": "OAuth (refrescado)"
                            })
                        else:
                            resultados_envio.append({
                                "destinatario": destinatario,
                                "estado": "error",
                                "metodo": "OAuth falló tras refresh"
                            })
                    else:
                        resultados_envio.append({
                            "destinatario": destinatario,
                            "estado": "error",
                            "metodo": "OAuth falló (sin refresh)"
                        })
                    
            except Exception as e:
                logger.error(f"Error al enviar a {destinatario}: {e}")
                resultados_envio.append({
                    "destinatario": destinatario,
                    "estado": "error",
                    "error": str(e)
                })

        # Limpiar archivos temporales
        for archivo in archivos_adjuntos:
            try:
                os.unlink(archivo)
            except Exception as e:
                        logger.warning(f"[API][EMAIL-ASEGURANZA] Error eliminando archivo temporal {archivo}: {e}")

        # Verificar si al menos un envío fue exitoso
        envios_exitosos = [r for r in resultados_envio if r["estado"] == "enviado"]
        
        if envios_exitosos:
            return {
                "status": "success",
                "mensaje": f"Emails enviados correctamente a {len(envios_exitosos)} destinatario(s)",
                "resultados": resultados_envio,
                "destinatarios": destinatarios_aseguranza,
                "asunto": asunto_aseguranza
            }
        else:
            raise HTTPException(
                status_code=500,
                detail="Error al enviar emails a aseguradoras con OAuth"
            )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error inesperado en envío a aseguradoras: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail="Error interno del servidor al enviar email a aseguradoras"
        )

@app.options("/cambiar-estado")
async def cambiar_estado_options():
    """Manejar peticiones CORS preflight para cambiar-estado"""
    return JSONResponse(
        content={"message": "OK"},
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
    )

@app.get("/test-rpc-function")
async def test_rpc_function(authorization: str = Header(...)):
    """Endpoint de prueba para verificar que la función RPC existe y funciona"""
    try:
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")

        if not email or not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Probar la función RPC con datos de prueba
        test_response = supabase.rpc(
            "cambiar_estado_incidencia",
            {
                "p_incidencia_id": "00000000-0000-0000-0000-000000000000",  # UUID de prueba
                "p_nuevo_estado": "test",
                "esquema_input": esquema
            }
        ).execute()

        return {
            "message": "Función RPC existe y responde",
            "response": str(test_response),
            "data": test_response.data,
            "error": getattr(test_response, 'error', None)
        }

    except Exception as e:
        return {
            "message": "Error al probar función RPC",
            "error": str(e),
            "traceback": traceback.format_exc()
        }

@app.post("/cambiar-estado")
async def cambiar_estado_incidencia(
    estado_data: CambiarEstadoRequest,
    authorization: str = Header(...)
):
    """
    Cambia el estado de una incidencia específica.
    
    Requisitos:
    - Token JWT válido
    - Permisos para cambiar el estado
    - Incidencia debe existir
    """
    try:
        logger.debug(f"=== DEBUG CAMBIAR ESTADO ===")
        logger.debug(f"Datos recibidos: {estado_data}")
        logger.debug(f"Authorization header: {authorization}")
        
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            logger.warning("Error: Token no válido")
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            logger.warning("Error: Token inválido o expirado")
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")
        logger.debug(f"Email del usuario: {email}")
        logger.debug(f"Esquema: {esquema}")

        if not email or not esquema:
            logger.warning("Error: Datos insuficientes en el token")
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Validar que se proporcionaron los datos requeridos
        if not estado_data.incidencia_id or not estado_data.nuevo_estado:
            logger.warning("Error: Datos inválidos")
            raise HTTPException(
                status_code=400, 
                detail="Datos inválidos: incidencia_id y nuevo_estado son requeridos"
            )

        logger.debug(f"Llamando a RPC con parámetros:")
        logger.debug(f"  - p_incidencia_id: {estado_data.incidencia_id}")
        logger.debug(f"  - p_nuevo_estado: {estado_data.nuevo_estado}")
        logger.debug(f"  - esquema_input: {esquema}")
        logger.debug(f"🔍 DEBUG - aseguranza_input recibido: {estado_data.aseguranza_input}")
        logger.debug(f"🔍 DEBUG - tipo de aseguranza_input: {type(estado_data.aseguranza_input)}")

        # Llamar a la función RPC para cambiar el estado
        try:
            rpc_response = supabase.rpc(
                "cambiar_estado_incidencia",
                {
                    "p_incidencia_id": estado_data.incidencia_id,
                    "p_nuevo_estado": estado_data.nuevo_estado,
                    "esquema_input": esquema,
                    "aseguranza_input": estado_data.aseguranza_input
                }
            ).execute()
            
            logger.debug(f"Respuesta RPC recibida: {rpc_response}")
            logger.debug(f"Tipo de respuesta: {type(rpc_response)}")
            logger.debug(f"Datos de respuesta: {rpc_response.data}")
            
        except APIError as api_error:
            logger.error(f"Error de API: {api_error}")
            error_details = api_error.details if hasattr(api_error, 'details') else str(api_error)
            
            # Si es el error de incidencia no encontrada, devolver 404
            if "P0001" in str(error_details) or "Incidencia no encontrada" in str(error_details):
                logger.info("Incidencia no encontrada según la función RPC")
                raise HTTPException(
                    status_code=404, 
                    detail=f"Incidencia con ID {estado_data.incidencia_id} no encontrada"
                )
            else:
                logger.error(f"Otro error de API: {error_details}")
                raise HTTPException(
                    status_code=500, 
                    detail="Error interno del servidor al cambiar estado"
                )
        except Exception as rpc_error:
            logger.error(f"Error inesperado al llamar RPC: {rpc_error}")
            logger.exception("Traceback RPC:")
            
            # Fallback: actualización directa
            try:
                logger.info("Intentando actualización directa en la tabla...")
                logger.debug(f"🔍 DEBUG - valores a actualizar: estado={estado_data.nuevo_estado}, aseguranza={estado_data.aseguranza_input}")
                
                tabla_incidencias = f"{esquema}.incidencias"
                update_response = supabase.table(tabla_incidencias).update({
                    "estado": estado_data.nuevo_estado,
                    "actualizado_en": datetime.now().isoformat(),
                    "aseguranza": estado_data.aseguranza_input
                }).eq("incidencia_id", estado_data.incidencia_id).execute()
                
                logger.debug(f"Respuesta de actualización directa: {update_response}")
                
                if not update_response.data:
                    raise HTTPException(
                        status_code=404, 
                        detail="Incidencia no encontrada"
                    )
                
                return {
                    "message": "Estado actualizado correctamente (método directo)",
                    "incidencia_id": str(estado_data.incidencia_id),
                    "nuevo_estado": estado_data.nuevo_estado
                }
                
            except Exception as direct_error:
                logger.error(f"Error en actualización directa: {direct_error}")
                raise HTTPException(
                    status_code=500, 
                    detail=f"Error al cambiar estado: {str(rpc_error)}"
                )

        # Verificar si hay error en la respuesta
        if hasattr(rpc_response, 'error') and rpc_response.error:
            logger.error(f"Error en RPC: {rpc_response.error}")
            raise HTTPException(
                status_code=500, 
                detail="Error interno del servidor al cambiar estado"
            )

        # Verificar respuesta RPC
        if rpc_response.data is None:
            logger.error("Error: No se recibió respuesta válida de la función RPC")
            raise HTTPException(
                status_code=500, 
                detail="No se recibió respuesta válida de la función RPC"
            )

        result = rpc_response.data
        logger.debug(f"Resultado procesado: {result}")

        # Manejar respuesta booleana (función simple)
        if isinstance(result, bool):
            if result:
                logger.info("✅ Estado actualizado correctamente")
                return {
                    "message": "Estado actualizado correctamente",
                    "incidencia_id": str(estado_data.incidencia_id),
                    "nuevo_estado": estado_data.nuevo_estado
                }
            else:
                logger.warning("❌ Error: La función retornó FALSE")
                raise HTTPException(
                    status_code=500, 
                    detail="Error al actualizar el estado"
                )
        else:
            # Respuesta inesperada
            logger.warning(f"⚠️ Tipo de respuesta inesperado: {type(result)} - Valor: {result}")
            return {
                "message": "Estado actualizado correctamente",
                "incidencia_id": str(estado_data.incidencia_id),
                "nuevo_estado": estado_data.nuevo_estado
            }

    except HTTPException:
        # Re-lanzar HTTPExceptions para mantener el código de estado
        logger.debug("Re-lanzando HTTPException")
        raise
    except APIError as e:
        # Manejar errores específicos de PostgREST/Supabase
        error_details = e.details if hasattr(e, 'details') else str(e)
        logger.error(f"Error de API: {error_details}")
        logger.exception("Traceback:")
        
        # Verificar si es el error de incidencia no encontrada
        if "P0001" in str(error_details) or "Incidencia no encontrada" in str(error_details):
            raise HTTPException(status_code=404, detail="Incidencia no encontrada")
        else:
            raise HTTPException(
                status_code=500, 
                detail="Error interno del servidor al cambiar estado"
            )
    except Exception as e:
        error_message = str(e)
        logger.error(f"Error inesperado: {error_message}")
        logger.exception("Traceback completo:")
        
        # Manejar errores específicos de tu función RPC
        if "Incidencia no encontrada" in error_message or "P0001" in error_message:
            raise HTTPException(status_code=404, detail="Incidencia no encontrada")
        else:
            raise HTTPException(
                status_code=500, 
                detail="Error interno del servidor al cambiar estado"
            )

@app.get("/industriales-asignados/{incidencia_id}")
async def obtener_industriales_asignados_endpoint(
    incidencia_id: str,
    authorization: str = Header(...)
):
    """
    Obtiene todos los industriales asignados a una incidencia específica.
    
    Requisitos:
    - Token JWT válido
    - Incidencia debe existir
    """
    try:
        logger.info(f"[API][INDUSTRIALES-ASIGNADOS] Inicio | incidencia_id={incidencia_id}")
        
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            logger.warning("[API][INDUSTRIALES-ASIGNADOS] Error: Token no válido")
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            logger.warning("[API][INDUSTRIALES-ASIGNADOS] Error: Token inválido o expirado")
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        esquema = payload.get("esquema")
        email = payload.get("email")
        logger.info(f"[API][INDUSTRIALES-ASIGNADOS] Token válido | esquema={esquema} | email={email}")
        
        if not esquema:
            logger.warning("[API][INDUSTRIALES-ASIGNADOS] Error: Esquema no encontrado en el token")
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Validar que el incidencia_id sea un UUID válido
        try:
            uuid.UUID(incidencia_id)
        except ValueError:
            logger.warning(f"[API][INDUSTRIALES-ASIGNADOS] Error: UUID inválido: {incidencia_id}")
            raise HTTPException(status_code=400, detail="ID de incidencia inválido")

        # Llamar a la función RPC para obtener industriales asignados
        logger.debug(f"[API][INDUSTRIALES-ASIGNADOS] Llamando RPC con esquema={esquema} e incidencia_id={incidencia_id}")
        
        rpc_response = supabase.rpc(
            "obtener_industriales_asignados",
            {
                "esquema_input": esquema,
                "incidencia_id_input": incidencia_id
            }
        ).execute()

        logger.debug(f"[API][INDUSTRIALES-ASIGNADOS] Respuesta RPC | has_data={bool(rpc_response.data)}")
        
        if hasattr(rpc_response, 'error') and rpc_response.error:
            logger.error(f"[API][INDUSTRIALES-ASIGNADOS] Error en RPC: {rpc_response.error}")
            raise HTTPException(status_code=500, detail="Error interno del servidor")

        if not rpc_response.data:
            logger.error("[API][INDUSTRIALES-ASIGNADOS] No se recibió respuesta de la base de datos")
            raise HTTPException(status_code=500, detail="No se recibió respuesta de la base de datos")

        result = rpc_response.data
        
        # La función RPC devuelve un objeto JSON con status y data
        if isinstance(result, dict):
            if result.get('status') == 'error':
                logger.warning(f"[API][INDUSTRIALES-ASIGNADOS] Error en función: {result.get('message')}")
                raise HTTPException(status_code=400, detail=result.get('message', 'Error al obtener industriales asignados'))
            
            logger.info(f"[API][INDUSTRIALES-ASIGNADOS] Éxito | registros={len(result.get('data', []))}")
            return {
                "status": "success",
                "industriales": result.get('data', [])
            }
        
        logger.info(f"[API][INDUSTRIALES-ASIGNADOS] Éxito")
        return {
            "status": "success",
            "industriales": result
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[API][INDUSTRIALES-ASIGNADOS] Error inesperado: {str(e)}")
        logger.exception("[API][INDUSTRIALES-ASIGNADOS] Traceback:")
        raise HTTPException(status_code=500, detail="Error interno del servidor")

@app.post("/asignar-industrial")
async def asignar_industrial_endpoint(
    asignacion: AsignarIndustrialRequest,
    authorization: str = Header(...)
):
    """
    Asigna un industrial a una incidencia específica.
    
    Requisitos:
    - Token JWT válido
    - Incidencia debe existir
    - campos del industrial
    """
    try:
        logger.info(f"[API][ASIGNAR-INDUSTRIAL] Inicio | incidencia_id={asignacion.incidencia_id}")
        
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            logger.warning("[API][ASIGNAR-INDUSTRIAL] Error: Token no válido")
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            logger.warning("[API][ASIGNAR-INDUSTRIAL] Error: Token inválido o expirado")
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")
        logger.info(f"[API][ASIGNAR-INDUSTRIAL] Token válido | esquema={esquema} | email={email}")
        
        if not email or not esquema:
            logger.warning("[API][ASIGNAR-INDUSTRIAL] Error: Datos insuficientes en el token")
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Validar que el incidencia_id sea un UUID válido
        try:
            uuid.UUID(asignacion.incidencia_id)
        except ValueError:
            logger.warning(f"[API][ASIGNAR-INDUSTRIAL] Error: UUID inválido: {asignacion.incidencia_id}")
            raise HTTPException(status_code=400, detail="ID de incidencia inválido")

        # Llamar a la función RPC para asignar industrial
        logger.debug(f"[API][ASIGNAR-INDUSTRIAL] Llamando RPC con esquema={esquema}")
        
        rpc_response = supabase.rpc(
            "asignar_industrial",
            {
                "esquema_input": esquema,
                "incidencia_id_input": asignacion.incidencia_id,
                "correo_gestion_input": asignacion.correo_gestion,
                "nombre_industrial_input": asignacion.nombre_industrial,
                "correo_industrial_input": asignacion.correo_industrial,
                "archivos_input": asignacion.archivos,
                "telefono_industrial_input": asignacion.telefono_industrial
            }
        ).execute()

        logger.debug(f"[API][ASIGNAR-INDUSTRIAL] Respuesta RPC | has_data={bool(rpc_response.data)}")
        
        if hasattr(rpc_response, 'error') and rpc_response.error:
            logger.error(f"[API][ASIGNAR-INDUSTRIAL] Error en RPC: {rpc_response.error}")
            raise HTTPException(status_code=500, detail="Error interno del servidor")

        if not rpc_response.data:
            logger.error("[API][ASIGNAR-INDUSTRIAL] No se recibió respuesta de la base de datos")
            raise HTTPException(status_code=500, detail="No se recibió respuesta de la base de datos")

        result = rpc_response.data
        
        # La función RPC devuelve un objeto JSON con status y data
        if isinstance(result, dict):
            if result.get('status') == 'error':
                logger.warning(f"[API][ASIGNAR-INDUSTRIAL] Error en función: {result.get('message')}")
                raise HTTPException(status_code=400, detail=result.get('message', 'Error al asignar industrial'))
            
            logger.info(f"[API][ASIGNAR-INDUSTRIAL] Éxito")

            # Envío de correo al industrial asignado (si hay correo)
            email_envio = None
            try:
                if asignacion.correo_industrial:
                    # Obtener datos completos de la incidencia
                    incidencia_data = None
                    try:
                        incidencia_resp = supabase.rpc(
                            "obtener_incidencia_por_id_foto",
                            {
                                "esquema_input": esquema,
                                "id_incidencia": asignacion.incidencia_id
                            }
                        ).execute()
                        
                        if incidencia_resp.data:
                            incidencia_data = incidencia_resp.data[0]
                            logger.debug(f"[API][ASIGNAR-INDUSTRIAL] Datos de incidencia obtenidos: {incidencia_data.keys()}")
                    except Exception as e:
                        logger.error(f"[API][ASIGNAR-INDUSTRIAL] Error obteniendo datos de incidencia: {e}")

                    # Procesar PDF adjunto si existe
                    archivos_adjuntos = []
                    if asignacion.pdf_adjunto:
                        try:
                            # Convertir el PDF base64 a archivo temporal
                            adjunto_data = asignacion.pdf_adjunto.dict()
                            archivos_adjuntos = procesar_adjuntos_base64([adjunto_data])
                            logger.info(f"[API][ASIGNAR-INDUSTRIAL] Procesado PDF adjunto: {len(archivos_adjuntos)} archivo(s)")
                        except Exception as e:
                            logger.error(f"[API][ASIGNAR-INDUSTRIAL] Error procesando PDF adjunto: {e}")

                    # Obtener/validar token OAuth
                    access_token = await get_oauth_token_for_aseguranza()
                    if not access_token:
                        raise Exception("Token OAuth no configurado")

                    asunto = f"💰 Sol·licitud de Pressupost - {asignacion.incidencia_id}"
                    # Usar datos del inquilino enviados directamente desde el frontend
                    tenant_name = asignacion.inquilino_nombre or 'N/A'
                    tenant_email = asignacion.inquilino_email or 'N/A'
                    tenant_phone = asignacion.inquilino_telefono or 'N/A'
                    
                    # Si no se enviaron datos del inquilino, intentar obtenerlos de la base de datos como fallback
                    if tenant_name == 'N/A' and incidencia_data:
                        try:
                            # Variantes posibles de estructura
                            if isinstance(incidencia_data.get('inquilino'), dict):
                                t = incidencia_data.get('inquilino')
                                tenant_name = t.get('nombre') or t.get('nom') or tenant_name
                                tenant_email = t.get('email') or tenant_email
                                tenant_phone = t.get('telefono') or t.get('telefon') or tenant_phone
                            elif isinstance(incidencia_data.get('llogater'), dict):
                                t = incidencia_data.get('llogater')
                                tenant_name = t.get('nombre') or t.get('nom') or tenant_name
                                tenant_email = t.get('email') or tenant_email
                                tenant_phone = t.get('telefono') or t.get('telefon') or tenant_phone
                            else:
                                tenant_name = incidencia_data.get('inquilino_nombre') or incidencia_data.get('llogater_nom') or tenant_name
                                tenant_email = incidencia_data.get('inquilino_email') or incidencia_data.get('llogater_email') or tenant_email
                                tenant_phone = incidencia_data.get('inquilino_telefono') or incidencia_data.get('llogater_telefon') or tenant_phone
                        except Exception:
                            pass
                    # Construir el cuerpo del correo amb formatat millorat
                    cuerpo_html = f"""
<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #333; margin-bottom: 10px; font-size: 18px;">SOL·LICITUD DE PRESSUPOST</h2>
    <p style="margin: 0 0 20px 0; font-weight: bold;">CAFUR GESTIONA S.L.</p>
    
    <p>Estimat/da <b>{asignacion.nombre_industrial or 'Col·laborador'}</b>,</p>
    
    <p>Ens posem en contacte amb vostè per sol·licitar un pressupost per a la següent incidència:</p>
    
    <h3 style="color: #333; margin: 20px 0 10px 0; font-size: 16px;">DETALLS DE LA INCIDÈNCIA</h3>
    <p><b>ID d'Incidència:</b> {asignacion.incidencia_id}</p>"""

                    # Agregar datos de la incidencia si están disponibles
                    if incidencia_data:
                        cuerpo_html += f"""
    <p><b>Títol:</b> {incidencia_data.get('titulo', 'N/A')}</p>
    <p><b>Descripció:</b> {incidencia_data.get('descripcion', 'N/A')}</p>
    <p><b>Tipus:</b> {incidencia_data.get('tipo', 'N/A')}</p>
    <p><b>Urgència:</b> {incidencia_data.get('urgencia', 'N/A')}</p>
    <p><b>Estat:</b> {incidencia_data.get('estado', 'N/A')}</p>
    <p><b>Data de Creació:</b> {incidencia_data.get('fecha_creacion', 'N/A')}</p>"""

                    cuerpo_html += f"""
    
    <h3 style="color: #333; margin: 20px 0 10px 0; font-size: 16px;">INFORMACIÓ DEL LLOCATER</h3>
    <p><b>Nom:</b> {tenant_name}</p>
    <p><b>Correu:</b> {tenant_email}</p>
    <p><b>Telèfon:</b> {tenant_phone}</p>"""

                    if not any(v and v != 'N/A' for v in [tenant_name, tenant_email, tenant_phone]):
                        cuerpo_html += "<p>Informació del llogater no disponible</p>"

                    cuerpo_html += f"""
    
    <h3 style="color: #333; margin: 20px 0 10px 0; font-size: 16px;">INFORMACIÓ DE CONTACTE</h3>
    <p><b>Correu de Gestió:</b> {asignacion.correo_gestion}</p>
    <p><b>Data de Sol·licitud:</b> {datetime.now().strftime('%d/%m/%Y a les %H:%M:%S')}</p>
    
    <p style="margin: 20px 0;"><b>Sol·licitem que ens proporcioni un pressupost detallat per a la resolució d'aquesta incidència.</b></p>
    
    <p>Tots els detalls addicionals estan disponibles en el PDF adjuntat.</p>
    
    <p>Si necessita més informació o vol visitar l'immoble, no dubti a contactar-nos.</p>
    
    <p style="margin-top: 30px;">Gràcies per la seva atenció,<br>
    <b>CAFUR GESTIONA S.L.</b></p>
    
    <p style="font-style: italic; color: #666; font-size: 12px;">Aquest és un missatge automàtic del sistema</p>
</div>
                    """.strip()
                    
                    cuerpo = cuerpo_html

                    sent = email_app.send_personal_email(
                        access_token=access_token,
                        to_email=asignacion.correo_industrial,
                        subject=asunto,
                        body=cuerpo,
                        is_html=True,
                        attachments=archivos_adjuntos
                    )

                    if not sent:
                        # Intentar refrescar y reintentar una vez
                        refreshed = await refresh_oauth_tokens_internal()
                        if refreshed and oauth_store.get("access_token"):
                            sent = email_app.send_personal_email(
                                access_token=oauth_store["access_token"],
                                to_email=asignacion.correo_industrial,
                                subject=asunto,
                                body=cuerpo,
                                is_html=True,
                                attachments=archivos_adjuntos
                            )
                    email_envio = "enviado" if sent else "error"
                    
                    # Limpiar archivos temporales
                    for archivo in archivos_adjuntos:
                        try:
                            os.unlink(archivo)
                        except Exception as e:
                            logger.warning(f"[API][ASIGNAR-INDUSTRIAL] Error eliminando archivo temporal {archivo}: {e}")
                            
            except Exception as mail_err:
                logger.error(f"[API][ASIGNAR-INDUSTRIAL] Error enviando mail al industrial: {mail_err}")
                email_envio = "error"

            return {
                "status": "success",
                "mensaje": "Industrial asignado correctamente",
                "data": result.get('data'),
                "email_industrial": email_envio,
            }
        
        logger.info(f"[API][ASIGNAR-INDUSTRIAL] Éxito")

        # Envío de correo al industrial asignado (si hay correo)
        email_envio = None
        try:
            if asignacion.correo_industrial:
                # Obtener datos completos de la incidencia
                incidencia_data = None
                try:
                    incidencia_resp = supabase.rpc(
                        "obtener_incidencia_por_id_foto",
                        {
                            "esquema_input": esquema,
                            "id_incidencia": asignacion.incidencia_id
                        }
                    ).execute()
                    
                    if incidencia_resp.data:
                        incidencia_data = incidencia_resp.data[0]
                        logger.debug(f"[API][ASIGNAR-INDUSTRIAL] Datos de incidencia obtenidos: {incidencia_data.keys()}")
                except Exception as e:
                    logger.error(f"[API][ASIGNAR-INDUSTRIAL] Error obteniendo datos de incidencia: {e}")

                # Procesar PDF adjunto si existe
                archivos_adjuntos = []
                if asignacion.pdf_adjunto:
                    try:
                        # Convertir el PDF base64 a archivo temporal
                        adjunto_data = asignacion.pdf_adjunto.dict()
                        archivos_adjuntos = procesar_adjuntos_base64([adjunto_data])
                        logger.info(f"[API][ASIGNAR-INDUSTRIAL] Procesado PDF adjunto: {len(archivos_adjuntos)} archivo(s)")
                    except Exception as e:
                        logger.error(f"[API][ASIGNAR-INDUSTRIAL] Error procesando PDF adjunto: {e}")

                access_token = await get_oauth_token_for_aseguranza()
                if not access_token:
                    raise Exception("Token OAuth no configurado")

                asunto = f"💰 Sol·licitud de Pressupost - {asignacion.incidencia_id}"
                # Usar datos del inquilino enviados directamente desde el frontend
                tenant_name = asignacion.inquilino_nombre or 'N/A'
                tenant_email = asignacion.inquilino_email or 'N/A'
                tenant_phone = asignacion.inquilino_telefono or 'N/A'
                
                # Si no se enviaron datos del inquilino, intentar obtenerlos de la base de datos como fallback
                if tenant_name == 'N/A' and incidencia_data:
                    try:
                        if isinstance(incidencia_data.get('inquilino'), dict):
                            t = incidencia_data.get('inquilino')
                            tenant_name = t.get('nombre') or t.get('nom') or tenant_name
                            tenant_email = t.get('email') or tenant_email
                            tenant_phone = t.get('telefono') or t.get('telefon') or tenant_phone
                        elif isinstance(incidencia_data.get('llogater'), dict):
                            t = incidencia_data.get('llogater')
                            tenant_name = t.get('nombre') or t.get('nom') or tenant_name
                            tenant_email = t.get('email') or tenant_email
                            tenant_phone = t.get('telefono') or t.get('telefon') or tenant_phone
                        else:
                            tenant_name = incidencia_data.get('inquilino_nombre') or incidencia_data.get('llogater_nom') or tenant_name
                            tenant_email = incidencia_data.get('inquilino_email') or incidencia_data.get('llogater_email') or tenant_email
                            tenant_phone = incidencia_data.get('inquilino_telefono') or incidencia_data.get('llogater_telefon') or tenant_phone
                    except Exception:
                        pass
                # Cos del correu amb formatat millorat
                cuerpo_html = f"""
<div style="font-family: Arial, sans-serif; font-size: 14px; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #333; margin-bottom: 10px; font-size: 18px;">SOL·LICITUD DE PRESSUPOST</h2>
    <p style="margin: 0 0 20px 0; font-weight: bold;">CAFUR GESTIONA S.L.</p>
    
    <p>Estimat/da <b>{asignacion.nombre_industrial or 'Col·laborador'}</b>,</p>
    
    <p>Ens posem en contacte amb vostè per sol·licitar un pressupost per a la següent incidència:</p>
    
    <h3 style="color: #333; margin: 20px 0 10px 0; font-size: 16px;">DETALLS DE LA INCIDÈNCIA</h3>
    <p><b>ID d'Incidència:</b> {asignacion.incidencia_id}</p>"""

                # Agregar datos de la incidencia si están disponibles
                if incidencia_data:
                    cuerpo_html += f"""
    <p><b>Títol:</b> {incidencia_data.get('titulo', 'N/A')}</p>
    <p><b>Descripció:</b> {incidencia_data.get('descripcion', 'N/A')}</p>
    <p><b>Tipus:</b> {incidencia_data.get('tipo', 'N/A')}</p>
    <p><b>Urgència:</b> {incidencia_data.get('urgencia', 'N/A')}</p>
    <p><b>Estat:</b> {incidencia_data.get('estado', 'N/A')}</p>
    <p><b>Data de Creació:</b> {incidencia_data.get('fecha_creacion', 'N/A')}</p>"""

                cuerpo_html += f"""
    
    <h3 style="color: #333; margin: 20px 0 10px 0; font-size: 16px;">INFORMACIÓ DEL LLOCATER</h3>
    <p><b>Nom:</b> {tenant_name}</p>
    <p><b>Correu:</b> {tenant_email}</p>
    <p><b>Telèfon:</b> {tenant_phone}</p>"""

                if not any(v and v != 'N/A' for v in [tenant_name, tenant_email, tenant_phone]):
                    cuerpo_html += "<p>Informació del llogater no disponible</p>"

                cuerpo_html += f"""
    
    <h3 style="color: #333; margin: 20px 0 10px 0; font-size: 16px;">INFORMACIÓ DE CONTACTE</h3>
    <p><b>Correu de Gestió:</b> {asignacion.correo_gestion}</p>
    <p><b>Telèfon de Contacte:</b> {asignacion.telefono_industrial or 'No disponible'}</p>
    <p><b>Data de Sol·licitud:</b> {datetime.now().strftime('%d/%m/%Y a les %H:%M:%S')}</p>
    
    <p style="margin: 20px 0;"><b>Sol·licitem que ens proporcioni un pressupost detallat per a la resolució d'aquesta incidència.</b></p>
    
    <p>Tots els detalls addicionals estan disponibles en el PDF adjuntat.</p>
    
    <p>Si necessita més informació o vol visitar l'immoble, no dubti a contactar-nos.</p>
    
    <p style="margin-top: 30px;">Gràcies per la seva atenció,<br>
    <b>CAFUR GESTIONA S.L.</b></p>
    
    <p style="font-style: italic; color: #666; font-size: 12px;">Aquest és un missatge automàtic del sistema</p>
</div>
                """.strip()
                
                cuerpo = cuerpo_html

                sent = email_app.send_personal_email(
                    access_token=access_token,
                    to_email=asignacion.correo_industrial,
                    subject=asunto,
                    body=cuerpo,
                    is_html=True,
                    attachments=archivos_adjuntos
                )
                if not sent:
                    refreshed = await refresh_oauth_tokens_internal()
                    if refreshed and oauth_store.get("access_token"):
                        sent = email_app.send_personal_email(
                            access_token=oauth_store["access_token"],
                            to_email=asignacion.correo_industrial,
                            subject=asunto,
                            body=cuerpo,
                            is_html=True,
                            attachments=archivos_adjuntos
                        )
                email_envio = "enviado" if sent else "error"
                
                # Limpiar archivos temporales
                for archivo in archivos_adjuntos:
                    try:
                        os.unlink(archivo)
                    except Exception as e:
                        logger.warning(f"[API][ASIGNAR-INDUSTRIAL] Error eliminando archivo temporal {archivo}: {e}")
                        
        except Exception as mail_err:
            logger.error(f"[API][ASIGNAR-INDUSTRIAL] Error enviando mail al industrial: {mail_err}")
            email_envio = "error"

        return {
            "status": "success",
            "mensaje": "Industrial asignado correctamente",
            "data": result,
            "email_industrial": email_envio,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[API][ASIGNAR-INDUSTRIAL] Error inesperado: {str(e)}")
        logger.exception("[API][ASIGNAR-INDUSTRIAL] Traceback:")
        raise HTTPException(status_code=500, detail="Error interno del servidor")

@app.options("/cambiar-estado-industrial")
async def cambiar_estado_industrial_options():
    """CORS preflight para cambiar-estado-industrial"""
    return JSONResponse(
        content={"message": "OK"},
        headers={
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, Authorization"
        }
    )

class CambiarEstadoIndustrialRequest(BaseModel):
    incidencia_id: str
    industrial_asignado_id: int  # BIGINT en la base de datos
    nuevo_estado: str

@app.post("/cambiar-estado-industrial")
async def cambiar_estado_industrial(
    estado_data: CambiarEstadoIndustrialRequest,
    authorization: str = Header(...)
):
    """
    Cambia el estado del industrial asignado a una incidencia específica usando la RPC cambiar_estado_industrial.
    """
    try:
        # Validar token JWT
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        esquema = payload.get("esquema")
        if not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        # Validar cuerpo
        if not estado_data.incidencia_id or not estado_data.industrial_asignado_id or not estado_data.nuevo_estado:
            raise HTTPException(status_code=400, detail="incidencia_id, industrial_asignado_id y nuevo_estado son requeridos")

        # Validar formatos: incidencia_id debe ser UUID; industrial_asignado_id debe ser entero
        try:
            uuid.UUID(estado_data.incidencia_id)
        except ValueError:
            raise HTTPException(status_code=400, detail="incidencia_id no es un UUID válido")
        if not isinstance(estado_data.industrial_asignado_id, int):
            raise HTTPException(status_code=400, detail="industrial_asignado_id debe ser un entero")

        # Llamar a la función RPC cambiar_estado_industrial
        rpc_response = supabase.rpc(
            "cambiar_estado_industrial",
            {
                "esquema_input": esquema,
                "incidencia_id_input": estado_data.incidencia_id,
                "industrial_asignado_id_input": estado_data.industrial_asignado_id,
                "nuevo_estado_input": estado_data.nuevo_estado
            }
        ).execute()

        if hasattr(rpc_response, 'error') and rpc_response.error:
            raise HTTPException(status_code=500, detail=f"Error en la función RPC: {getattr(rpc_response.error, 'message', str(rpc_response.error))}")

        if not rpc_response.data:
            raise HTTPException(status_code=500, detail="No se recibió respuesta de la base de datos")

        result = rpc_response.data

        # Se espera un objeto JSON: { status, data | message }
        if isinstance(result, dict):
            if result.get("status") == "error":
                raise HTTPException(status_code=400, detail=result.get("message", "Error al cambiar estado del industrial"))
            return {
                "status": "success",
                "data": result.get("data")
            }

        # Fallback si la función devolviera otro tipo
        return {"status": "success", "data": result}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[API][CAMBIAR-ESTADO-INDUSTRIAL] Error inesperado: {str(e)}")
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno del servidor")

class MensajeRequest(BaseModel):
    incidencia_id: str
    comment: str


# --- POST /incidencias/mensaje ---
@app.post("/incidencias/mensaje")
async def agregar_mensaje(payload: MensajeRequest, authorization: str = Header(...)):
    logger.debug("=== /incidencias/mensaje llamado ===")
    logger.debug(f"Payload recibido: {payload.dict()}")
    logger.debug(f"Authorization header: {authorization}")

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Token no válido")

    token = authorization.split(" ")[1]
    payload_token = verificar_token(token)
    if not payload_token:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    email = payload_token.get("email")
    esquema = payload_token.get("esquema")
    if not email or not esquema:
        raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

    try:
        # Llamar RPC para insertar mensaje
        resp = supabase.rpc(
            "insertar_mensaje",
            {
                "esquema_input": esquema,
                "incidencia_id_input": payload.incidencia_id,
                "user_email_input": email,
                "comment_input": payload.comment
            }
        ).execute()

        if hasattr(resp, "error") and resp.error:
            raise HTTPException(status_code=500, detail=resp.error.message or "Error al insertar mensaje")

        if not resp.data or len(resp.data) == 0:
            raise HTTPException(status_code=500, detail="No se devolvieron datos del mensaje")

        # Tomar mensaje real del RPC
        mensaje_db = resp.data[0]

        # Normalizar fecha
        created_at = mensaje_db.get("created_at")
        if created_at and not isinstance(created_at, str):
            try:
                created_at = created_at.isoformat()
            except Exception:
                created_at = str(created_at)

        mensaje = {
            "id": mensaje_db.get("id"),
            "incidencia_id": mensaje_db.get("incidencia_id"),
            "user_email": mensaje_db.get("user_email"),
            "comment": mensaje_db.get("comment"),
            "created_at": created_at,
        }

        # Broadcast inmediato a clientes WS
        asyncio.create_task(broadcast(mensaje))

        logger.info("✅ Mensaje insertado correctamente vía RPC")
        return mensaje  # Devuelve el mensaje real

    except Exception as e:
        logger.error(f"Error inesperado en backend: {e}")
        raise HTTPException(status_code=500, detail="Error interno al insertar mensaje")


# --- Obtener mensajes ---
@app.get("/incidencias/{incidencia_id}/mensajes")
async def obtener_mensajes(incidencia_id: str, authorization: str = Header(...)):
    logger.debug("=== /incidencias/{incidencia_id}/mensajes llamado ===")
    logger.debug(f"Authorization header: {authorization}")

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Token no válido")

    token = authorization.split(" ")[1]
    payload_token = verificar_token(token)
    if not payload_token:
        raise HTTPException(status_code=401, detail="Token inválido o expirado")

    email = payload_token.get("email")
    esquema = payload_token.get("esquema")
    if not email or not esquema:
        raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

    try:
        response = supabase.rpc(
            "obtener_mensajes",
            {
                "esquema_input": esquema,
                "incidencia_id_input": incidencia_id
            }
        ).execute()

        if hasattr(response, "error") and response.error:
            logger.error(f"[ERROR RPC]: {response.error}")
            raise HTTPException(status_code=500, detail=response.error.message or "Error al obtener mensajes")

        if not response.data:
            return []

        mensajes = []
        for msg in response.data:
            if msg.get("created_at"):
                try:
                    msg["created_at"] = msg["created_at"].isoformat()
                except Exception:
                    pass
            mensajes.append(msg)

        logger.info(f"[MENSAJES] Recuperados {len(mensajes)} mensajes del esquema {esquema}")
        return mensajes

    except Exception as e:
        logger.error(f"[ERROR obtener_mensajes]: {e}")
        return JSONResponse(status_code=500, content={"error": "No se pudieron obtener los mensajes"})

@app.post("/save-push-token")
async def save_push_token(request: Request, authorization: str = Header(...)):
    try:
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Token no válido")
        token = authorization.split(" ")[1]

        payload = verificar_token(token)
        if not payload:
            raise HTTPException(status_code=401, detail="Token inválido o expirado")

        email = payload.get("email")
        esquema = payload.get("esquema")
        if not email or not esquema:
            raise HTTPException(status_code=401, detail="Datos insuficientes en el token")

        data = await request.json()
        expo_token = data.get("expoPushToken")
        platform = data.get("platform", "unknown")
        if not expo_token:
            raise HTTPException(status_code=400, detail="No se proporcionó expoPushToken")

        # Llamada a RPC
        supabase.rpc(
            "guardar_push_token",
            {
                "esquema_input":esquema,
                "email_input": email,
                "token_input": expo_token,
                "platform_input": platform
            },
        ).execute()

        return {"success": True}

    except Exception:
        logger.exception("Traceback completo:")
        raise HTTPException(status_code=500, detail="Error interno del servidor")


 

def send_push_notification(expo_token: str, title: str, body: str, data: dict = None):
    payload = {
        "to": expo_token,
        "sound": "default",
        "title": title,
        "body": body,
        "data": data or {}
    }
    resp = requests.post(EXPO_PUSH_URL, json=payload)
    return resp.json()



# --- WebSocket ---
connected_clients = set()

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    logger.info("Cliente WS conectado")
    try:
        token_msg = await websocket.receive_text()
        logger.debug(f"Token recibido: {token_msg}")
        token_data = json.loads(token_msg)
        token = token_data.get("token")
        payload_token = verificar_token(token)
        if not payload_token:
            await websocket.close()
            logger.warning("Token inválido, cerrando WS")
            return

        connected_clients.add(websocket)
        logger.info(f"Clientes conectados: {len(connected_clients)}")
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        connected_clients.remove(websocket)
        logger.info(f"Cliente desconectado, clientes restantes: {len(connected_clients)}")


# --- Broadcast ---
async def broadcast(mensaje: dict):
    if connected_clients:
        logger.debug(f"📢 Broadcast mensaje: {mensaje}")
        await asyncio.gather(
            *[client.send_text(json.dumps(mensaje)) for client in connected_clients]
        )

"""

CODIGO IMPLEMENTACIÓN LIMPIEZA DE ARCHIVOS HUÉRFANOS EN SUPABASE STORAGE CON cron-job.org.
import datetime
from dateutil import parser
import pytz

# Asumiendo que tienes configurado 'supabase' client y 'logger'

def listar_archivos_recursivo(bucket, path):
    
    Función auxiliar para listar todos los archivos recursivamente.
    Supabase list() solo devuelve el nivel actual.
    
    archivos_encontrados = []
    # Listar contenido de la carpeta actual
    items = supabase.storage.from_(bucket).list(path)
    
    for item in items:
        full_path = f"{path}/{item['name']}" if path else item['name']
        
        if item.get('id') is None: 
            # Es una carpeta, entramos recursivamente
            archivos_encontrados.extend(listar_archivos_recursivo(bucket, full_path))
        else:
            # Es un archivo, lo añadimos con sus metadatos
            item['full_path'] = full_path
            archivos_encontrados.append(item)
            
    return archivos_encontrados

def limpiar_archivos_huerfanos():
    logger.info("[CRON] Iniciando limpieza de archivos huérfanos...")
    
    try:
        # 1. Obtener todos los archivos referenciados en la DB
        # Ajusta "incidencias" al nombre real de tu tabla
        response = supabase.table("incidencias").select("archivos").execute()
        
        urls_validas = set()
        for row in response.data:
            archivos_json = row.get("archivos")
            if archivos_json:
                for archivo in archivos_json:
                    # Guardamos la ruta relativa (ej: "incidencias/email/...")
                    if "url" in archivo:
                        urls_validas.add(archivo["url"])

        # 2. Listar todos los archivos físicos en Storage
        # Esto puede tardar si hay miles de archivos
        todos_archivos = listar_archivos_recursivo("Archivos", "incidencias")
        
        archivos_a_borrar = []
        ahora = datetime.datetime.now(pytz.utc)
        margen_seguridad = datetime.timedelta(hours=24) # Solo borrar archivos > 24h

        for archivo in todos_archivos:
            ruta = archivo['full_path']
            
            # Verificar fecha de creación (metadata.created_at suele ser string ISO)
            fecha_str = archivo.get('created_at') or archivo.get('updated_at')
            if fecha_str:
                fecha_creacion = parser.isoparse(fecha_str)
                if (ahora - fecha_creacion) < margen_seguridad:
                    continue # Es muy reciente, podría estar subiéndose ahora mismo
            
            if ruta not in urls_validas:
                archivos_a_borrar.append(ruta)

        # 3. Borrar huérfanos
        if archivos_a_borrar:
            logger.info(f"[CRON] Encontrados {len(archivos_a_borrar)} archivos huérfanos para borrar.")
            
            # Supabase permite borrar en lotes
            # Procesar en lotes de 100 para no saturar
            batch_size = 100
            for i in range(0, len(archivos_a_borrar), batch_size):
                lote = archivos_a_borrar[i:i + batch_size]
                supabase.storage.from_("Archivos").remove(lote)
                logger.info(f"[CRON] Lote borrado: {len(lote)} archivos.")
        else:
            logger.info("[CRON] No se encontraron archivos huérfanos.")

    except Exception as e:
        logger.error(f"[CRON] Error en limpieza de huérfanos: {str(e)}")

# En tu archivo principal de FastAPI (main.py o donde tengas las rutas)
from fastapi import Header, HTTPException

CLEANUP_TOKEN = "una-clave-super-secreta-123" # Usa una variable de entorno mejor

@app.post("/tasks/cleanup-orphans")
async def tasks_cleanup_orphans(x_token: str = Header(None)):
    if x_token != CLEANUP_TOKEN:
        raise HTTPException(status_code=403, detail="No autorizado")
    
    # Llamamos a la función que definimos antes
    # Si la función es asíncrona usa 'await', si no, llámala normal
    limpiar_archivos_huerfanos()
    
    return {"status": "success", "message": "Limpieza completada"}

    # En tu archivo principal de FastAPI (main.py o donde tengas las rutas)
from fastapi import Header, HTTPException

CLEANUP_TOKEN = "una-clave-super-secreta-123" # Usa una variable de entorno mejor

@app.post("/tasks/cleanup-orphans")
async def tasks_cleanup_orphans(x_token: str = Header(None)):
    if x_token != CLEANUP_TOKEN:
        raise HTTPException(status_code=403, detail="No autorizado")
    
    # Llamamos a la función que definimos antes
    # Si la función es asíncrona usa 'await', si no, llámala normal
    limpiar_archivos_huerfanos()
    
    return {"status": "success", "message": "Limpieza completada"}
"""