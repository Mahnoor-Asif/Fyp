import axios from 'axios';

// Admin backend runs on port 5001
const ADMIN_API_URL = 'http://localhost:5001/api/faqs';

export interface FAQ {
  _id?: string;
  id?: string;
  question: string;
  answer: string;
  category: string;
  helpful: number;
  views: number;
  type: 'Admin' | 'System';
  status: 'Pending' | 'Answered' | 'Published';
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Fetch all FAQs from admin backend
 */
export async function fetchAllFAQs(): Promise<FAQ[]> {
  try {
    const response = await axios.get(ADMIN_API_URL, {
      timeout: 5000,
    });
    const data = Array.isArray(response.data) ? response.data : response.data.data || [];
    return data;
  } catch (error) {
    console.error('Error fetching FAQs:', error);
    // Return empty array if backend is unavailable
    return [];
  }
}

/**
 * Fetch FAQs by type (Admin or System)
 */
export async function fetchFAQsByCategory(category: string): Promise<FAQ[]> {
  try {
    const response = await axios.get(ADMIN_API_URL, {
      timeout: 5000,
    });
    const data = Array.isArray(response.data) ? response.data : response.data.data || [];
    return data.filter((faq: FAQ) => faq.category === category);
  } catch (error) {
    console.error(`Error fetching ${category} FAQs:`, error);
    return [];
  }
}

/**
 * Submit a FAQ question from service provider
 * This will create a new FAQ in system type with "Pending" status
 */
export async function submitFAQQuestion(
  question: string,
  category: string,
  email?: string
): Promise<boolean> {
  try {
    const response = await axios.post(
      ADMIN_API_URL,
      {
        question,
        answer: '', // User is asking, admin will answer later
        category,
        type: 'System',
        status: 'Pending',
        helpful: 0,
        views: 0,
      },
      { timeout: 5000 }
    );
    return response.status === 201;
  } catch (error) {
    console.error('Error submitting FAQ question:', error);
    return false;
  }
}

/**
 * Increment view count for a FAQ
 */
export async function incrementFAQViews(faqId: string): Promise<boolean> {
  try {
    await axios.patch(`${ADMIN_API_URL}/${faqId}/view`, {}, {
      timeout: 5000,
    });
    return true;
  } catch (error) {
    console.error('Error incrementing FAQ views:', error);
    return false;
  }
}

/**
 * Increment helpful count for a FAQ
 */
export async function incrementFAQHelpful(faqId: string): Promise<boolean> {
  try {
    await axios.patch(`${ADMIN_API_URL}/${faqId}/helpful`, {}, {
      timeout: 5000,
    });
    return true;
  } catch (error) {
    console.error('Error incrementing FAQ helpful count:', error);
    return false;
  }
}
