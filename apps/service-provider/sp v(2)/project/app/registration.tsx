import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, ScrollView, 
  Image, Alert, StyleSheet, Platform, ActivityIndicator 
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import { Camera, Upload, ArrowLeft, CheckCircle2 } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// 🔄 Async function to sync provider data to admin panel with retry
const syncProviderToAdmin = async (formData: any, providerId: string) => {
  const maxRetries = 3;
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      attempt++;
      console.log(`🔄 [Attempt ${attempt}/${maxRetries}] Syncing provider to admin panel...`);
      console.log('📦 Sync payload:', {
        name: formData.name,
        email: formData.email,
        contactNumber: formData.contactNumber,
        cnicNumber: formData.cnicNumber,
        profilePhotoSize: formData.profilePhoto?.length || 0,
        cnicFrontSize: formData.cnicFront?.length || 0,
        cnicBackSize: formData.cnicBack?.length || 0,
        status: 'pending'
      });
      
      const syncPayload = {
        name: formData.name,
        email: formData.email,
        contactNumber: formData.contactNumber,
        cnicNumber: formData.cnicNumber,
        profilePhoto: formData.profilePhoto,
        cnicFront: formData.cnicFront,
        cnicBack: formData.cnicBack,
        criminalClearance: formData.criminalClearance,
        status: 'pending' // New providers start as pending
      };

      console.log('🌐 Sending to http://localhost:5001/api/admin/add-provider');
      
      const response = await axios.post(
        'http://localhost:5001/api/admin/add-provider',
        syncPayload,
        { 
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000 
        }
      );

      if (response.data?.success) {
        console.log('✅ Provider synced to admin panel successfully!');
        console.log('📋 Admin provider ID:', response.data.providerId);
        console.log('💾 Admin message:', response.data.message);
        
        // Save admin sync status
        await AsyncStorage.setItem('adminSyncComplete', 'true');
        await AsyncStorage.setItem('adminProviderId', response.data.providerId || '');
        return; // Success - exit retry loop
      } else {
        throw new Error(response.data?.message || 'Sync failed');
      }
    } catch (error: any) {
      console.warn(`⚠️ [Attempt ${attempt}] Admin sync error:`, error.message);
      console.warn('Full error:', error.response?.data || error);
      
      // If this was the last attempt, log final failure
      if (attempt >= maxRetries) {
        console.error('❌ Final sync attempt failed. Will retry on next app launch.');
        // Optionally queue for retry later
        await AsyncStorage.setItem('pendingSyncData', JSON.stringify(formData));
      } else {
        // Wait before retrying (exponential backoff: 1s, 2s, 4s)
        const waitTime = Math.pow(2, attempt - 1) * 1000;
        console.log(`⏳ Retrying in ${waitTime}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
  }
};

export default function Registration() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    profilePhoto: '', name: '', email: '', contactNumber: '', cnicNumber: '',
    cnicFront: '', cnicBack: '', criminalClearance: ''
  });

  // Request permissions on mount
  useEffect(() => {
    (async () => {
      if (Platform.OS !== 'web') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') Alert.alert('Permission required', 'Camera roll access needed.');
      }
    })();
  }, []);

  // Convert file URI to base64 string
  const convertImageToBase64 = async (uri: string): Promise<string> => {
    try {
      // For React Native/Expo, use FileSystem to read local files
      if (uri.startsWith('file://')) {
        const base64 = await FileSystem.readAsStringAsync(uri, {
          encoding: 'base64',
        });
        return `data:image/jpeg;base64,${base64}`;
      }

      // For web/other cases, use fetch + blob conversion
      if (uri.startsWith('blob:') || uri.startsWith('http')) {
        const response = await fetch(uri);
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result);
          };
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }

      // If it's already a data URL, return as-is
      if (uri.startsWith('data:')) {
        return uri;
      }

      // Last resort: try FileSystem
      const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: 'base64',
      });
      return `data:image/jpeg;base64,${base64}`;
    } catch (error) {
      console.error('Error converting image to base64:', error);
      throw error;
    }
  };

  const pickImage = async (field: string) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: field === 'profilePhoto' ? [1, 1] : [4, 3],
        quality: 0.5,
      });

      if (!result.canceled && result.assets.length > 0) {
        const base64String = await convertImageToBase64(result.assets[0].uri);
        setFormData({ ...formData, [field]: base64String });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image.');
    }
  };

  const handleNext = async () => {
    const { profilePhoto, name, email, contactNumber, cnicNumber, cnicFront, cnicBack } = formData;

    // Validation
    if (!profilePhoto || !name || !email || !contactNumber || !cnicNumber || !cnicFront || !cnicBack) {
      Alert.alert('Missing Information', 'Please fill all required fields and upload images.');
      return;
    }

    setLoading(true);

    try {
      console.log('Starting registration...');

      // Create JSON payload with base64 strings
      const payload = {
        name: String(name),
        email: String(email.toLowerCase().trim()),
        password: String('DefaultPass@123'),
        contactNumber: String(contactNumber),
        cnicNumber: String(cnicNumber),
        profilePhoto: profilePhoto,
        cnicFront: cnicFront,
        cnicBack: cnicBack,
        criminalClearance: formData.criminalClearance || null
      };

      console.log('Sending registration with base64 images...');
      console.log('Payload validation:');
      console.log('- name:', payload.name, '(empty?', !payload.name, ')');
      console.log('- email:', payload.email, '(empty?', !payload.email, ')');
      console.log('- password:', payload.password, '(empty?', !payload.password, ')');
      console.log('- profilePhoto starts with data:image?', payload.profilePhoto?.startsWith('data:image'));
      console.log('- cnicFront starts with data:image?', payload.cnicFront?.startsWith('data:image'));
      console.log('- cnicBack starts with data:image?', payload.cnicBack?.startsWith('data:image'));
      console.log('- criminalClearance starts with data:image?', payload.criminalClearance?.startsWith('data:image'));
      console.log('Full payload:', JSON.stringify(payload).substring(0, 200));

      const res = await axios.post('http://localhost:5000/api/auth/signup', payload, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      console.log('Response:', res.data);

      if (res.data?.success) {
        const saved = {
          ...formData,
          email: formData.email.toLowerCase().trim(),
          providerId: res.data.providerId || null
        };

        await AsyncStorage.setItem('registrationData', JSON.stringify(saved));
        await AsyncStorage.setItem('registrationPassword', 'DefaultPass@123');

        console.log('✅ Registration successful!');
        console.log('📤 Initiating async sync to admin panel...');
        console.log('🔹 Provider data to sync:', {
          name: saved.name,
          email: saved.email,
          providerId: saved.providerId
        });
        
        // Sync to admin panel asynchronously (don't block user navigation)
        console.log('⏳ Calling syncProviderToAdmin...');
        syncProviderToAdmin(saved, res.data.providerId);
        console.log('📨 Sync function called (async - not awaited)');

        setLoading(false);

        // Show success message and navigate
        Alert.alert('Success', 'Profile created successfully!', [
          {
            text: 'OK',
            onPress: () => {
              console.log('Navigating now...');
              router.replace('/skills-selection');
            }
          }
        ], { cancelable: false });

        // Fallback navigation in case Alert doesn't work in web
        setTimeout(() => {
          console.log('Fallback navigation triggered');
          router.replace('/skills-selection');
        }, 1500);
      } else {
        throw new Error(res.data?.message || 'Registration failed');
      }
    } catch (err: any) {
      console.error('Registration error:', err.message);
    }
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={24} color="#19034d" />
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.title}>Provider Registration</Text>
        <Text style={styles.subtitle}>Complete your profile to get started</Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Profile Photo Upload */}
        <TouchableOpacity style={styles.photoUpload} onPress={() => pickImage('profilePhoto')}>
          {formData.profilePhoto ? (
            <Image source={{ uri: formData.profilePhoto }} style={styles.photoPreview} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Camera size={32} color="#666" />
              <Text style={styles.photoUploadText}>Upload Photo</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Form Inputs */}
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} placeholder="John Doe" onChangeText={t => setFormData({ ...formData, name: t })} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email Address *</Text>
          <TextInput style={styles.input} placeholder="email@example.com" keyboardType="email-address" autoCapitalize="none" onChangeText={t => setFormData({ ...formData, email: t })} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Contact Number *</Text>
          <TextInput style={styles.input} placeholder="03XXXXXXXXX" keyboardType="phone-pad" onChangeText={t => setFormData({ ...formData, contactNumber: t })} />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>CNIC Number *</Text>
          <TextInput style={styles.input} placeholder="42XXXXXXXXXXX" keyboardType="numeric" onChangeText={t => setFormData({ ...formData, cnicNumber: t })} />
        </View>

        <Text style={styles.sectionTitle}>Required Documents</Text>

        {/* Document Buttons */}
        {['cnicFront', 'cnicBack', 'criminalClearance'].map((f) => (
          <TouchableOpacity 
            key={f} 
            style={[styles.uploadButton, formData[f as keyof typeof formData] && styles.uploadButtonActive]}
            onPress={() => pickImage(f)}
          >
            <View style={styles.uploadButtonLeft}>
              <Upload size={18} color={formData[f as keyof typeof formData] ? "#05f51d" : "#19034d"} />
              <Text style={[styles.uploadButtonText, formData[f as keyof typeof formData] && styles.uploadButtonTextActive]}>
                {f === 'cnicFront' ? 'CNIC Front Side' : f === 'cnicBack' ? 'CNIC Back Side' : 'Criminal Clearance (Opt)'}
              </Text>
            </View>
            {formData[f as keyof typeof formData] && <CheckCircle2 size={18} color="#05f51d" />}
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.nextButton, loading && styles.nextButtonDisabled]} 
          onPress={handleNext} 
          disabled={loading}
          activeOpacity={loading ? 1 : 0.7}
        >
          {loading ? (
            <>
              <ActivityIndicator color="#19034d" />
              <Text style={[styles.nextButtonText, { marginTop: 8 }]}>Processing...</Text>
            </>
          ) : (
            <Text style={styles.nextButtonText}>Create Account & Next</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 24, paddingTop: 50 },
  backButton: { width: 40, height: 40, justifyContent: 'center', marginBottom: 10 },
  header: { marginBottom: 25 },
  title: { fontSize: 26, fontWeight: '800', color: '#19034d' },
  subtitle: { fontSize: 15, color: '#666', marginTop: 4 },
  scrollView: { flex: 1 },
  photoUpload: { width: 110, height: 110, borderRadius: 55, backgroundColor: '#f7f7f7', justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 25, overflow: 'hidden', borderWidth: 1, borderColor: '#eee' },
  photoPlaceholder: { alignItems: 'center' },
  photoPreview: { width: '100%', height: '100%' },
  photoUploadText: { fontSize: 11, color: '#888', marginTop: 4, fontWeight: '600' },
  inputGroup: { marginBottom: 18 },
  label: { fontSize: 13, fontWeight: '700', color: '#19034d', marginBottom: 6, marginLeft: 2 },
  input: { backgroundColor: '#f9f9f9', borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, borderWidth: 1, borderColor: '#efefef' },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#19034d', marginTop: 10, marginBottom: 15 },
  uploadButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: '#19034d', borderRadius: 10, paddingVertical: 14, paddingHorizontal: 16, marginBottom: 12, borderStyle: 'dashed' },
  uploadButtonActive: { borderColor: '#05f51d', backgroundColor: '#f0fff4', borderStyle: 'solid' },
  uploadButtonLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  uploadButtonText: { fontSize: 14, color: '#19034d', fontWeight: '600' },
  uploadButtonTextActive: { color: '#2d6a4f' },
  footer: { paddingVertical: 20, backgroundColor: '#fff' },
  nextButton: { backgroundColor: '#05f51d', paddingVertical: 16, borderRadius: 14, alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  nextButtonDisabled: { backgroundColor: '#ccc', opacity: 0.6 },
  nextButtonText: { fontSize: 17, fontWeight: '800', color: '#19034d' },
});