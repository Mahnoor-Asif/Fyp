import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

const API = axios.create({
    baseURL: 'http://localhost:5001/api/admin',
});

export default function SetPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);        
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [displayEmail, setDisplayEmail] = useState('');

  useEffect(() => {
    loadEmail();
  }, []);

  const loadEmail = async () => {
    try {
      const email = await AsyncStorage.getItem('loginEmail');
      if (email) {
        setDisplayEmail(email);
      } else {
        Alert.alert('Error', 'Email not found. Please register again.');
        router.replace('/registration');
      }
    } catch (err) {
      console.error('[SET-PASSWORD] Error loading email:', err);
    }
  };

  const handleSubmit = async () => {
    if (!password || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      console.log('[SET-PASSWORD] Setting password for:', displayEmail);

      const response = await API.post('/set-password', {
        email: displayEmail,
        password,
        isVerified: true
      });

      if (response.data.success) {
        console.log('[SET-PASSWORD] Password set successfully');
        setShowModal(true);
      }
    } catch (err: any) {
      console.error('[SET-PASSWORD] Error setting password:', err);
      Alert.alert(
        'Error',
        err.response?.data?.error || 'Failed to set password. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => router.back()}
        disabled={loading}
      >
        <ArrowLeft size={24} color="#19034d" />
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.title}>Create Password</Text>
        <Text style={styles.subtitle}>Set a secure password for your account</Text>
        <Text style={styles.userInfo}>{displayEmail}</Text>
      </View>

      <View style={styles.form}>
        <View style={styles.inputGroup}>
          <Lock size={20} color="#666" style={{ marginRight: 12 }} />
          <TextInput
            style={styles.input}
            placeholder="Password (min 6 characters)"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            placeholderTextColor="#999"
            editable={!loading}
          />
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            disabled={loading}
          >
            {showPassword ? (
              <EyeOff size={20} color="#666" />
            ) : (
              <Eye size={20} color="#666" />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.inputGroup}>
          <Lock size={20} color="#666" style={{ marginRight: 12 }} />
          <TextInput
            style={styles.input}
            placeholder="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showConfirmPassword}
            placeholderTextColor="#999"
            editable={!loading}
          />
          <TouchableOpacity
            onPress={() => setShowConfirmPassword(!showConfirmPassword)}        
            disabled={loading}
          >
            {showConfirmPassword ? (
              <EyeOff size={20} color="#666" />
            ) : (
              <Eye size={20} color="#666" />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.submitButton, loading && styles.submitButtonDisabled]}   
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#19034d" size="large" />
        ) : (
          <Text style={styles.submitButtonText}>Complete Setup</Text>
        )}
      </TouchableOpacity>

      <Modal transparent visible={showModal} animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <CheckCircle size={64} color="#05f51d" />
            <Text style={styles.modalTitle}>Account Activated!</Text>
            <Text style={styles.modalMsg}>
              Your password has been set successfully. Your account is now active and ready to use.
            </Text>

            <TouchableOpacity
              style={styles.okButton}
              onPress={() => {
                setShowModal(false);
                router.replace('/dashboard');
              }}
            >
              <Text style={styles.okText}>Go to Dashboard</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  header: {
    marginBottom: 48,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#19034d',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 16,
  },
  userInfo: {
    fontSize: 14,
    color: '#05f51d',
    fontWeight: '500',
  },
  form: {
    flex: 1,
    gap: 20,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: '#e5e5e5',
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: '#333',
  },
  submitButton: {
    backgroundColor: '#05f51d',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#19034d',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 30,
    alignItems: 'center',
    width: '80%',
    elevation: 10,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#19034d',
    marginTop: 16,
  },
  modalMsg: {
    color: '#666',
    fontSize: 14,
    textAlign: 'center',
    marginVertical: 10,
    lineHeight: 20,
  },
  okButton: {
    backgroundColor: '#05f51d',
    borderRadius: 10,
    marginTop: 16,
    paddingVertical: 10,
    paddingHorizontal: 40,
  },
  okText: {
    color: '#19034d',
    fontWeight: '700',
    fontSize: 16,
  },
});
