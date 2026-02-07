from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Timeline, Event, Like


class CreatorSerializer(serializers.ModelSerializer):
    """Simplified serializer for timeline creator."""
    
    class Meta:
        model = User
        fields = ['id', 'username']


class EventSerializer(serializers.ModelSerializer):
    """Serializer for Event model."""
    
    class Meta:
        model = Event
        fields = [
            'id', 'timeline', 'event_type', 'event_date', 'title',
            'description', 'url', 'media_file', 'caption', 'order',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']

    def validate(self, attrs):
        event_type = attrs.get('event_type', 'text')
        
        # Validate URL for link type
        if event_type == 'link' and not attrs.get('url'):
            raise serializers.ValidationError({
                'url': 'URL is required for link type events.'
            })
        
        return attrs


class EventCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating events."""
    
    class Meta:
        model = Event
        fields = [
            'id', 'timeline', 'event_type', 'event_date', 'title',
            'description', 'url', 'media_file', 'caption', 'order'
        ]
        read_only_fields = ['id']


class TimelineListSerializer(serializers.ModelSerializer):
    """Serializer for listing timelines (without events)."""
    creator = CreatorSerializer(read_only=True)
    is_liked = serializers.SerializerMethodField()
    events_count = serializers.SerializerMethodField()
    
    class Meta:
        model = Timeline
        fields = [
            'id', 'title', 'description', 'creator', 'is_private',
            'slug', 'likes_count', 'is_liked', 'events_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'slug', 'likes_count', 'created_at', 'updated_at']

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Like.objects.filter(user=request.user, timeline=obj).exists()
        return False

    def get_events_count(self, obj):
        return obj.events.count()


class TimelineDetailSerializer(serializers.ModelSerializer):
    """Serializer for timeline details with nested events."""
    creator = CreatorSerializer(read_only=True)
    events = EventSerializer(many=True, read_only=True)
    is_liked = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()
    
    class Meta:
        model = Timeline
        fields = [
            'id', 'title', 'description', 'creator', 'is_private',
            'slug', 'likes_count', 'is_liked', 'is_owner', 'events',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'slug', 'likes_count', 'created_at', 'updated_at']

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Like.objects.filter(user=request.user, timeline=obj).exists()
        return False

    def get_is_owner(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.creator == request.user
        return False


class TimelineCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating timelines."""
    
    class Meta:
        model = Timeline
        fields = ['id', 'title', 'description', 'is_private', 'slug']
        read_only_fields = ['id', 'slug']

    def create(self, validated_data):
        validated_data['creator'] = self.context['request'].user
        return super().create(validated_data)

