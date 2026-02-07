from django.db import models
from django.contrib.auth.models import User
from django.utils.text import slugify
import uuid


class Timeline(models.Model):
    """Model for a timeline - a collection of chronological events."""
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    creator = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='timelines'
    )
    is_private = models.BooleanField(default=False)
    slug = models.SlugField(max_length=250, unique=True, blank=True)
    likes_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            # Generate a unique slug
            base_slug = slugify(self.title)
            unique_id = str(uuid.uuid4())[:8]
            self.slug = f"{base_slug}-{unique_id}"
        super().save(*args, **kwargs)


class Event(models.Model):
    """Model for an event within a timeline."""
    EVENT_TYPE_CHOICES = [
        ('text', 'Text'),
        ('link', 'Link'),
        ('image', 'Image'),
        ('video', 'Video'),
    ]

    timeline = models.ForeignKey(
        Timeline,
        on_delete=models.CASCADE,
        related_name='events'
    )
    event_type = models.CharField(max_length=10, choices=EVENT_TYPE_CHOICES, default='text')
    event_date = models.DateTimeField()
    title = models.CharField(max_length=300)
    description = models.TextField(blank=True)
    url = models.URLField(blank=True, null=True)  # For link type
    media_file = models.FileField(upload_to='events/', blank=True, null=True)
    caption = models.TextField(blank=True)
    order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['event_date', 'order']

    def __str__(self):
        return f"{self.title} - {self.timeline.title}"


class Like(models.Model):
    """Model for tracking likes on timelines."""
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='liked_timelines'
    )
    timeline = models.ForeignKey(
        Timeline,
        on_delete=models.CASCADE,
        related_name='likes'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ['user', 'timeline']

    def __str__(self):
        return f"{self.user.username} likes {self.timeline.title}"
