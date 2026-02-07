from django.contrib import admin
from .models import Timeline, Event, Like


class EventInline(admin.TabularInline):
    model = Event
    extra = 0
    fields = ['title', 'event_type', 'event_date', 'order']


@admin.register(Timeline)
class TimelineAdmin(admin.ModelAdmin):
    list_display = ['title', 'creator', 'is_private', 'likes_count', 'created_at']
    list_filter = ['is_private', 'created_at']
    search_fields = ['title', 'description', 'creator__username']
    prepopulated_fields = {'slug': ('title',)}
    readonly_fields = ['likes_count', 'created_at', 'updated_at']
    inlines = [EventInline]


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ['title', 'timeline', 'event_type', 'event_date', 'order']
    list_filter = ['event_type', 'event_date']
    search_fields = ['title', 'description', 'timeline__title']
    readonly_fields = ['created_at', 'updated_at']


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ['user', 'timeline', 'created_at']
    list_filter = ['created_at']
    search_fields = ['user__username', 'timeline__title']
