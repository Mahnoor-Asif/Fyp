# Gmail OTP Email Configuration Guide

## How to Get Gmail Credentials for Nexora OTP Emails

You have two options depending on whether you have 2-Factor Authentication (2FA) enabled on your Gmail account.

### Option 1: Using App Password (Recommended - If you have 2FA enabled)

1. Go to [myaccount.google.com](https://myaccount.google.com)
2. Click **Security** in the left menu
3. Scroll down to **App passwords**
4. Select **Mail** and **Windows Computer** (or your device)
5. Google will generate a 16-character app password
6. Copy this password

### Option 2: Using Regular Password (If you DON'T have 2FA enabled)

1. Go to [myaccount.google.com](https://myaccount.google.com)
2. Click **Security** in the left menu
3. Scroll down to **Less secure app access**
4. Turn it **ON**
5. Use your regular Gmail password

## Configure Nexora

Edit `.env` file in the backend directory and add:

```env
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=your-app-password-or-regular-password
```

Replace:
- `your-email@gmail.com` with your actual Gmail address
- `your-app-password-or-regular-password` with the password from above

## Test the Configuration

Run the test script:
```bash
node test-email-config.js
```

This will verify that your credentials work correctly.

## Troubleshooting

If emails still don't arrive:

1. **Check the backend logs** when you trigger OTP send
2. **Verify credentials** in `.env` file
3. **Check Gmail spam folder**
4. **Ensure firewall/antivirus** is not blocking nodemailer
5. **For App Password**: Make sure you copied ALL 16 characters correctly

## Debug OTP in Development

During development, if emails aren't sending, the OTP will be logged to the console output. Check the terminal where the backend is running to see the OTP code.
