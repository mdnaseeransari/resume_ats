from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', include('apps.core.urls', namespace='core')),
    path('accounts/', include('apps.accounts.urls', namespace='accounts')),
    path('analyze/', include('apps.analyzer.urls', namespace='analyzer')),
    path('optimize/', include('apps.analyzer.urls', namespace='optimizer_direct')), # convenient alias
    path('builder/', include('apps.builder.urls', namespace='builder')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

handler404 = 'apps.core.views.custom_404'
handler500 = 'apps.core.views.custom_500'
