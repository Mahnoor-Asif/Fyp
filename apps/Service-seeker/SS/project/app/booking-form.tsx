import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Alert, Modal, Image
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ArrowLeft, User, Mail, Phone, MapPin, Calendar,
  Clock, FileText, Camera, ChevronDown
} from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';

export default function BookingFormScreen() {
  const router = useRouter();
  const { categories, subcategories } = useLocalSearchParams();

  // User data from storage
  const [userData, setUserData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    city: '',
  });

  const [bookingType, setBookingType] = useState<'now' | 'schedule'>('now');
  const [amount, setAmount] = useState('500');
  const [description, setDescription] = useState('');
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isLoadingUser, setIsLoadingUser] = useState(true);

  const selectedCategories = JSON.parse(categories as string);
  const selectedServices = JSON.parse(subcategories as string);

  const timeSlots = [
    '9:00 AM','10:00 AM','11:00 AM','12:00 PM',
    '1:00 PM','2:00 PM','3:00 PM','4:00 PM',
    '5:00 PM','6:00 PM','7:00 PM','8:00 PM'
  ];

  // Fetch user data from AsyncStorage
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setIsLoadingUser(true);
        console.log('ðŸ“± Fetching user data from AsyncStorage...');
        const storedUserData = await AsyncStorage.getItem('userData');
        console.log('ðŸ“± Retrieved data:', storedUserData);

        if (storedUserData) {
          const parsedData = JSON.parse(storedUserData);
          console.log('ðŸ“± Parsed user data:', parsedData);
          setUserData(parsedData);
        } else {
          console.log('ðŸ“± No user data found in AsyncStorage');
          const allKeys = await AsyncStorage.getAllKeys();
          console.log('ðŸ“‹ All AsyncStorage keys:', allKeys);
          const storedEmail = await AsyncStorage.getItem('userEmail');
          console.log('ðŸ“§ userEmail:', storedEmail);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setIsLoadingUser(false);
      }
    };
    fetchUserData();
  }, []);

  const generateDateOptions = () => {
    const dates = [];
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const date = new Date(today);
      date.setDate(today.getDate() + i);
      dates.push({
        value: date.toISOString().split('T')[0],
        label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : date.toLocaleDateString('en-US', {
          weekday: 'short', month: 'short', day: 'numeric'
        })
      });
    }
    return dates;
  };

  // FR-6.3.2.1: Validate time is between 9 AM and 8 PM
  const validateBookingTime = (time: string): boolean => {
    if (!time) return false;
    const [hours] = time.split(':').map(Number);
    return hours >= 9 && hours <= 20; // 9 AM to 8 PM
  };

  const handleSubmit = async () => {
    // FR-6.2: Validate form
    if (!description.trim()) {
      Alert.alert('Error', 'Please provide a job description');
      return;
    }

    if (bookingType === 'schedule' && (!scheduleDate || !scheduleTime)) {
      Alert.alert('Error', 'Please select date and time for scheduled booking');
      return;
    }

    // FR-6.3.2.1: Validate scheduled date and time
    if (bookingType === 'schedule') {
      if (!validateBookingTime(scheduleTime)) {
        Alert.alert('Error', 'Service time must be between 9:00 AM and 8:00 PM');
        return;
      }
    }

    // Verify user data is loaded
    if (!userData.name || !userData.email || !userData.phone || !userData.address) {
      Alert.alert('Error', 'Please complete your profile first. Your information appears to be missing.');
      console.log('Missing user data:', userData);
      return;
    }

    // FR-6.2: Prepare complete booking data
    const bookingData = {
      // Service details (FR-6.2)
      category: selectedCategories[0]?.name || 'General',
      subcategory: typeof selectedServices[0] === 'string' ? selectedServices[0] : (selectedServices[0]?.name || 'Service'),
      description,
      photos: selectedImage ? [selectedImage] : [],
      
      // Booking type (FR-6.3)
      bookingType,
      scheduledDate: scheduleDate,
      scheduledTime: scheduleTime,
      
      // Customer information
      customerName: userData.name,
      customerEmail: userData.email,
      customerPhone: userData.phone,
      customerCity: userData.city,
      address: userData.address,
      location: userData.address,
      
      // Job status - waiting for provider to accept
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    try {
      console.log('Submitting job request to backend:', bookingData);
      
      // POST directly to backend - provider will receive this
      const response = await fetch('http://192.168.18.20:5000/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bookingData),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      const jobId = result.data?._id || result._id || result.id;
      console.log('Job created successfully with ID:', jobId);
      console.log('Full response:', JSON.stringify(result, null, 2));

      Alert.alert(
        'Booking Submitted âœ“',
        'Your service request has been sent to available providers.',
        [
          {
            text: 'OK',
            onPress: () => {
              // Navigate to provider matching screen with job ID
              router.push({
                pathname: '/provider-matching',
                params: {
                  jobId: jobId,
                  bookingData: JSON.stringify(bookingData),
                  category: selectedCategories[0]?.name || 'General'
                }
              });
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error submitting booking:', error);
      Alert.alert('Error', 'Failed to submit booking. Please try again.');
    }
  };

  const selectDate = (date: string) => {
    setScheduleDate(date);
    setShowDatePicker(false);
  };

  const selectTime = (time: string) => {
    setScheduleTime(time);
    setShowTimePicker(false);
  };

  const getSelectedDateLabel = () => {
    if (!scheduleDate) return 'Select Date';
    const dateOptions = generateDateOptions();
    const selectedOption = dateOptions.find((option: any) => option.value === scheduleDate);
    return selectedOption ? selectedOption.label : scheduleDate;
  };

  const getSelectedTimeLabel = () => scheduleTime || 'Select Time';

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert('Permission Required', 'We need access to your photos');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled) setSelectedImage(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== "granted") {
      Alert.alert('Permission Required', 'We need access to your camera');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 1,
    });
    if (!result.canceled) setSelectedImage(result.assets[0].uri);
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#19034d" />
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Book Service</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* User Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Information</Text>
          <View style={styles.infoBox}>
            <View style={styles.infoRow}>
              <View style={styles.iconContainer}>
                <User size={18} color="#fff" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Name</Text>
                <Text style={styles.infoText}>{userData.name || 'Not provided'}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <View style={styles.iconContainer}>
                <Mail size={18} color="#fff" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoText}>{userData.email || 'Not provided'}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <View style={styles.iconContainer}>
                <Phone size={18} color="#fff" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Contact</Text>
                <Text style={styles.infoText}>{userData.phone || 'Not provided'}</Text>
              </View>
            </View>
            <View style={styles.infoRow}>
              <View style={styles.iconContainer}>
                <MapPin size={18} color="#fff" />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Address</Text>
                <Text style={styles.infoText}>{userData.address || 'Not provided'}</Text>
              </View>
            </View>
            {userData.city && (
              <View style={styles.infoRow}>
                <View style={styles.iconContainer}>
                  <MapPin size={18} color="#fff" />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>City</Text>
                  <Text style={styles.infoText}>{userData.city}</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Service Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Service Details</Text>
          <View style={styles.serviceInfo}>
            {selectedCategories.map((category: any, i: number) => (
              <View key={i} style={styles.categorySection}>
                <Text style={styles.serviceCategory}>{category.name}</Text>
                {selectedServices.filter((s: any) => s.category === category.name)
                  .map((s: any, j: number) => (
                    <Text key={j} style={styles.serviceItem}>â€¢ {s.name}</Text>
                  ))}
              </View>
            ))}
          </View>
        </View>

        {/* Booking Type - FR-6.3 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Booking Type</Text>
          <View style={styles.bookingOptions}>
            <TouchableOpacity
              style={[styles.bookingOption, bookingType === 'now' && styles.selectedOption]}
              onPress={() => setBookingType('now')}
            >
              <Text style={[styles.optionText, bookingType === 'now' && styles.selectedOptionText]}>
                Real-time (Today)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.bookingOption, bookingType === 'schedule' && styles.selectedOption]}
              onPress={() => setBookingType('schedule')}
            >
              <Text style={[styles.optionText, bookingType === 'schedule' && styles.selectedOptionText]}>
                Scheduled
              </Text>
            </TouchableOpacity>
          </View>

          {bookingType === 'schedule' && (
            <View style={styles.scheduleInputs}>
              <TouchableOpacity style={styles.inputGroup} onPress={() => setShowDatePicker(true)}>
                <Calendar size={20} color="#666" />
                <Text style={[styles.input, !scheduleDate && styles.placeholderText]}>
                  {getSelectedDateLabel()}
                </Text>
                <ChevronDown size={20} color="#666" />
              </TouchableOpacity>

              <TouchableOpacity style={styles.inputGroup} onPress={() => setShowTimePicker(true)}>
                <Clock size={20} color="#666" />
                <Text style={[styles.input, !scheduleTime && styles.placeholderText]}>
                  {getSelectedTimeLabel()}
                </Text>
                <ChevronDown size={20} color="#666" />
              </TouchableOpacity>
              <Text style={styles.timeNote}>* Service available 9:00 AM to 8:00 PM</Text>
            </View>
          )}
        </View>

        {/* Job Description - FR-6.4 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Problem Description</Text>
          <View style={styles.textAreaGroup}>
            <FileText size={20} color="#666" />
            <TextInput
              style={styles.textArea}
              placeholder="Describe your service requirements..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Photo Upload - FR-6.4 */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Attach Photos (Optional)</Text>
          <Text style={styles.photoNote}>PNG/JPG formats, up to 20 MB</Text>
          <View style={{ flexDirection: "row", gap: 12 }}>
            <TouchableOpacity style={styles.photoUpload} onPress={pickImage}>
              <Camera size={24} color="#666" />
              <Text style={styles.photoUploadText}>Gallery</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.photoUpload} onPress={takePhoto}>
              <Camera size={24} color="#666" />
              <Text style={styles.photoUploadText}>Camera</Text>
            </TouchableOpacity>
          </View>
          {selectedImage && (
            <Image
              source={{ uri: selectedImage }}
              style={{ width: 120, height: 120, marginTop: 12, borderRadius: 8 }}
            />
          )}
        </View>
      </ScrollView>

      {/* Submit */}
      <View style={styles.bottomSection}>
        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit}>
          <Text style={styles.submitButtonText}>
            Submit Request to Providers
          </Text>
        </TouchableOpacity>
      </View>

      {/* Date Modal */}
      {showDatePicker && (
        <Modal visible transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Date (within 30 days)</Text>
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text style={styles.modalClose}>X</Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.optionsList}>
                {generateDateOptions().map((o, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.optionItem, scheduleDate === o.value && styles.selectedOption]}
                    onPress={() => selectDate(o.value)}
                  >
                    <Text style={[styles.optionText, scheduleDate === o.value && styles.selectedOptionText]}>
                      {o.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* Time Modal */}
      {showTimePicker && (
        <Modal visible transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Time (9 AM - 8 PM)</Text>
                <TouchableOpacity onPress={() => setShowTimePicker(false)}>
                  <Text style={styles.modalClose}>X</Text>
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.optionsList}>
                {timeSlots.map((t, i) => (
                  <TouchableOpacity
                    key={i}
                    style={[styles.optionItem, scheduleTime === t && styles.selectedOption]}
                    onPress={() => selectTime(t)}
                  >
                    <Text style={[styles.optionText, scheduleTime === t && styles.selectedOptionText]}>
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, paddingTop: 60, paddingBottom: 16, backgroundColor: '#19034d' },
  backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#fff' },
  placeholder: { width: 40 },
  content: { flex: 1, paddingHorizontal: 24 },
  section: { marginBottom: 32, marginTop: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#19034d', marginBottom: 16 },
  infoBox: { backgroundColor: '#f8f9fa', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#e5e5e5', gap: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  iconContainer: { width: 40, height: 40, borderRadius: 8, backgroundColor: '#19034d', justifyContent: 'center', alignItems: 'center' },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 12, fontWeight: '500', color: '#999', marginBottom: 2 },
  infoText: { fontSize: 16, color: '#333', fontWeight: '500' },
  serviceInfo: { backgroundColor: '#f8f9fa', padding: 16, borderRadius: 12 },
  categorySection: { marginBottom: 16 },
  serviceCategory: { fontSize: 16, fontWeight: '600', color: '#19034d', marginBottom: 8 },
  serviceItem: { fontSize: 14, color: '#666', marginBottom: 4 },
  bookingOptions: { flexDirection: 'row', gap: 12 },
  bookingOption: { flex: 1, backgroundColor: '#f8f9fa', padding: 16, borderRadius: 12, alignItems: 'center', borderWidth: 2, borderColor: 'transparent' },
  selectedOption: { backgroundColor: '#f0fff1', borderColor: '#05f51d' },
  optionText: { fontSize: 16, fontWeight: '500', color: '#333' },
  selectedOptionText: { color: '#05f51d', fontWeight: '600' },
  scheduleInputs: { marginTop: 16, gap: 12 },
  inputGroup: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', borderRadius: 12, paddingHorizontal: 16, borderWidth: 1, borderColor: '#e5e5e5', height: 56 },
  input: { flex: 1, paddingVertical: 16, fontSize: 16, color: '#333', marginLeft: 12 },
  placeholderText: { color: '#999' },
  timeNote: { fontSize: 12, color: '#666', marginTop: 8, fontStyle: 'italic' },
  textAreaGroup: { flexDirection: 'row', backgroundColor: '#f8f9fa', borderRadius: 12, padding: 16, borderWidth: 1, borderColor: '#e5e5e5', alignItems: 'flex-start' },
  textArea: { flex: 1, fontSize: 16, color: '#333', marginLeft: 12, minHeight: 80 },
  photoUpload: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8f9fa', padding: 16, borderRadius: 12, borderWidth: 2, borderColor: '#e5e5e5', borderStyle: 'dashed', flex: 1, justifyContent: 'center' },
  photoUploadText: { marginLeft: 8, fontSize: 16, color: '#666' },
  photoNote: { fontSize: 12, color: '#666', marginBottom: 12 },
  bottomSection: { paddingHorizontal: 24, paddingBottom: 32, paddingTop: 16 },
  submitButton: { backgroundColor: '#05f51d', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  submitButtonText: { fontSize: 16, fontWeight: '600', color: '#19034d' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '70%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#e5e5e5' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#19034d' },
  modalClose: { fontSize: 18, color: '#666', fontWeight: '600' },
  optionsList: { maxHeight: 300 },
  optionItem: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
});
