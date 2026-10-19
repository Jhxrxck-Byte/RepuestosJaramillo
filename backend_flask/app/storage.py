"""Safe image storage adapter: local files in development, Supabase Storage in production."""
from __future__ import annotations

import base64
import binascii
import os
import re
import uuid
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from flask import current_app


ALLOWED_TYPES = {
    'png': ('image/png', b'\x89PNG\r\n\x1a\n'),
    'jpg': ('image/jpeg', b'\xff\xd8\xff'),
    'jpeg': ('image/jpeg', b'\xff\xd8\xff'),
    'webp': ('image/webp', b'RIFF'),
}


def _validate_data_uri(data_uri: str) -> tuple[bytes, str, str]:
    match = re.fullmatch(r'data:image/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=\r\n]+)', data_uri or '', re.IGNORECASE)
    if not match:
        raise ValueError('Formato no soportado. Utilice JPG, PNG o WebP.')
    ext = match.group(1).lower()
    encoded = re.sub(r'\s+', '', match.group(2))
    try:
        raw = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError('El archivo de imagen no contiene datos base64 válidos.')
    if not raw:
        raise ValueError('La imagen está vacía.')
    if len(raw) > 5 * 1024 * 1024:
        raise ValueError('La imagen supera el límite de 5 MB.')

    content_type, signature = ALLOWED_TYPES[ext]
    if ext == 'webp':
        if len(raw) < 12 or raw[:4] != b'RIFF' or raw[8:12] != b'WEBP':
            raise ValueError('El contenido del archivo no coincide con una imagen WebP válida.')
    elif not raw.startswith(signature):
        raise ValueError('El contenido del archivo no coincide con el formato declarado.')
    # Canonicalize extension for JPEG.
    ext = 'jpg' if ext == 'jpeg' else ext
    return raw, ext, content_type


def upload_image(data_uri: str, requested_name: str = 'producto') -> str:
    raw, ext, content_type = _validate_data_uri(data_uri)
    safe_base = re.sub(r'[^A-Za-z0-9_-]+', '-', Path(requested_name or 'producto').stem).strip('-_')[:48]
    safe_base = safe_base or 'producto'
    object_name = f'{safe_base}-{uuid.uuid4().hex[:12]}.{ext}'
    storage_type = os.environ.get('STORAGE_TYPE', 'local').lower()

    if storage_type == 'supabase':
        supabase_url = os.environ.get('SUPABASE_URL', '').rstrip('/')
        # Prefer Supabase's current server-only secret key. Fall back to the legacy
        # service_role JWT for existing projects during the 2026 transition.
        server_key = os.environ.get('SUPABASE_SECRET_KEY', '') or os.environ.get('SUPABASE_SERVICE_ROLE_KEY', '')
        bucket = os.environ.get('SUPABASE_BUCKET', 'productos')
        if not supabase_url or not server_key:
            raise RuntimeError('Falta SUPABASE_URL o SUPABASE_SECRET_KEY en las variables del backend.')
        endpoint = f'{supabase_url}/storage/v1/object/{bucket}/{object_name}'
        headers = {
            'apikey': server_key,
            'Content-Type': content_type,
            'x-upsert': 'false',
        }
        # New sb_secret_* keys are API keys, not JWTs: send them in apikey only.
        # Legacy service_role keys are JWTs and use the Bearer header as well.
        if not server_key.startswith('sb_secret_'):
            headers['Authorization'] = f'Bearer {server_key}'
        req = Request(endpoint, data=raw, method='POST', headers=headers)
        try:
            with urlopen(req, timeout=20) as response:
                if response.status not in (200, 201):
                    raise RuntimeError(f'Supabase Storage respondió con estado {response.status}.')
        except HTTPError as exc:
            body = exc.read(500).decode('utf-8', errors='replace')
            raise RuntimeError(f'No se pudo guardar la imagen en Supabase Storage (HTTP {exc.code}): {body}')
        except URLError as exc:
            raise RuntimeError(f'No se pudo conectar a Supabase Storage: {exc.reason}')
        return f'{supabase_url}/storage/v1/object/public/{bucket}/{object_name}'

    upload_dir = Path(current_app.config['UPLOAD_FOLDER'])
    upload_dir.mkdir(parents=True, exist_ok=True)
    (upload_dir / object_name).write_bytes(raw)
    return f'/uploads/{object_name}'
