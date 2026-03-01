import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Bell, CheckCircle, Clock, AlertTriangle, Trash2 } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchNotificationsForProvider, markAsRead, deleteNotification, Notification } from '@/api/notifications';

const mockNotifications = [
  {
    id: '1',
    title: 'Booking Confirmed',
    content: 'Your plumbing service booking has been confirmed for today at 2:00 PM',
    type: 'booking',
    read: false,
    timestamp: '1 min ago',
    icon: CheckCircle,
    color: '#05f51d'
  },
];

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState('');

  // Load notifications on mount
  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const data = await AsyncStorage.getItem('registrationData');
      if (data) {
        const parsed = JSON.parse(data);
        setUserEmail(parsed.email);
        
        // Fetch notifications from backend
        const backendNotifications = await fetchNotificationsForProvider(parsed.email);
        
        // Transform backend data to UI format
        const transformed = backendNotifications.map((notif: Notification) => ({
          id: notif._id || notif.id || Math.random().toString(),
          title: notif.title || 'Notification',
          content: notif.content || '',
          message: notif.content || '',
          type: 'admin',
          read: notif.isRead || false,
          timestamp: notif.sentDate ? new Date(notif.sentDate).toLocaleString() : 'Just now',
          icon: Bell,
          color: '#05f51d',
          _id: notif._id,
        }));
        
        setNotifications(transformed);
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string) => {
    // Find the notification to get its backend _id
    const notif = notifications.find(n => n.id === id);
    
    // Update local state
    setNotifications(prev =>
      prev.map(n =>
        n.id === id ? { ...n, read: true } : n
      )
    );
    
    // Call API
    if (notif && notif._id) {
      await markAsRead(notif._id);
    }
  };

  const handleMarkAllAsRead = async () => {
    setNotifications(prev =>
      prev.map(notif => ({ ...notif, read: true }))
    );
    
    // Call API for all unread notifications
    for (const notif of notifications) {
      if (!notif.read && notif._id) {
        await markAsRead(notif._id);
      }
    }
  };

  const handleDeleteNotification = (id: string) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to delete this notification?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const notif = notifications.find(n => n.id === id);
            setNotifications(prev => prev.filter(notif => notif.id !== id));
            
            // Call API
            if (notif && notif._id) {
              try {
                const result = await deleteNotification(notif._id);
                console.log('Notification deleted:', result);
                Alert.alert('Success', 'Notification deleted');
              } catch (error) {
                console.error('Delete failed:', error);
                Alert.alert('Error', 'Failed to delete notification. It has been removed from your screen but may still exist on the server.');
              }
            }
          }
        }
      ]
    );
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.push('/dashboard')}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        {/* Header Section */}
        <View style={styles.pageHeader}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>Notifications</Text>
            {unreadCount > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{unreadCount}</Text>
              </View>
            )}
          </View>
          {unreadCount > 0 && (
            <TouchableOpacity style={styles.markAllButton} onPress={handleMarkAllAsRead}>
              <Text style={styles.markAllText}>Mark all as read</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Notifications List */}
        <ScrollView style={styles.notificationsList} showsVerticalScrollIndicator={false}>
          {notifications.map((notification) => {
            const IconComponent = notification.icon;
            return (
              <TouchableOpacity
                key={notification.id}
                style={[
                  styles.notificationCard,
                  !notification.read && styles.unreadCard
                ]}
                onPress={() => handleMarkAsRead(notification.id)}
              >
                <View style={styles.notificationContent}>
                  <View style={[styles.iconContainer, { backgroundColor: `${notification.color}20` }]}>
                    <IconComponent size={20} color={notification.color} />
                  </View>
                  <View style={styles.textContent}>
                    <Text style={[
                      styles.notificationTitle,
                      !notification.read && styles.unreadTitle
                    ]}>
                      {notification.title}
                    </Text>
                    <Text style={styles.notificationMessage}>
                      {notification.message}
                    </Text>
                    <Text style={styles.timestamp}>{notification.timestamp}</Text>
                  </View>
                  {!notification.read && <View style={styles.unreadDot} />}
                </View>
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteNotification(notification.id)}
                >
                  <Trash2 size={16} color="#dc2626" />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })}

          {notifications.length === 0 && (
            <View style={styles.emptyState}>
              <Bell size={48} color="#ccc" />
              <Text style={styles.emptyStateTitle}>No Notifications</Text>
              <Text style={styles.emptyStateText}>
                You're all caught up! New notifications will appear here.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#19034d',
  },
  backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#fff' },
  placeholder: { width: 40 },
  content: { flex: 1 },
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 16,
  },
  titleSection: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontSize: 20, fontWeight: '700', color: '#19034d' },
  unreadBadge: {
    backgroundColor: '#dc2626',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 24,
    alignItems: 'center',
  },
  unreadText: { fontSize: 12, fontWeight: '600', color: '#fff' },
  markAllButton: {
    backgroundColor: '#05f51d',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  markAllText: { fontSize: 12, fontWeight: '600', color: '#19034d' },
  notificationsList: { flex: 1, paddingHorizontal: 24 },
  notificationCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  unreadCard: { backgroundColor: '#f0fff1', borderWidth: 1, borderColor: '#05f51d' },
  notificationContent: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, gap: 12 },
  iconContainer: { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  textContent: { flex: 1 },
  notificationTitle: { fontSize: 16, fontWeight: '500', color: '#19034d', marginBottom: 4 },
  unreadTitle: { fontWeight: '600' },
  notificationMessage: { fontSize: 14, color: '#666', lineHeight: 20, marginBottom: 8 },
  timestamp: { fontSize: 12, color: '#999' },
  unreadDot: { width: 8, height: 8, backgroundColor: '#05f51d', borderRadius: 4, marginTop: 4 },
  deleteButton: { padding: 8 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 80 },
  emptyStateTitle: { fontSize: 18, fontWeight: '600', color: '#19034d', marginTop: 16, marginBottom: 8 },
  emptyStateText: { fontSize: 14, color: '#666', textAlign: 'center' },
});
