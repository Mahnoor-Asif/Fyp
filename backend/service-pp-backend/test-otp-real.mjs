// Test OTP Email Sending with Real Provider Setup
import axios from 'axios';

const testOTPWithRealProvider = async () => {
  try {
    console.log('\n🧪 Testing OTP Email Sending - Complete Flow\n');
    console.log('='.repeat(70));
    
    const testEmail = 'test.otp@gmail.com'; // Change to your real test email
    const apiUrl = 'http://localhost:5004/api';
    
    console.log('📧 Test Email: ' + testEmail);
    console.log('🔗 API URL: ' + apiUrl);
    console.log('🏢 Backend: service-pp-backend (Port 5004)');
    console.log('='.repeat(70) + '\n');
    
    // Step 1: Check if provider exists
    console.log('Step 1️⃣ : Checking if provider exists...');
    try {
      const checkResponse = await axios.get(`${apiUrl}/get-provider?email=${testEmail}`);
      console.log('✅ Provider found:', checkResponse.data.provider.email);
    } catch (err) {
      if (err.response?.status === 404) {
        console.log('⚠️  Provider not found - need to register first');
        console.log('   You must complete registration in the app first');
        console.log('   OR create a test provider in MongoDB manually\n');
        return;
      }
      throw err;
    }
    
    // Step 2: Send OTP
    console.log('\nStep 2️⃣ : Sending OTP...\n');
    const otpResponse = await axios.post(`${apiUrl}/send-otp`, { email: testEmail });
    console.log('✅ OTP Response:', JSON.stringify(otpResponse.data, null, 2));
    console.log('\n' + '='.repeat(70));
    console.log('✨ OTP Sending Complete!\n');
    console.log('📬 What to do next:');
    console.log('  1. Check your email inbox: ' + testEmail);
    console.log('  2. Look for email from: hajjar@beingagilist.com');
    console.log('  3. Subject: "Your OTP Code"');
    console.log('  4. Copy the 6-digit OTP code');
    console.log('\n💡 Email should arrive within 2-3 minutes');
    console.log('   If not received, check spam/promotions folder');
    console.log('\n' + '='.repeat(70) + '\n');
    
  } catch (error) {
    console.error('\n❌ ERROR:\n');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', JSON.stringify(error.response.data, null, 2));
    } else if (error.code === 'ECONNREFUSED') {
      console.error('❌ Cannot connect to backend!');
      console.error('   Make sure service-pp-backend is running on port 5004');
      console.error('\n   To start:');
      console.error('   cd C:\\Users\\LocalAdmin\\Desktop\\Nexora\\backend\\service-pp-backend');
      console.error('   npm start');
    } else {
      console.error('Error:', error.message);
    }
  }
};

// Run test
testOTPWithRealProvider();
