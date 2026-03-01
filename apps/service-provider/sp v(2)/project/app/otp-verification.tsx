import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Mail, Lock, ArrowLeft, CheckCircle } from "lucide-react-native";
import { StatusBar } from "expo-status-bar";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

export default function OtpVerification() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [timer, setTimer] = useState(0);

  useEffect(() => {
    loadEmail();
  }, []);

  useEffect(() => {
    if (timer > 0) {
      const interval = setTimeout(() => setTimer(timer - 1), 1000);
      return () => clearTimeout(interval);
    }
  }, [timer]);

  const loadEmail = async () => {
    try {
      const savedEmail = await AsyncStorage.getItem("registrationEmail");
      if (savedEmail && savedEmail.trim()) {
        setEmail(savedEmail);
      }
    } catch (error) {
      console.error("Error loading email:", error);
    }
  };

  const sendOtp = async (emailToUse: string) => {
    setLoading(true);
    try {
      const response = await API.post("/auth/send-otp", { email: emailToUse });
      Alert.alert("✅ OTP Sent", `Code sent to ${emailToUse}`, [{ text: "OK" }]);
      setOtpSent(true);
      setTimer(600);
    } catch (err: any) {
      Alert.alert("Error", err.response?.data?.message || "Failed to send OTP");
      setOtpSent(false);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp || otp.length < 4) {
      Alert.alert("Error", "Enter valid OTP");
      return;
    }

    // Skip verification - will be done during registration
    setOtpVerified(true);
    Alert.alert("✅ Code Valid", "Now enter your password", [{ text: "OK" }]);
  };

  const handleResendOtp = async () => {
    setOtp("");
    await sendOtp(email);
  };

  const handleSetPassword = async () => {
    if (!password || !confirmPassword) {
      Alert.alert("Error", "Enter all fields");
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert("Error", "Passwords don't match");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Error", "Min 6 characters");
      return;
    }

    setLoading(true);
    try {
      // Get name from stored registration data
      const registrationData = await AsyncStorage.getItem('registrationData');
      let userName = 'Provider';
      
      if (registrationData) {
        const parsed = JSON.parse(registrationData);
        userName = parsed.name || 'Provider';
      }
      
      console.log("[OTP-VERIFICATION] Creating account for:", email);
      
      // Use /register endpoint with OTP verification (new user registration)
      const response = await API.post("/auth/register", { 
        name: userName, 
        email, 
        password, 
        otp 
      });
      console.log("[OTP-VERIFICATION] Account created successfully, response:", response.data);
      
        // Store credentials for auto-login and providerId
        try {
          await AsyncStorage.setItem('loginEmail', email);
          await AsyncStorage.setItem('loginPassword', password);
          
          // Store providerId in registrationData
          const registrationData = await AsyncStorage.getItem('registrationData');
          if (registrationData) {
            const data = JSON.parse(registrationData);
            data.providerId = response.data.user.id;
            await AsyncStorage.setItem('registrationData', JSON.stringify(data));
          }
          
          console.log("[OTP-VERIFICATION] Credentials and providerId stored for auto-login");
        } catch (storageErr) {
          console.error("[OTP-VERIFICATION] Error storing credentials:", storageErr);
        }

      // Show success alert
      Alert.alert(
        "✅ Success",
        "Account created successfully!\n\nYou can now login with your email and password.",
        [
          {
            text: "OK",
            onPress: () => {
              console.log("[OTP-VERIFICATION] User clicked OK, navigating to login...");
              setTimeout(() => {
                console.log("[OTP-VERIFICATION] Executing navigation to /login");
                router.push("/login");
              }, 100);
            },
          },
        ],
        { cancelable: false }
      );
      
      // Backup navigation after 3 seconds in case alert isn't clicked
      setTimeout(() => {
        console.log("[OTP-VERIFICATION] Backup: Navigating to /login after 3 seconds");
        router.push("/login");
      }, 3000);
      
    } catch (err: any) {
      console.error("[OTP-VERIFICATION] Change password error:", err.response?.data?.message || err.message);
      Alert.alert("Error", err.response?.data?.message || "Failed to set password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color="#05f51d" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Verify Account</Text>
          <View style={{ width: 24 }} />
        </View>

        {!otpVerified ? (
          <View style={styles.section}>
            <View style={styles.iconContainer}>
              <Mail size={48} color="#05f51d" />
            </View>
            <Text style={styles.title}>Verify Your Email</Text>
            <Text style={styles.subtitle}>
              {otpSent ? `Code sent to ${email}` : `We''ll send code to ${email}`}
            </Text>

            <View style={styles.emailBox}>
              <Text style={styles.emailText}>{email}</Text>
            </View>

            {!otpSent && (
              <TouchableOpacity
                style={[styles.button, loading && styles.buttonDisabled]}
                onPress={() => sendOtp(email)}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#19034d" /> : <Text style={styles.buttonText}>Send Code</Text>}
              </TouchableOpacity>
            )}

            {otpSent && (
              <View>
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Verification Code</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Enter 6-digit OTP"
                    placeholderTextColor="#999"
                    value={otp}
                    onChangeText={setOtp}
                    keyboardType="number-pad"
                    maxLength={6}
                    editable={!loading}
                  />
                </View>
                <Text style={styles.timerText}>Expires in: {Math.floor(timer / 60)}:{String(timer % 60).padStart(2, "0")}</Text>
              </View>
            )}

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled, !otp && styles.buttonDisabled]}
              onPress={handleVerifyOtp}
              disabled={loading || !otp}
            >
              {loading ? <ActivityIndicator color="#19034d" /> : <Text style={styles.buttonText}>Verify</Text>}
            </TouchableOpacity>

            {otpSent && (
              <View style={styles.resendContainer}>
                <Text style={styles.resendText}>No code? </Text>
                <TouchableOpacity onPress={handleResendOtp} disabled={timer > 0}>
                  <Text style={[styles.resendLink, timer > 0 && styles.resendLinkDisabled]}>Resend ({timer}s)</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.section}>
            <View style={styles.iconContainer}>
              <CheckCircle size={48} color="#05f51d" />
            </View>
            <Text style={styles.title}>Create Password</Text>
            <Text style={styles.subtitle}>Secure your account</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Min 6 characters"
                placeholderTextColor="#999"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                editable={!loading}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm Password</Text>
              <TextInput
                style={styles.input}
                placeholder="Confirm password"
                placeholderTextColor="#999"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                editable={!loading}
              />
            </View>

            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleSetPassword}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#19034d" /> : <Text style={styles.buttonText}>Complete</Text>}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: "#fff" },
  scrollContent: { flexGrow: 1, paddingTop: 20, paddingHorizontal: 20 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 30 },
  headerTitle: { color: "#19034d", fontSize: 18, fontWeight: "600" },
  section: { marginBottom: 40 },
  iconContainer: { alignItems: "center", marginBottom: 20 },
  title: { color: "#19034d", fontSize: 24, fontWeight: "700", textAlign: "center", marginBottom: 10 },
  subtitle: { color: "#666", fontSize: 14, textAlign: "center", marginBottom: 20 },
  emailBox: { backgroundColor: "#f9f9f9", borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12, marginBottom: 20, borderLeftWidth: 3, borderLeftColor: "#05f51d" },
  emailText: { color: "#19034d", fontSize: 14, fontWeight: "600" },
  inputGroup: { marginBottom: 16 },
  label: { color: "#19034d", fontSize: 12, fontWeight: "600", marginBottom: 8, textTransform: "uppercase" },
    input: { backgroundColor: "#f9f9f9", borderWidth: 1, borderColor: "#ddd", borderRadius: 8, paddingHorizontal: 12, paddingVertical: 12, color: "#333", fontSize: 14 },
  button: { backgroundColor: "#05f51d", borderRadius: 8, paddingVertical: 14, paddingHorizontal: 16, alignItems: "center", marginBottom: 16 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: "#19034d", fontWeight: "700", fontSize: 16 },
  resendContainer: { flexDirection: "row", justifyContent: "center", alignItems: "center", marginTop: 16 },
  resendText: { color: "#666", fontSize: 14 },
  resendLink: { color: "#05f51d", fontWeight: "600", fontSize: 14 },
  resendLinkDisabled: { opacity: 0.5 },
  timerText: { color: "#05f51d", fontSize: 12, marginTop: 8, textAlign: "center" },
});





