"""
ASGI config for futurecoin_ai project.
"""

import os
from django.core.asgi import get_asgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'futurecoin_ai.settings')

application = get_asgi_application()
