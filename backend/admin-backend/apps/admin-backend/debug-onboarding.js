const onboarding = require('./onboarding.js');
console.log('\n=== ONBOARDING ROUTER DEBUG ===');
console.log('Router type:', typeof onboarding);
console.log('Has stack:', !!onboarding.stack);
if (onboarding.stack) {
  console.log('Total stack items:', onboarding.stack.length);
  onboarding.stack.forEach((item, i) => {
    if (item.route) {
      console.log(`  [${i}]Route: ${item.route.path} - Methods:`, Object.keys(item.route.methods).join(','));
    }
  });
} 
console.log('=== END DEBUG ===\n');
