# Booking Form - User Data Debugging Guide

## What Was Updated

### 1. **Enhanced Data Fetching in booking-form.tsx**
The form now includes:
- ✅ Detailed console logging at each step
- ✅ Checks all AsyncStorage keys
- ✅ Fallback to backend API if local storage is empty
- ✅ Verification logging of retrieved data

### 2. **Visual Debug Information**
- Yellow warning box appears while loading user data
- Red warning box appears if no user data is found
- "Use Test Data (Dev Only)" button for manual testing

### 3. **Test Data Function**
- Quick way to populate sample data without going through full login
- Allows you to test the form UI immediately

---

## How to Debug Empty Fields

### **Step 1: Check Console Logs**
When the booking form loads, check your React Native/Expo console for messages like:

```
🔍 === Booking Form: Fetching User Data ===
📋 All AsyncStorage keys: ['userData', 'userEmail', ...]
📱 userData retrieved: {"name":"John","email":"john@email.com",...}
✅ Successfully parsed userData: {...}
```

### **Step 2: Verify Login Flow**
Make sure you:
1. ✅ Enter email and password on login screen
2. ✅ Click "Sign In" button
3. ✅ Fill in all profile fields:
   - Full Name
   - Phone Number
   - Street Address
   - City
4. ✅ Click "Continue" button
5. ✅ Wait for success message

### **Step 3: Use Test Data Button**
If you don't want to complete the full login:
1. On the booking form, you'll see a red "Use Test Data (Dev Only)" button
2. Click it to populate sample user information
3. Fields should now show:
   - Name: Test User
   - Email: test@email.com
   - Phone: +92 300 1234567
   - Address: House 25, G-9/3, Islamabad
   - City: Islamabad

---

## Common Issues & Solutions

### **Issue: Fields still empty after clicking "Use Test Data"**
- **Solution**: Refresh/reload the page or navigate back and return to booking form

### **Issue: Console shows "No user data found"**
- **Reason**: User didn't complete the login profile form
- **Solution**: Go back and complete the full login + profile setup

### **Issue: Console shows "Backend response status: 404"**
- **Reason**: Backend API endpoint doesn't exist or user not found
- **Solution**: 
  - Make sure backend is running
  - Check API endpoint: `http://192.168.18.20:5000/api/users/{email}`
  - Verify email is correct

### **Issue: AsyncStorage keys show empty list**
- **Reason**: App was reinstalled or data was cleared
- **Solution**: Complete the login flow again or use test data

---

## Console Log Reference

Here's what each log message means:

| Log Message | Meaning |
|-----------|---------|
| `🔍 === Booking Form: Fetching User Data ===` | Form started data fetch |
| `📋 All AsyncStorage keys: [...]` | Shows what's stored locally |
| `📱 userData retrieved: ...` | Raw data from storage |
| `✅ Successfully parsed userData: {...}` | Data loaded successfully |
| `⚠️ userData not found in AsyncStorage` | Local storage is empty |
| `📧 userEmail retrieved: ...` | Email found for backend lookup |
| `📡 Attempting to fetch from backend with email: ...` | Trying to get data from server |
| `✅ Received data from backend: {...}` | Got data from server |
| `⚠️ No user data found - form fields will be empty` | Complete failure |

---

## Data Flow Diagram

```
Login Screen
    ↓
[Email & Password entered]
    ↓
"Sign In" clicked
    ↓
Profile Form Screen
    ↓
[Fill: Name, Phone, Address, City]
    ↓
"Continue" clicked
    ↓
AsyncStorage.setItem('userData', {...})
AsyncStorage.setItem('userEmail', email)
    ↓
Navigate to Dashboard
    ↓
[User navigates to Booking Form]
    ↓
Booking Form Screen
    ↓
useEffect: Fetch from AsyncStorage
    ↓
IF data found → Display in form
IF not found → Try backend API
IF still not found → Show warning + test data button
```

---

## For Production

**Before deploying, remember to:**
1. ❌ Remove the "Use Test Data (Dev Only)" button
2. ❌ Remove or hide the red warning box
3. ✅ Keep the detailed console logs (they help troubleshooting)
4. ✅ Update backend API endpoint if different from `192.168.18.20:5000`

---

## Next Steps

1. **Test the login flow** - Make sure profile data saves properly
2. **Check AsyncStorage** - Verify data is being stored
3. **View console logs** - See what data is being retrieved
4. **Use test button** - Verify form displays data correctly once populated
5. **Check backend API** - Ensure endpoint returns user data in correct format
