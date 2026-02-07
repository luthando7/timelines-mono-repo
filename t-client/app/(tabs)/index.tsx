import React, { useState, useCallback } from 'react';
import {
  View,
  FlatList,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Text,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { timelinesAPI } from '@/src/services/api';
import TimelineCard from '@/src/components/TimelineCard';
import { IconSymbol } from '@/components/ui/icon-symbol';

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

export default function FeedScreen() {
  const [timelines, setTimelines] = useState<Timeline[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

  const fetchTimelines = async (searchQuery?: string) => {
    try {
      const params: { search?: string; ordering?: string } = {
        ordering: '-created_at',
      };
      if (searchQuery) {
        params.search = searchQuery;
      }
      const response = await timelinesAPI.list(params);
      setTimelines(response.data.results);
    } catch (error) {
      console.error('Error fetching timelines:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTimelines(search);
    }, [])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchTimelines(search);
  };

  const handleSearch = (text: string) => {
    setSearch(text);
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    const timeout = setTimeout(() => {
      fetchTimelines(text);
    }, 500);
    setSearchTimeout(timeout);
  };

  const handleLikeUpdate = (id: number, isLiked: boolean, likesCount: number) => {
    setTimelines((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, is_liked: isLiked, likes_count: likesCount } : t
      )
    );
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <IconSymbol name="magnifyingglass" size={20} color="#888" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search timelines..."
          value={search}
          onChangeText={handleSearch}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <FlatList
        data={timelines}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TimelineCard timeline={item} onLikeUpdate={handleLikeUpdate} />
        )}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>
              {search ? 'No timelines found' : 'No timelines yet. Create one!'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    fontSize: 16,
  },
  list: {
    paddingBottom: 20,
  },
  empty: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#888',
  },
});
