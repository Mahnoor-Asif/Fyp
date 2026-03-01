import React, { useState, useEffect, useRef } from 'react';
import { Check, ArrowLeft } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import * as otpApi from '../api/otp';

interface LocationState {
  email?: string;
  name?: string;
}

export default function OTPVerification() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state || {}) as LocationState;
  const email = state.email || '';

  const [timer, setTimer] = useState(60);
  const [loading, setLoading] = useState(false);
  const [otpArray, setOtpArray] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleOtpChange = (text: string, index: number) => {
    // Only allow digits
    if (!/^\d?$/.test(text)) return;

    const newOtp = [...otpArray];
    newOtp[index] = text;
    setOtpArray(newOtp);

    // Move to next input if digit is entered
    if (text && index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace') {
      if (!otpArray[index] && index > 0) {
        inputsRef.current[index - 1]?.focus();
      }
    }
  };

  const handleVerify = async () => {
    const fullOtp = otpArray.join('');
    if (fullOtp.length < 6) {
      setError('Please enter a 6-digit OTP');
      return;
    }

    if (!email) {
      setError('Email is missing. Please go back and try again.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await otpApi.verifyOTP(email, fullOtp);

      if (response.success) {
        setSuccess('OTP verified successfully!');
        // Save token if provided
        if (response.token) {
          localStorage.setItem('authToken', response.token);
        }
        setTimeout(() => {
          navigate('/dashboard');
        }, 1500);
      } else {
        setError(response.message || 'Invalid or Expired OTP');
      }
    } catch (err: any) {
      setError(err.message || 'Unable to verify OTP');
      console.error('OTP verification error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError('Email is missing. Please go back and try again.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await otpApi.resendOTP(email);

      if (response.success) {
        setSuccess('A new OTP has been sent to your email');
        setTimer(60);
        setOtpArray(['', '', '', '', '', '']);
        inputsRef.current[0]?.focus();
      } else {
        setError(response.message || 'Failed to resend OTP');
      }
    } catch (err: any) {
      setError(err.message || 'Unable to resend OTP');
      console.error('Resend OTP error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!email) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8 text-center">
          <p className="text-red-600 mb-4">Email is missing</p>
          <button
            onClick={() => navigate(-1)}
            className="text-blue-600 hover:underline"
          >
            Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Card */}
        <div className="bg-white rounded-2xl shadow-lg p-8">
          {/* Back Button */}
          <button
            onClick={() => navigate(-1)}
            className="mb-6 p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <ArrowLeft size={24} className="text-gray-700" />
          </button>

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Enter OTP</h1>
            <p className="text-gray-600">
              Verification code sent to{' '}
              <span className="font-semibold text-blue-600">{email}</span>
            </p>
          </div>

          {/* Messages */}
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2">
              <Check size={18} className="text-green-600" />
              <p className="text-green-700 text-sm">{success}</p>
            </div>
          )}

          {/* OTP Input Boxes */}
          <div className="flex gap-2 mb-8 justify-center">
            {otpArray.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputsRef.current[index] = el;
                }}
                type="text"
                maxLength={1}
                inputMode="numeric"
                value={digit}
                onChange={(e) => handleOtpChange(e.target.value, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                placeholder="0"
                className="w-12 h-14 text-center text-xl font-semibold border-2 border-gray-300 rounded-lg focus:border-blue-600 focus:outline-none transition-colors placeholder-gray-300"
              />
            ))}
          </div>

          {/* Verify Button */}
          <button
            onClick={handleVerify}
            disabled={loading}
            className={`w-full py-3 px-4 rounded-lg font-semibold text-white transition-all mb-4 ${
              loading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 active:scale-95'
            }`}
          >
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>

          {/* Resend Button */}
          <button
            onClick={handleResend}
            disabled={timer > 0 || loading}
            className={`w-full py-3 px-4 rounded-lg font-semibold border-2 transition-all ${
              timer > 0 || loading
                ? 'border-gray-300 text-gray-400 cursor-not-allowed'
                : 'border-blue-600 text-blue-600 hover:bg-blue-50'
            }`}
          >
            {timer > 0 ? `Resend OTP in ${timer}s` : 'Resend OTP'}
          </button>
        </div>
      </div>
    </div>
  );
}
