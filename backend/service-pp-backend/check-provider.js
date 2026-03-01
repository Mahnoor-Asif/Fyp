const mongoose = require('mongoose');
const Provider = require('./models/Provider');

async function test() {
  try {
    await mongoose.connect('mongodb://127.0.0.1:27017/serviceProviderDB');
    console.log('Connected to DB');
    
    const provider = await Provider.findOne({ email: 'sana@mailinator.com' });
    if (provider) {
      console.log('Provider found:');
      console.log('Email:', provider.email);
      console.log('Has password:', !!provider.password);
      console.log('OTP:', provider.otp);
      console.log('OTP Verified:', provider.otpVerified);
    } else {
      console.log('Provider NOT found');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

test();

