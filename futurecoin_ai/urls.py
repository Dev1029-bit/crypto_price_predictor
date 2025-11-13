"""
URL configuration for futurecoin_ai project.
"""
from django.contrib import admin
from django.urls import path, include


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('core.api_urls')),
    path('', include('core.urls')),
]
# Static file serving removed as static settings are not used.

