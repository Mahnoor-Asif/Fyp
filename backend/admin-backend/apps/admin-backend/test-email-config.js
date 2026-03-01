const nodemailer = require("nodemailer");
require("dotenv").config();

console.log("\n=== Gmail Configuration Test ===\n");

// Check if credentials are configured
const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASSWORD;

console.log("📧 Checking environment variables...");
console.log(`   EMAIL_USER: ${emailUser ? "✓ Set" : "✗ NOT SET"}`);
console.log(`   EMAIL_PASSWORD: ${emailPass ? "✓ Set" : "✗ NOT SET"}`);

if (!emailUser || !emailPass) {
  console.log("\n❌ ERROR: Email credentials not configured!");
  console.log("   Please add EMAIL_USER and EMAIL_PASSWORD to .env file");
  process.exit(1);
}

if (emailPass === "your-app-password") {
  console.log("\n❌ ERROR: Placeholder password detected!");
  console.log("   Please replace 'your-app-password' with your actual password/app-password");
  process.exit(1);
}

// Create transporter
console.log("\n🔧 Creating email transporter...");
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: emailUser,
    pass: emailPass,
  },
});

// Test SMTP connection
console.log("🔐 Testing Gmail SMTP connection...");
transporter.verify(async (error, success) => {
  if (error) {
    console.log("❌ Connection failed:");
    console.log("   Error:", error.message);
    console.log("\n📝 Possible causes:");
    console.log("   1. Incorrect email or password");
    console.log("   2. App password not generated (if 2FA is enabled)");
    console.log("   3. Less secure app access not enabled (if 2FA is disabled)");
    console.log("   4. Gmail account locked - check: https://accounts.google.com/signin/security");
    process.exit(1);
  }

  console.log("✅ SMTP Connection successful!");

  // Send test email
  console.log("\n📤 Sending test email...");
  const testEmailContent = {
    from: emailUser,
    to: emailUser, // Send to self
    subject: "Nexora - Email Configuration Test",
    html: `
      <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;">
        <div style="background-color: white; padding: 30px; border-radius: 10px; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #19034d; margin-bottom: 20px;">✅ Email Configuration Works!</h2>
          <p style="color: #666; margin-bottom: 20px;">Your Nexora OTP email system is correctly configured.</p>
          <p style="color: #666; margin-bottom: 20px;">Users will now receive OTP codes at the email address they register with.</p>
          <p style="color: #999; font-size: 14px;">If you received this email, your Gmail configuration is working correctly!</p>
        </div>
      </div>
    `,
  };

  try {
    const info = await transporter.sendMail(testEmailContent);
    console.log("✅ Test email sent successfully!");
    console.log("   Message ID:", info.messageId);
    console.log("\n🎉 All checks passed! Your email configuration is ready.");
    console.log("   OTP emails will now be sent to users who sign up.");
  } catch (emailError) {
    console.log("❌ Failed to send test email:");
    console.log("   Error:", emailError.message);
    process.exit(1);
  }
});
