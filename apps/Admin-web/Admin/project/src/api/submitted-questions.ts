import axios from "axios";

const API_BASE = "http://localhost:5001/api/submitted-questions";
const TIMEOUT = 10000;

export interface SubmittedQuestion {
  _id?: string;
  id?: string;
  email: string;
  subject: string;
  question: string;
  status: "Pending" | "Answered" | "Resolved";
  answer?: string;
  submittedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

/**
 * Fetch all submitted questions
 */
export async function fetchSubmittedQuestions(): Promise<SubmittedQuestion[]> {
  try {
    const res = await axios.get(API_BASE, { timeout: TIMEOUT });
    const data = Array.isArray(res.data) ? res.data : res.data.data || [];
    return data.map((q: any) => ({
      id: q._id || q.id,
      ...q,
    }));
  } catch (error) {
    console.error("Error fetching submitted questions:", error);
    throw error;
  }
}

/**
 * Fetch submitted questions by status
 */
export async function fetchSubmittedQuestionsByStatus(
  status: "Pending" | "Answered" | "Resolved"
): Promise<SubmittedQuestion[]> {
  try {
    const res = await axios.get(`${API_BASE}/status/${status}`, { timeout: TIMEOUT });
    const data = Array.isArray(res.data) ? res.data : res.data.data || [];
    return data.map((q: any) => ({
      id: q._id || q.id,
      ...q,
    }));
  } catch (error) {
    console.error(`Error fetching ${status} questions:`, error);
    throw error;
  }
}

/**
 * Update submitted question status and answer
 */
export async function updateSubmittedQuestion(
  id: string,
  updates: Partial<SubmittedQuestion>
): Promise<SubmittedQuestion> {
  try {
    const res = await axios.put(`${API_BASE}/${id}`, updates, { timeout: TIMEOUT });
    const question = res.data.data || res.data;
    return {
      id: question._id || question.id,
      ...question,
    };
  } catch (error) {
    console.error(`Error updating question ${id}:`, error);
    throw error;
  }
}

/**
 * Delete submitted question
 */
export async function deleteSubmittedQuestion(id: string): Promise<void> {
  try {
    await axios.delete(`${API_BASE}/${id}`, { timeout: TIMEOUT });
  } catch (error) {
    console.error(`Error deleting question ${id}:`, error);
    throw error;
  }
}
