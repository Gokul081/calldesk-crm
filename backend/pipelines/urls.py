from rest_framework.routers import DefaultRouter

from pipelines.views import PipelineViewSet


router = DefaultRouter()
router.register('', PipelineViewSet, basename='pipeline')

urlpatterns = router.urls
