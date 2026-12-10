import os
from pathlib import Path
from dotenv import load_dotenv, dotenv_values

BASE_DIR = Path(__file__).resolve().parent.parent

DOTENV_PATH = BASE_DIR / '.env'
load_dotenv(DOTENV_PATH)
DOTENV_VALUES = dotenv_values(DOTENV_PATH) if DOTENV_PATH.exists() else {}

import sys
TESTING = 'test' in sys.argv or any('pytest' in arg for arg in sys.argv)

SECRET_KEY = os.environ.get('SECRET_KEY')

def get_bool_setting(name, default=False):
    """Read boolean env settings, falling back to .env when shell value is invalid."""
    true_values = {'1', 'true', 'yes', 'on'}
    false_values = {'0', 'false', 'no', 'off'}

    raw_value = os.environ.get(name)
    normalized = str(raw_value).strip().lower() if raw_value is not None else None
    if normalized not in true_values | false_values:
        raw_value = DOTENV_VALUES.get(name)
        normalized = str(raw_value).strip().lower() if raw_value is not None else None

    if normalized in true_values:
        return True
    if normalized in false_values:
        return False
    return default

DEBUG = get_bool_setting('DJANGO_DEBUG', get_bool_setting('DEBUG', TESTING))

if not DEBUG and not SECRET_KEY:
    from django.core.exceptions import ImproperlyConfigured
    raise ImproperlyConfigured("SECRET_KEY must be set in production.")

if not SECRET_KEY:
    SECRET_KEY = 'django-insecure-ttcell-vocational-training-secret-key'

# Securely load allowed hosts, fallback to localhost for dev/tests
allowed_hosts_env = os.environ.get('ALLOWED_HOSTS', 'localhost,127.0.0.1,testserver' if (DEBUG or TESTING) else '')
ALLOWED_HOSTS = [host.strip() for host in allowed_hosts_env.split(',') if host.strip()]

if not DEBUG and not ALLOWED_HOSTS:
    from django.core.exceptions import ImproperlyConfigured
    raise ImproperlyConfigured("ALLOWED_HOSTS must be set in production.")

INSTALLED_APPS = [
    'django.contrib.contenttypes',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'apps.authentication',
    'apps.trainees',
    'apps.projects',
    'apps.attendance',
    'apps.announcements',
    'apps.devices',
    'apps.mentors',
    'apps.leaves',
    'apps.activity_monitors',
]

MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media')


MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.middleware.common.CommonMiddleware',
    'middleware.jwt_middleware.JWTMiddleware',
    'middleware.project_resolver_middleware.ProjectResolverMiddleware',
]

ROOT_URLCONF = 'ttc_project.urls'

WSGI_APPLICATION = 'ttc_project.wsgi.application'
ASGI_APPLICATION = 'ttc_project.asgi.application'

TIME_ZONE = 'UTC'
USE_TZ = True

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': os.environ.get('SQLITE_DB_PATH', str(BASE_DIR / 'db.sqlite3')),
    }
}


# DRF settings
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'core.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'core.permissions.IsAuthenticatedUser',
    ),
    'EXCEPTION_HANDLER': 'core.exceptions.custom_exception_handler',
    'UNAUTHENTICATED_USER': None,
}

# CORS configuration
CORS_ALLOW_CREDENTIALS = True

# Secure fallback: Localhost is only default in DEBUG mode. In production, fail closed if not set.
_default_cors = 'http://localhost:3000' if (DEBUG or TESTING) else ''
CORS_ALLOWED_ORIGINS = [
    origin.strip() for origin in os.environ.get('CORS_ALLOWED_ORIGINS', _default_cors).split(',') if origin.strip()
]

if not DEBUG and not CORS_ALLOWED_ORIGINS:
    from django.core.exceptions import ImproperlyConfigured
    raise ImproperlyConfigured("CORS_ALLOWED_ORIGINS must be set in production.")

# Explicitly restrict permitted CORS HTTP methods
CORS_ALLOW_METHODS = (
    'GET',
    'POST',
    'PUT',
    'PATCH',
    'DELETE',
    'OPTIONS',
)
# Static files
STATIC_URL = 'static/'

# JWT Path settings
JWT_PUBLIC_KEY_PATH = str(BASE_DIR / 'jwt_public.pem')
JWT_PRIVATE_KEY_PATH = str(BASE_DIR / 'jwt_private.pem')

# Default Auto Field
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Whether to expose password reset tokens in APIs and logs (defaults to False, overrides in tests)
EXPOSE_RESET_TOKENS = os.environ.get('EXPOSE_RESET_TOKENS', 'False').lower() == 'true'

# Email settings for SMTP (Gmail) on localhost / production
EMAIL_BACKEND = os.environ.get('EMAIL_BACKEND', 'django.core.mail.backends.smtp.EmailBackend')
EMAIL_HOST = os.environ.get('EMAIL_HOST', 'smtp.gmail.com')
EMAIL_PORT = int(os.environ.get('EMAIL_PORT', 587))
EMAIL_USE_TLS = os.environ.get('EMAIL_USE_TLS', 'True').lower() == 'true'
EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', 'admin05090@gmail.com')
EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', EMAIL_HOST_USER)

# Frontend base URL for generating reset links
FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')

# -----------------------------------------------------------------------------
# TRANSPORT SECURITY (HTTPS / SSL)
# -----------------------------------------------------------------------------
if not DEBUG:
    # Ensure Django knows it's behind a secure proxy (Nginx/Cloudflare)
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    
    # Force HTTP -> HTTPS redirect
    SECURE_SSL_REDIRECT = True
    
    # HTTP Strict Transport Security (HSTS)
    SECURE_HSTS_SECONDS = 31536000  # 1 year
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    
    # Browser Security Headers
    SECURE_BROWSER_XSS_FILTER = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    
    # Cookie Security
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
