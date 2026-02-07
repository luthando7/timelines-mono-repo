import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { timelinesAPI } from '../services/api';

interface Timeline {
  id: number;
  title: string;
  description: string;
  creator: { id: number; username: string };
  likes_count: number;
  is_liked: boolean;
  is_private: boolean;
  events_count: number;
  created_at: string;
}

interface Props {
  timeline: Timeline;
  onLikeUpdate?: (id: number, isLiked: boolean, likesCount: number) => void;
}

export default function TimelineCard({ timeline, onLikeUpdate }: Props) {
  const handlePress = () => {
    router.push(`/timeline/${timeline.id}`);
  };

  const handleLike = async () => {
    try {
      const response = await timelinesAPI.like(timeline.id);
      if (onLikeUpdate) {
        onLikeUpdate(timeline.id, response.data.liked, response.data.likes_count);
      }
    } catch (error) {
      console.error('Like error:', error);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <TouchableOpacity style={styles.card} onPress={handlePress} activeOpacity={0.7}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={2}>{timeline.title}</Text>
        {timeline.is_private && (
          <IconSymbol name="lock.fill" size={16} color="#666" />
        )}
      </View>
      
      {timeline.description ? (
        <Text style={styles.description} numberOfLines={2}>
          {timeline.description}
        </Text>
      ) : null}

      <View style={styles.meta}>
        <Text style={styles.creator}>by @{timeline.creator.username}</Text>
        <Text style={styles.date}>{formatDate(timeline.created_at)}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.stats}>
          <IconSymbol name="clock" size={14} color="#888" />
          <Text style={styles.statText}>{timeline.events_count} events</Text>
        </View>

        <TouchableOpacity style={styles.likeButton} onPress={handleLike}>
          <IconSymbol
            name={timeline.is_liked ? 'heart.fill' : 'heart'}
            size={20}
            color={timeline.is_liked ? '#FF3B30' : '#888'}
          />
          <Text style={[styles.likeCount, timeline.is_liked && styles.likedText]}>
            {timeline.likes_count}
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    flex: 1,
  },
  description: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    lineHeight: 20,
  },
  meta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  creator: {
    fontSize: 13,
    color: '#007AFF',
  },
  date: {
    fontSize: 13,
    color: '#888',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 13,
    color: '#888',
  },
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },
  likeCount: {
    fontSize: 14,
    color: '#888',
  },
  likedText: {
    color: '#FF3B30',
  },
});

