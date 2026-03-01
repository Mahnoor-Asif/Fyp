require("dotenv").config();
const authRouter = require("./auth.js");

console.log("Router type:", typeof authRouter);
console.log("Router methods:", Object.keys(authRouter).filter(key => typeof authRouter[key] === 'function'));
console.log("\nRouter _router property:", authRouter._router);
console.log("\nRouter stack:", authRouter.stack);

if (authRouter.stack) {
  console.log("\nRoutes in stack:");
  authRouter.stack.forEach((layer, index) => {
    console.log(`  ${index}: ${layer.route?.path} [${Object.keys(layer.route?.methods || {}).join(', ')}]`);
  });
}
