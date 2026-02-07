import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, router, Stack } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { eventsAPI } from '@/src/services/api';
import { IconSymbol } from '@/components/ui/icon-symbol';

type EventType = 'text' | 'link' | 'image' | 'video';

// Cross-platform alert that works on web
const showAlert = (title: string, message: string, onOk?: () => void) => {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    if (onOk) onOk();
  } else {
    Alert.alert(title, message, [{ text: 'OK', onPress: onOk }]);
  }
};

export default function AddEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [eventType, setEventType] = useState<EventType>('text');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [eventDate, setEventDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [url, setUrl] = useState('');
  const [caption, setCaption] = useState('');
  const [mediaUri, setMediaUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const eventTypes: { type: EventType; icon: any; label: string }[] = [
    { type: 'text', icon: 'text.justify', label: 'Text' },
    { type: 'link', icon: 'link', label: 'Link' },
    { type: 'image', icon: 'photo', label: 'Image' },
    { type: 'video', icon: 'video', label: 'Video' },
  ];

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: eventType === 'video' ? 'videos' : 'images',
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setMediaUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      showAlert('Error', 'Please enter a title');
      return;
    }

    setIsLoading(true);
    console.log('Submitting event...', { id, eventType, title, eventDate: eventDate.toISOString().split('T')[0] });
    try {
      // For text and link events without media, use JSON (better web compatibility)
      const hasMedia = mediaUri && (eventType === 'image' || eventType === 'video');

      if (hasMedia) {
        // Use FormData for media uploads
        const formData = new FormData();
        formData.append('timeline', id);
        formData.append('event_type', eventType);
        formData.append('title', title.trim());
        formData.append('event_date', eventDate.toISOString().split('T')[0]);
        if (description.trim()) formData.append('description', description.trim());
        if (caption.trim()) formData.append('caption', caption.trim());

        const filename = mediaUri.split('/').pop() || 'media';
        const ext = filename.split('.').pop()?.toLowerCase() || '';
        const mimeType = eventType === 'video' ? `video/${ext === 'mov' ? 'quicktime' : ext}` : `image/${ext === 'jpg' ? 'jpeg' : ext}`;
        formData.append('media_file', { uri: mediaUri, name: filename, type: mimeType } as any);

        await eventsAPI.create(formData);
      } else {
        // Use JSON for text/link events
        const eventData: Record<string, any> = {
          timeline: Number(id),
          event_type: eventType,
          title: title.trim(),
          event_date: eventDate.toISOString().split('T')[0],
        };
        if (description.trim()) eventData.description = description.trim();
        if (eventType === 'link' && url.trim()) eventData.url = url.trim();
        if (caption.trim()) eventData.caption = caption.trim();

        await eventsAPI.create(eventData);
      }

      showAlert('Success', 'Event added!', () => router.back());
    } catch (error: any) {
      console.error('Error:', error.response?.data);
      const errorMsg = error.response?.data?.detail ||
                       Object.values(error.response?.data || {}).flat().join('\n') ||
                       'Failed to add event';
      showAlert('Error', errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Add Event' }} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.form}>
            <Text style={styles.label}>Event Type</Text>
            <View style={styles.typeSelector}>
              {eventTypes.map((et) => (
                <TouchableOpacity
                  key={et.type}
                  style={[styles.typeButton, eventType === et.type && styles.typeButtonActive]}
                  onPress={() => { setEventType(et.type); setMediaUri(null); setUrl(''); }}
                >
                  <IconSymbol name={et.icon} size={20} color={eventType === et.type ? '#007AFF' : '#888'} />
                  <Text style={[styles.typeLabel, eventType === et.type && styles.typeLabelActive]}>{et.label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Date *</Text>
            <TouchableOpacity style={styles.dateButton} onPress={() => setShowDatePicker(true)}>
              <IconSymbol name="clock" size={20} color="#666" />
              <Text style={styles.dateText}>{eventDate.toLocaleDateString()}</Text>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={eventDate}
                mode="date"
                onChange={(_, date) => { setShowDatePicker(false); if (date) setEventDate(date); }}
              />
            )}

            <Text style={styles.label}>Title *</Text>
            <TextInput style={styles.input} placeholder="Event title" value={title} onChangeText={setTitle} />

            <Text style={styles.label}>Description</Text>
            <TextInput style={[styles.input, styles.textArea]} placeholder="Event description" value={description} onChangeText={setDescription} multiline numberOfLines={3} textAlignVertical="top" />

            {eventType === 'link' && (
              <>
                <Text style={styles.label}>URL *</Text>
                <TextInput style={styles.input} placeholder="https://..." value={url} onChangeText={setUrl} keyboardType="url" autoCapitalize="none" />
              </>
            )}

            {(eventType === 'image' || eventType === 'video') && (
              <>
                <Text style={styles.label}>Media</Text>
                <TouchableOpacity style={styles.mediaPicker} onPress={pickImage}>
                  {mediaUri ? (
                    eventType === 'image' ? <Image source={{ uri: mediaUri }} style={styles.preview} contentFit="cover" /> : <Text style={styles.mediaPickerText}>Video selected</Text>
                  ) : (
                    <>
                      <IconSymbol name={eventType === 'image' ? 'photo' : 'video'} size={32} color="#888" />
                      <Text style={styles.mediaPickerText}>Tap to select {eventType}</Text>
                    </>
                  )}
                </TouchableOpacity>
                <Text style={styles.label}>Caption</Text>
                <TextInput style={styles.input} placeholder="Caption for the media" value={caption} onChangeText={setCaption} />
              </>
            )}

            <TouchableOpacity style={[styles.button, isLoading && styles.buttonDisabled]} onPress={handleSubmit} disabled={isLoading}>
              {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Add Event</Text>}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  scrollContent: { flexGrow: 1 },
  form: { padding: 24 },
  label: { fontSize: 16, fontWeight: '600', color: '#1a1a1a', marginBottom: 8, marginTop: 16 },
  typeSelector: { flexDirection: 'row', gap: 8 },
  typeButton: { flex: 1, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', alignItems: 'center', gap: 4 },
  typeButtonActive: { borderColor: '#007AFF', backgroundColor: '#f0f8ff' },
  typeLabel: { fontSize: 12, color: '#888' },
  typeLabelActive: { color: '#007AFF' },
  dateButton: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 16, borderWidth: 1, borderColor: '#ddd', borderRadius: 12, backgroundColor: '#f9f9f9' },
  dateText: { fontSize: 16, color: '#1a1a1a' },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 16, fontSize: 16, backgroundColor: '#f9f9f9' },
  textArea: { height: 80 },
  mediaPicker: { borderWidth: 2, borderColor: '#ddd', borderStyle: 'dashed', borderRadius: 12, padding: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f9f9f9' },
  mediaPickerText: { fontSize: 14, color: '#888', marginTop: 8 },
  preview: { width: '100%', height: 200, borderRadius: 8 },
  button: { backgroundColor: '#007AFF', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontSize: 18, fontWeight: '600' },
});

