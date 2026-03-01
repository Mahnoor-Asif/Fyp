const express = require('express');
const app = express();
const authRoutes = require('./auth');
const onboardingRoutes = require('./onboarding');

console.log('=== Auth Routes Stack ===');
authRoutes.stack.forEach((item, i) => {
  if (item.route) {
    const methods = Object.keys(item.route.methods).join(',');
    console.log(i + ': Route ' + item.route.path + ' - methods: ' + methods);
  } else if (item.name === 'router') {
    console.log(i + ': Router middleware');
  }
});

console.log('\n=== Onboarding Routes Stack ===');
onboardingRoutes.stack.forEach((item, i) => {
  if (item.route) {
    const methods = Object.keys(item.route.methods).join(',');
    console.log(i + ': Route ' + item.route.path + ' - methods: ' + methods);
  } else if (item.name === 'router') {
    console.log(i + ': Router middleware');
  }
});

console.log('\n=== Registering routers ===');
app.use('/api', authRoutes);
app.use('/api', onboardingRoutes);

// Access the router stack after registration
const layers = app._lazyrouter.stack;
console.log('\n=== App Middleware Stack ===');
layers.forEach((item, i) => {
  if (item.route) {
    const methods = Object.keys(item.route.methods).join(',');
    console.log(i + ': Route ' + item.route.path + ' - methods: ' + methods);
  } else if (item.name === 'router') {
    console.log(i + ': Router middleware for regex: ' + item.regexp);
  } else {
    console.log(i + ': ' + (item.name || 'unknown'));
  }
});
