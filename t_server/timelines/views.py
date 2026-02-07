from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.filters import SearchFilter, OrderingFilter
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q

from .models import Timeline, Event, Like
from .serializers import (
    TimelineListSerializer,
    TimelineDetailSerializer,
    TimelineCreateSerializer,
    EventSerializer,
    EventCreateSerializer
)
from .permissions import IsOwnerOrReadOnly, IsEventOwnerOrReadOnly


class TimelineViewSet(viewsets.ModelViewSet):
    """ViewSet for Timeline CRUD operations."""
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['title', 'description', 'creator__username']
    ordering_fields = ['created_at', 'likes_count', 'updated_at']
    ordering = ['-created_at']
    lookup_field = 'pk'

    def get_queryset(self):
        """
        Return public timelines for unauthenticated users.
        Return public + own private timelines for authenticated users.
        """
        user = self.request.user

        if user.is_authenticated:
            # Show public timelines + user's own private timelines
            return Timeline.objects.filter(
                Q(is_private=False) | Q(creator=user)
            ).select_related('creator').prefetch_related('events')

        # Only show public timelines
        return Timeline.objects.filter(
            is_private=False
        ).select_related('creator').prefetch_related('events')

    def get_serializer_class(self):
        if self.action == 'list':
            return TimelineListSerializer
        elif self.action in ['create', 'update', 'partial_update']:
            return TimelineCreateSerializer
        return TimelineDetailSerializer

    def perform_create(self, serializer):
        serializer.save(creator=self.request.user)

    @action(detail=False, methods=['get'], permission_classes=[permissions.IsAuthenticated])
    def my_timelines(self, request):
        """Get the current user's timelines (both public and private)."""
        timelines = Timeline.objects.filter(
            creator=request.user
        ).select_related('creator').prefetch_related('events')

        page = self.paginate_queryset(timelines)
        if page is not None:
            serializer = TimelineListSerializer(page, many=True, context={'request': request})
            return self.get_paginated_response(serializer.data)

        serializer = TimelineListSerializer(timelines, many=True, context={'request': request})
        return Response(serializer.data)

    @action(detail=True, methods=['post'], permission_classes=[permissions.IsAuthenticated])
    def like(self, request, pk=None):
        """Toggle like on a timeline."""
        timeline = self.get_object()
        user = request.user

        # Check if user already liked this timeline
        like, created = Like.objects.get_or_create(user=user, timeline=timeline)

        if not created:
            # Unlike - remove the like
            like.delete()
            timeline.likes_count = max(0, timeline.likes_count - 1)
            timeline.save()
            return Response({
                'liked': False,
                'likes_count': timeline.likes_count,
                'message': 'Timeline unliked.'
            })

        # Like - increment count
        timeline.likes_count += 1
        timeline.save()
        return Response({
            'liked': True,
            'likes_count': timeline.likes_count,
            'message': 'Timeline liked.'
        })


class EventViewSet(viewsets.ModelViewSet):
    """ViewSet for Event CRUD operations."""
    permission_classes = [permissions.IsAuthenticatedOrReadOnly, IsEventOwnerOrReadOnly]
    ordering = ['event_date', 'order']

    def get_queryset(self):
        """Return events, optionally filtered by timeline."""
        user = self.request.user
        queryset = Event.objects.select_related('timeline', 'timeline__creator')

        # Filter by timeline if specified
        timeline_id = self.request.query_params.get('timeline')
        if timeline_id:
            queryset = queryset.filter(timeline_id=timeline_id)

        # Filter out events from private timelines the user can't access
        if user.is_authenticated:
            queryset = queryset.filter(
                Q(timeline__is_private=False) | Q(timeline__creator=user)
            )
        else:
            queryset = queryset.filter(timeline__is_private=False)

        return queryset

    def get_serializer_class(self):
        if self.action in ['create', 'update', 'partial_update']:
            return EventCreateSerializer
        return EventSerializer

    def perform_create(self, serializer):
        """Validate that user owns the timeline before creating event."""
        timeline = serializer.validated_data.get('timeline')
        if timeline.creator != self.request.user:
            raise permissions.PermissionDenied(
                "You can only add events to your own timelines."
            )
        serializer.save()
