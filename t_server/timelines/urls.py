from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TimelineViewSet, EventViewSet

router = DefaultRouter()
router.register(r'timelines', TimelineViewSet, basename='timeline')
router.register(r'events', EventViewSet, basename='event')

urlpatterns = router.urls

