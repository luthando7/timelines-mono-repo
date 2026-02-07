import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Linking,
  RefreshControl,
} from 'react-native';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { Image } from 'expo-image';
import { timelinesAPI, eventsAPI } from '@/src/services/api';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useAuth } from '@/src/context/AuthContext';

interface Event {
  id: number;
  event_type: 'text' | 'link' | 'image' | 'video';
  event_date: string;
  title: string;
  description: string;
  url: string;
  media_file: string;
  caption: string;
  order: number;
}

interface Timeline {
  id: number;
  title: string;
  description: string;
  creator: { id: number; username: string };
  likes_count: number;
  is_liked: boolean;
  is_private: boolean;
  is_owner: boolean;
  events: Event[];
  created_at: string;
}

export default function TimelineDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [timeline, setTimeline] = useState<Timeline | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTimeline = async () => {
    try {
      const response = await timelinesAPI.get(Number(id));
      setTimeline(response.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to load timeline');
      router.back();
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
  }, [id]);

  const handleLike = async () => {
    if (!timeline) return;
    try {
      const response = await timelinesAPI.like(timeline.id);
      setTimeline({
        ...timeline,
        is_liked: response.data.liked,
        likes_count: response.data.likes_count,
      });
    } catch (error) {
      console.error('Like error:', error);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Timeline', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await timelinesAPI.delete(Number(id));
            router.back();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete timeline');
          }
        },
      },
    ]);
  };

  const handleDeleteEvent = (eventId: number) => {
    Alert.alert('Delete Event', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await eventsAPI.delete(eventId);
            fetchTimeline();
          } catch (error) {
            Alert.alert('Error', 'Failed to delete event');
          }
        },
      },
    ]);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderEvent = (event: Event, index: number) => {
    const isLast = timeline && index === timeline.events.length - 1;
    return (
      <View key={event.id} style={styles.eventContainer}>
        <View style={styles.timelineConnector}>
          <View style={styles.dot} />
          {!isLast && <View style={styles.line} />}
        </View>
        <View style={styles.eventContent}>
          <Text style={styles.eventDate}>{formatDate(event.event_date)}</Text>
          <View style={styles.eventCard}>
            <View style={styles.eventHeader}>
              <IconSymbol
                name={event.event_type === 'text' ? 'text.justify' : event.event_type === 'link' ? 'link' : event.event_type === 'image' ? 'photo' : 'video'}
                size={16}
                color="#666"
              />
              <Text style={styles.eventTitle}>{event.title}</Text>
              {timeline?.is_owner && (
                <TouchableOpacity onPress={() => handleDeleteEvent(event.id)}>
                  <IconSymbol name="trash" size={16} color="#FF3B30" />
                </TouchableOpacity>
              )}
            </View>
            {event.description ? <Text style={styles.eventDescription}>{event.description}</Text> : null}
            {event.event_type === 'link' && event.url && (
              <TouchableOpacity onPress={() => Linking.openURL(event.url)}>
                <Text style={styles.eventLink} numberOfLines={1}>{event.url}</Text>
              </TouchableOpacity>
            )}
            {event.event_type === 'image' && event.media_file && (
              <Image source={{ uri: event.media_file }} style={styles.eventImage} contentFit="cover" />
            )}
            {event.caption ? <Text style={styles.eventCaption}>{event.caption}</Text> : null}
          </View>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#007AFF" /></View>;
  }

  if (!timeline) return null;

  return (
    <>
      <Stack.Screen options={{ title: timeline.title }} />
      <ScrollView
        style={styles.container}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={() => { setIsRefreshing(true); fetchTimeline(); }} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.title}>{timeline.title}</Text>
          {timeline.is_private && (
            <View style={styles.privateBadge}>
              <IconSymbol name="lock.fill" size={12} color="#666" />
              <Text style={styles.privateText}>Private</Text>
            </View>
          )}
          {timeline.description ? <Text style={styles.description}>{timeline.description}</Text> : null}
          <Text style={styles.creator}>by @{timeline.creator.username}</Text>

          <View style={styles.actions}>
            <TouchableOpacity style={styles.likeButton} onPress={handleLike}>
              <IconSymbol
                name={timeline.is_liked ? 'heart.fill' : 'heart'}
                size={24}
                color={timeline.is_liked ? '#FF3B30' : '#888'}
              />
              <Text style={[styles.likeCount, timeline.is_liked && styles.likedText]}>{timeline.likes_count}</Text>
            </TouchableOpacity>

            {timeline.is_owner && (
              <>
                <TouchableOpacity style={styles.actionButton} onPress={() => router.push(`/timeline/${id}/add-event`)}>
                  <IconSymbol name="plus.circle.fill" size={24} color="#007AFF" />
                  <Text style={styles.actionText}>Add Event</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionButton} onPress={handleDelete}>
                  <IconSymbol name="trash" size={24} color="#FF3B30" />
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>

        <View style={styles.eventsSection}>
          <Text style={styles.sectionTitle}>Events ({timeline.events.length})</Text>
          {timeline.events.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No events yet</Text>
              {timeline.is_owner && (
                <TouchableOpacity style={styles.addButton} onPress={() => router.push(`/timeline/${id}/add-event`)}>
                  <Text style={styles.addButtonText}>Add First Event</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            timeline.events.map((event, index) => renderEvent(event, index))
          )}
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { backgroundColor: '#fff', padding: 20, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#1a1a1a' },
  privateBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  privateText: { fontSize: 12, color: '#666' },
  description: { fontSize: 16, color: '#666', marginTop: 8 },
  creator: { fontSize: 14, color: '#007AFF', marginTop: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 20, marginTop: 16, paddingTop: 16, borderTopWidth: 1, borderTopColor: '#eee' },
  likeButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  likeCount: { fontSize: 16, color: '#888' },
  likedText: { color: '#FF3B30' },
  actionButton: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionText: { fontSize: 14, color: '#007AFF' },
  eventsSection: { backgroundColor: '#fff', padding: 20, minHeight: 200 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1a1a1a', marginBottom: 16 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#888' },
  addButton: { backgroundColor: '#007AFF', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8, marginTop: 16 },
  addButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  eventContainer: { flexDirection: 'row', marginBottom: 8 },
  timelineConnector: { width: 24, alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#007AFF' },
  line: { flex: 1, width: 2, backgroundColor: '#007AFF', marginTop: 4 },
  eventContent: { flex: 1, marginLeft: 12 },
  eventDate: { fontSize: 12, color: '#888', marginBottom: 4 },
  eventCard: { backgroundColor: '#f9f9f9', borderRadius: 8, padding: 12, marginBottom: 8 },
  eventHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  eventTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: '#1a1a1a' },
  eventDescription: { fontSize: 14, color: '#666', marginTop: 8 },
  eventLink: { fontSize: 14, color: '#007AFF', marginTop: 8 },
  eventImage: { width: '100%', height: 200, borderRadius: 8, marginTop: 8 },
  eventCaption: { fontSize: 13, color: '#888', marginTop: 8, fontStyle: 'italic' },
});

