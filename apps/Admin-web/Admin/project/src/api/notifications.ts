import axios from "axios";
import { API } from "./config";

const TIMEOUT = 10000;
const API_URL = `${API.base}/api/notifications`;

export interface NotificationData {
  _id?: string;
  id?: string;
  title: string;
  content: string;
  audience: "all" | "seekers" | "providers" | "shops" | "specific";
  recipientIds?: string[];
  recipients: number;
  delivered: number;
  opened: number;
  sentDate: string;
  status?: "pending" | "sent" | "delivered";
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationRow {
  id: string;
  title: string;
  content: string;
  audience: string;
  sentDate: string;
  sentTime: string;
  recipients: number;
  delivered: number;
  opened: number;
}

function mapApiToRow(n: NotificationData): NotificationRow {
  const date = new Date(n.sentDate || n.createdAt || new Date());
  return {
    id: (n._id ?? n.id) as string,
    title: (n.title as string) || "",
    content: (n.content as string) || "",
    audience: getAudienceLabel(n.audience),
    sentDate: date.toISOString().split("T")[0],
    sentTime: date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    recipients: Number(n.recipients) || 0,
    delivered: Number(n.delivered) || 0,
    opened: Number(n.opened) || 0,
  };
}

function getAudienceLabel(audience: string): string {
  const labels: { [key: string]: string } = {
    all: "All Users",
    seekers: "All Seekers",
    providers: "All Providers",
    shops: "All Shops",
    specific: "Selected Users",
  };
  return labels[audience] || audience;
}

// Get all notifications
export async function fetchNotifications(): Promise<NotificationRow[]> {
  try {
    const res = await axios.get(API_URL, { timeout: TIMEOUT });
    const data = res.data;
    const arr = Array.isArray(data) ? data : (data?.notifications ?? data?.data ?? []);
    return arr.map((n: NotificationData) => mapApiToRow(n));
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return [];
  }
}

// Get notification by ID
export async function fetchNotificationById(id: string): Promise<NotificationData | null> {
  try {
    const res = await axios.get(`${API_URL}/${id}`, { timeout: TIMEOUT });
    return res.data;
  } catch (error) {
    console.error("Error fetching notification:", error);
    return null;
  }
}

// Send new notification
export async function sendNotification(
  title: string,
  content: string,
  audience: "all" | "seekers" | "providers" | "shops" | "specific",
  recipientIds?: string[],
  recipients?: number,
  delivered?: number
): Promise<{ success: boolean; message: string; notification?: NotificationData }> {
  try {
    // Send to admin backend
    const res = await axios.post(
      API_URL,
      {
        title,
        content,
        audience,
        recipientIds: recipientIds || [],
        recipients: recipients || 0,
        delivered: delivered || 0,
        opened: 0,
        status: "sent",
      },
      { timeout: TIMEOUT }
    );

    // Also send to service-provider backend if audience includes providers
    if (audience === "all" || audience === "providers") {
      try {
        await axios.post(
          `http://localhost:5004/api/notifications`,
          {
            title,
            content,
            audience: audience === "all" ? "all" : "providers",
            status: "delivered",
          },
          { timeout: TIMEOUT }
        );
        console.log("✅ Notification sent to service providers");
      } catch (error) {
        console.error("⚠️ Warning: Could not send to service providers:", error);
        // Don't fail if service provider backend is unavailable
      }
    }

    return {
      success: true,
      message: res.data.message || "Notification sent successfully",
      notification: res.data.notification,
    };
  } catch (error: any) {
    console.error("Error sending notification:", error);
    return {
      success: false,
      message: error.response?.data?.message || "Failed to send notification",
    };
  }
}

// Update notification
export async function updateNotification(
  id: string,
  data: {
    delivered?: number;
    opened?: number;
    status?: "pending" | "sent" | "delivered";
  }
): Promise<{ success: boolean; message: string; notification?: NotificationData }> {
  try {
    const res = await axios.put(`${API_URL}/${id}`, data, { timeout: TIMEOUT });

    return {
      success: true,
      message: res.data.message || "Notification updated successfully",
      notification: res.data.notification,
    };
  } catch (error: any) {
    console.error("Error updating notification:", error);
    return {
      success: false,
      message: error.response?.data?.message || "Failed to update notification",
    };
  }
}

// Delete notification
export async function deleteNotification(id: string): Promise<{ success: boolean; message: string }> {
  try {
    const res = await axios.delete(`${API_URL}/${id}`, { timeout: TIMEOUT });
    return {
      success: true,
      message: res.data.message || "Notification deleted successfully",
    };
  } catch (error: any) {
    console.error("Error deleting notification:", error);
    return {
      success: false,
      message: error.response?.data?.message || "Failed to delete notification",
    };
  }
}

// Get notifications by audience
export async function fetchNotificationsByAudience(
  audience: "all" | "seekers" | "providers" | "shops"
): Promise<NotificationRow[]> {
  try {
    const res = await axios.get(`${API_URL}/audience/${audience}`, { timeout: TIMEOUT });
    const data = res.data;
    const arr = Array.isArray(data) ? data : (data?.notifications ?? data?.data ?? []);
    return arr.map((n: NotificationData) => mapApiToRow(n));
  } catch (error) {
    console.error("Error fetching notifications by audience:", error);
    return [];
  }
}
