require('dotenv').config();
const express = require('express');
const app = express();

app.use(express.json());
const authRoutes = require('./auth.js');
console.log('authRoutes type:', typeof authRoutes);
console.log('authRoutes has stack:', !!authRoutes.stack);

const onboardingRoutes = require('./onboarding.js');
console.log('onboardingRoutes type:', typeof onboardingRoutes);
console.log('onboardingRoutes has stack:', !!onboardingRoutes.stack);

app.use('/api', authRoutes);
app.use('/api', onboardingRoutes);

app.listen(5002, () => {
  console.log('Test server on 5002 - testing /api/send-otp...');
  setTimeout(() => {
    const http = require('http');
    const postData = JSON.stringify({ email: 'test@example.com' });
    const options = {
      hostname: 'localhost',
      port: 5002,
      path: '/api/send-otp',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': postData.length
      }
    };
    
    const req = http.request(options, (res) => {
      console.log('Response status:', res.statusCode);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log('Response body:', data.substring(0, 200));
        process.exit(res.statusCode === 200 ? 0 : 1);
      });
    });
    req.on('error', (e) => {
      console.log('Error:', e.message);
      process.exit(1);
    });
    req.write(postData);
    req.end();
  }, 500);
});
