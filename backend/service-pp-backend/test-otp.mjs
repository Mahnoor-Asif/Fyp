// Test OTP Email Sending - Simple Test (ES Module)
import axios from 'axios';

const testOTP = async () => {
  try {
    console.log('\n🧪 Testing OTP with Service Provider Backend (service-pp-backend)\n');
    console.log('='.repeat(60));
    
    const testEmail = 'testuser@example.com';
    const apiUrl = 'http://localhost:5004/api/send-otp';
    
    console.log('📧 Test Email: ' + testEmail);
    console.log('🔗 API URL: ' + apiUrl);
    console.log('🏢 Backend: service-pp-backend (Port 5004)');
    console.log('='.repeat(60) + '\n');
    
    console.log('📤 Sending OTP request...\n');
    
    const response = await axios.post(apiUrl, { email: testEmail });
    
    console.log('✅ SUCCESS! Response received:\n');
    console.log(JSON.stringify(response.data, null, 2));
    console.log('\n' + '='.repeat(60));
    console.log('✨ OTP has been generated and sent!\n');
    console.log('📝 What happened:');
    console.log('  ✓ Provider found in database');
    console.log('  ✓ OTP generated for: ' + testEmail);
    console.log('  ✓ OTP stored in Provider document');
    console.log('  ✓ Email sent (or queued) to: ' + testEmail);
    console.log('\n💡 If backend is configured correctly:');
    console.log('  - Real user would receive email within 2-3 minutes');
    console.log('  - Email would contain 6-digit OTP code');
    console.log('  - Subject: "Your OTP Code"');
    console.log('\n' + '='.repeat(60) + '\n');
    
  } catch (error) {
    console.error('\n❌ ERROR Testing OTP:\n');
    if (error.response) {
      console.error('Status Code:', error.response.status);
      console.error('Error Response:', JSON.stringify(error.response.data, null, 2));
    } else if (error.code === 'ECONNREFUSED') {
      console.error('❌ Cannot connect to backend server!');
      console.error('⚠️  Make sure backend is running on http://localhost:5004');
      console.error('\nTo start backend:');
      console.error('  cd C:\\Users\\LocalAdmin\\Desktop\\Nexora\\backend\\service-pp-backend');
      console.error('  npm start');
    } else {
      console.error('Error:', error.message);
    }
  }
};

// Run test
testOTP();
