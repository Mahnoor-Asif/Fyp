import axios from 'axios';

const API_URL = 'http://localhost:5004/api/notifications';

export interface Notification {
  _id?: string;
  id?: string;
  title: string;
  content: string;
  audience?: string;
  isRead?: boolean;
  sentDate?: string;
  createdAt?: string;
  status?: string;
}

export async function fetchNotificationsForProvider(email: string): Promise<Notification[]> {
  try {
    const response = await axios.get(`${API_URL}/provider/${email}`, {
      timeout: 5000,
    });
    return response.data || [];
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}

export async function fetchUnreadNotifications(email: string): Promise<Notification[]> {
  try {
    const response = await axios.get(`${API_URL}/provider/${email}/unread`, {
      timeout: 5000,
    });
    return response.data || [];
  } catch (error) {
    console.error('Error fetching unread notifications:', error);
    return [];
  }
}

export async function markAsRead(notificationId: string): Promise<boolean> {
  try {
    await axios.put(`${API_URL}/${notificationId}/read`, {}, {
      timeout: 5000,
    });
    return true;
  } catch (error) {
    console.error('Error marking notification as read:', error);
    return false;
  }
}

export async function deleteNotification(notificationId: string): Promise<boolean> {
  try {
    await axios.delete(`${API_URL}/${notificationId}`, {
      timeout: 5000,
    });
    return true;
  } catch (error) {
    console.error('Error deleting notification:', error);
    return false;
  }
}
