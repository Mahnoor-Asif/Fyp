import axios from "axios";

const API_BASE = "http://localhost:5001/api/faqs";
const TIMEOUT = 10000;

export interface FAQ {
  _id?: string;
  id?: string;
  question: string;
  answer: string;
  category: string;
  helpful: number;
  views: number;
  type: "Admin" | "System";
  status: "Pending" | "Answered" | "Published";
  createdAt?: string;
  updatedAt?: string;
  lastUpdated?: string;
}

export interface FAQRow extends FAQ {
  id: string;
}

// Map API response to FAQ row
function mapApiToFAQ(faq: Record<string, any>): FAQRow {
  return {
    id: faq._id || faq.id,
    question: faq.question || "",
    answer: faq.answer || "",
    category: faq.category || "",
    helpful: faq.helpful || 0,
    views: faq.views || 0,
    type: faq.type || "Admin",
    status: faq.status || "Published",
    createdAt: faq.createdAt,
    updatedAt: faq.updatedAt,
    lastUpdated: faq.lastUpdated || faq.updatedAt || faq.createdAt,
  };
}

/**
 * Fetch all FAQs
 */
export async function fetchFAQs(): Promise<FAQRow[]> {
  try {
    const res = await axios.get(API_BASE, { timeout: TIMEOUT });
    const data = Array.isArray(res.data) ? res.data : res.data.data || [];
    return data.map((faq: Record<string, any>) => mapApiToFAQ(faq));
  } catch (error) {
    console.error("Error fetching FAQs:", error);
    throw error;
  }
}

/**
 * Fetch FAQs by type (Admin or System)
 */
export async function fetchFAQsByType(type: "Admin" | "System"): Promise<FAQRow[]> {
  try {
    const res = await axios.get(`${API_BASE}/type/${type}`, { timeout: TIMEOUT });
    const data = Array.isArray(res.data) ? res.data : res.data.data || [];
    return data.map((faq: Record<string, any>) => mapApiToFAQ(faq));
  } catch (error) {
    console.error(`Error fetching ${type} FAQs:`, error);
    throw error;
  }
}

/**
 * Fetch a single FAQ by ID
 */
export async function fetchFAQById(id: string): Promise<FAQRow> {
  try {
    const res = await axios.get(`${API_BASE}/${id}`, { timeout: TIMEOUT });
    return mapApiToFAQ(res.data);
  } catch (error) {
    console.error(`Error fetching FAQ ${id}:`, error);
    throw error;
  }
}

/**
 * Create a new FAQ
 */
export async function createFAQ(faq: Omit<FAQ, "id" | "createdAt" | "updatedAt">): Promise<FAQRow> {
  try {
    const res = await axios.post(API_BASE, faq, { timeout: TIMEOUT });
    return mapApiToFAQ(res.data.data || res.data);
  } catch (error) {
    console.error("Error creating FAQ:", error);
    throw error;
  }
}

/**
 * Update an existing FAQ
 */
export async function updateFAQ(id: string, updates: Partial<FAQ>): Promise<FAQRow> {
  try {
    const res = await axios.put(`${API_BASE}/${id}`, updates, { timeout: TIMEOUT });
    return mapApiToFAQ(res.data.data || res.data);
  } catch (error) {
    console.error(`Error updating FAQ ${id}:`, error);
    throw error;
  }
}

/**
 * Delete a FAQ
 */
export async function deleteFAQ(id: string): Promise<void> {
  try {
    await axios.delete(`${API_BASE}/${id}`, { timeout: TIMEOUT });
  } catch (error) {
    console.error(`Error deleting FAQ ${id}:`, error);
    throw error;
  }
}

/**
 * Increment view count for a FAQ
 */
export async function incrementFAQViews(id: string): Promise<FAQRow> {
  try {
    const res = await axios.patch(`${API_BASE}/${id}/view`, {}, { timeout: TIMEOUT });
    return mapApiToFAQ(res.data.data || res.data);
  } catch (error) {
    console.error(`Error incrementing views for FAQ ${id}:`, error);
    throw error;
  }
}

/**
 * Increment helpful count for a FAQ
 */
export async function incrementFAQHelpful(id: string): Promise<FAQRow> {
  try {
    const res = await axios.patch(`${API_BASE}/${id}/helpful`, {}, { timeout: TIMEOUT });
    return mapApiToFAQ(res.data.data || res.data);
  } catch (error) {
    console.error(`Error incrementing helpful for FAQ ${id}:`, error);
    throw error;
  }
}
