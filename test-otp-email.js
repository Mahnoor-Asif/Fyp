// Test OTP Email Sending
// This script tests the OTP email functionality

const axios = require('axios');

// Configuration
const API_BASE_URL = 'http://localhost:5004/api'; // Service Provider Backend
const TEST_EMAIL = 'test@example.com'; // Change this to your real test email

const testOTPFlow = async () => {
  try {
    console.log('🔍 Testing OTP Email Functionality');
    console.log('=' .repeat(50));
    console.log(`📧 Test Email: ${TEST_EMAIL}`);
    console.log(`🔗 API URL: ${API_BASE_URL}`);
    console.log('=' .repeat(50));

    // Step 1: Send OTP
    console.log('\n📤 Step 1: Sending OTP...');
    const sendOtpResponse = await axios.post(`${API_BASE_URL}/send-otp`, {
      email: TEST_EMAIL
    });
    console.log('✅ OTP Sent Successfully!');
    console.log('Response:', sendOtpResponse.data);

    // Step 2: Get OTP from database (for testing purposes)
    console.log('\n📋 Step 2: Check your email for the OTP code');
    console.log(`⏰ The OTP expires in 10 minutes`);
    console.log(`📧 Email should arrive at: ${TEST_EMAIL}`);

    console.log('\n✨ Test completed! Check your email inbox.');
    console.log('=' .repeat(50));

  } catch (error) {
    console.error('❌ Error during test:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
    } else {
      console.error('Message:', error.message);
    }
  }
};

// Run the test
testOTPFlow();
