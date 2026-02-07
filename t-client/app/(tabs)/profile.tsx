import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { router } from 'expo-router';
import { useAuth } from '@/src/context/AuthContext';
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

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [timelines, setTimelines] = useState<Timeline[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchMyTimelines = async () => {
    try {
      const response = await timelinesAPI.myTimelines();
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
      fetchMyTimelines();
    }, [])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchMyTimelines();
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
          router.replace('/(auth)/login');
        },
      },
    ]);
  };

  const handleLikeUpdate = (id: number, isLiked: boolean, likesCount: number) => {
    setTimelines((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, is_liked: isLiked, likes_count: likesCount } : t
      )
    );
  };

  const renderHeader = () => (
    <View style={styles.header}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>
          {user?.username?.charAt(0).toUpperCase() || '?'}
        </Text>
      </View>
      <Text style={styles.username}>@{user?.username}</Text>
      <Text style={styles.email}>{user?.email}</Text>
      {user?.profile?.bio ? (
        <Text style={styles.bio}>{user.profile.bio}</Text>
      ) : null}

      <View style={styles.stats}>
        <View style={styles.stat}>
          <Text style={styles.statNumber}>{timelines.length}</Text>
          <Text style={styles.statLabel}>Timelines</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>My Timelines</Text>
    </View>
  );

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={timelines}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <TimelineCard timeline={item} onLikeUpdate={handleLikeUpdate} />
        )}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No timelines yet</Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => router.push('/(tabs)/create')}
            >
              <Text style={styles.createButtonText}>Create Your First</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { alignItems: 'center', padding: 24, backgroundColor: '#fff', marginBottom: 8 },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarText: { fontSize: 32, fontWeight: 'bold', color: '#fff' },
  username: { fontSize: 20, fontWeight: '600', color: '#1a1a1a' },
  email: { fontSize: 14, color: '#888', marginTop: 4 },
  bio: { fontSize: 14, color: '#666', marginTop: 8, textAlign: 'center' },
  stats: { flexDirection: 'row', marginTop: 16 },
  stat: { alignItems: 'center', paddingHorizontal: 20 },
  statNumber: { fontSize: 20, fontWeight: 'bold', color: '#1a1a1a' },
  statLabel: { fontSize: 13, color: '#888' },
  logoutButton: { marginTop: 16, paddingVertical: 8, paddingHorizontal: 24, borderWidth: 1, borderColor: '#FF3B30', borderRadius: 8 },
  logoutText: { color: '#FF3B30', fontSize: 14, fontWeight: '600' },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1a1a1a', alignSelf: 'flex-start', marginTop: 24 },
  list: { paddingBottom: 20 },
  empty: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#888', marginBottom: 16 },
  createButton: { backgroundColor: '#007AFF', paddingVertical: 12, paddingHorizontal: 24, borderRadius: 8 },
  createButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});

