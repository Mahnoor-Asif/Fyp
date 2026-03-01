# Read original file
$content = Get-Content -Path 'auth.js' -Raw

# Replace registration route with OTP verification
$newContent = $content -replace (
  '\/\/ -------+\n\/\/ Register Route\n\/\/ -------+\nrouter\.post\("\/register", async \(req, res\) => \{\n.*?^\}\);',
  @'
// -------------------------
// Register Route - With OTP Verification
// -------------------------
// 📧 Registration Flow:
// 1. User enters email → POST /api/send-otp (OTP sent to email)
// 2. User enters OTP + password → POST /api/register (account created)
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, otp } = req.body;

    // Validate inputs
    if (!email || !password || !otp)
      return res.status(400).json({
        success: false,
        message: "Email, password, and OTP required",
      });

    if (password.length < 6)
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters",
      });

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({
        success: false,
        message: "User already exists",
      });

    // Verify OTP first
    console.log(`🔐 Verifying OTP for registration: ${email}`);
    const otpRecord = await OTP.findOne({ email, otp });

    if (!otpRecord)
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });

    // OTP verified - create user
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ name, email, password: hashedPassword });
    await newUser.save();

    // Delete OTP after successful registration
    await OTP.deleteOne({ _id: otpRecord._id });

    console.log(`✅ User registered successfully: ${email}`);
    res.json({
      success: true,
      message: "Registration successful",
      user: { id: newUser._id, name: newUser.name, email: newUser.email },
    });
  } catch (error) {
    console.error("Registration Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
});
'@, [System.Text.RegularExpressions.RegexOptions]::Multiline -or [System.Text.RegularExpressions.RegexOptions]::Singleline
)

# Write back
$newContent | Set-Content -Path 'auth.js' -Encoding UTF8

Write-Host "✅ auth.js updated with OTP verification!"
