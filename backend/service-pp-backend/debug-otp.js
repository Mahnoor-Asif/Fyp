import mongoose from 'mongoose';
import Provider from './models/Provider.js';

async function checkOTP() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/serviceProviderDB');
    console.log('Connected to DB');
    
    const provider = await Provider.findOne({ email: 'sana@mailinator.com' });
    if (provider) {
      console.log('\n========== PROVIDER FOUND ==========');
      console.log('Email:', provider.email);
      console.log('OTP in DB:', provider.otp);
      console.log('OTP Type:', typeof provider.otp);
      console.log('OTP Length:', provider.otp ? provider.otp.length : 'N/A');
      console.log('OTP Expiry:', provider.otpExpiry);
      console.log('OTP Verified:', provider.otpVerified);
      console.log('=====================================\n');
    } else {
      console.log('Provider NOT found for sana@mailinator.com');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

checkOTP();
