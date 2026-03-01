import axios from 'axios';

// Use relative URLs - Vite proxy will forward /api requests to localhost:5001
// For production, configure VITE_API_BASE in .env
const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export interface OTPResponse {
  success: boolean;
  message: string;
  userId?: string;
  token?: string;
}

/**
 * Send OTP to email
 */
export async function sendOTP(email: string): Promise<OTPResponse> {
  try {
    const response = await axios.post(`${API_BASE}/send-otp`, { email });
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Failed to send OTP');
  }
}

/**
 * Verify OTP
 */
export async function verifyOTP(
  email: string,
  otp: string
): Promise<OTPResponse> {
  try {
    const response = await axios.post(`${API_BASE}/verify-otp`, {
      email,
      otp,
    });
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Failed to verify OTP');
  }
}

/**
 * Resend OTP
 */
export async function resendOTP(email: string): Promise<OTPResponse> {
  try {
    const response = await axios.post(`${API_BASE}/resend-otp`, { email });
    return response.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || 'Failed to resend OTP');
  }
}
