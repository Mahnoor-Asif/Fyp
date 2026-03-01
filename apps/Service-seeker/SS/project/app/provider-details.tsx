import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Modal,
  TextInput,
  Linking,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Star,
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  X,
  CheckCircle,
  Navigation,
} from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';

const jobStatuses = [
  { key: 'accepted', label: 'Accepted', completed: true },
  { key: 'arriving', label: 'Arriving', completed: false },
  { key: 'arrived', label: 'Arrived', completed: false },
  { key: 'started', label: 'Started', completed: false },
  { key: 'completed', label: 'Completed', completed: false },
];

const cancelReasons = [
  'Change of plan',
  'Found another provider',
  'Provider is late',
  'Wrong location',
  'Emergency came up',
  'Price too high',
  'Other',
];

export default function ProviderDetailsScreen() {
  const router = useRouter();
  const { provider, bookingData, category } = useLocalSearchParams();

  const [currentStatus, setCurrentStatus] = useState('accepted');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedCancelReasons, setSelectedCancelReasons] = useState<string[]>([]);
  const [showChatModal, setShowChatModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showCancellationSuccessModal, setShowCancellationSuccessModal] = useState(false);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');

  const providerData = JSON.parse(provider as string);
  const booking = bookingData ? JSON.parse(bookingData as string) : null;

  const progressWidth = useSharedValue(20);
  const animatedProgressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  useEffect(() => {
    const statusTimers = [
      setTimeout(() => {
        setCurrentStatus('arriving');
        progressWidth.value = withTiming(40);
      }, 5000),
      setTimeout(() => {
        setCurrentStatus('arrived');
        progressWidth.value = withTiming(60);
      }, 15000),
      setTimeout(() => {
        setCurrentStatus('started');
        progressWidth.value = withTiming(80);
      }, 25000),
      setTimeout(() => {
        setCurrentStatus('completed');
        progressWidth.value = withTiming(100);
        setTimeout(() => {
          setShowPaymentModal(true);
        }, 1000);
      }, 45000),
    ];

    return () => {
      statusTimers.forEach(timer => clearTimeout(timer));
    };
  }, []);

  const getStatusIndex = () => jobStatuses.findIndex(s => s.key === currentStatus);

  const toggleCancelReason = (reason: string) => {
    setSelectedCancelReasons(prev =>
      prev.includes(reason) ? [] : [reason]
    );
  };

  const handleCancelConfirm = () => {
    if (selectedCancelReasons.length === 0) {
      Alert.alert('Error', 'Please select at least one reason');
      return;
    }
    
    setShowCancelModal(false);
    setShowCancellationSuccessModal(true);
    Alert.alert('Your Booking has been cancelled');
    router.replace('/(tabs)');
  };

  const handlePaymentComplete = () => {
    setShowPaymentModal(false);
    setShowRatingModal(true);
  };

  const handleRatingSubmit = () => {
    if (rating === 0) {
      Alert.alert('Error', 'Please provide a rating');
      return;
    }
    
    setShowRatingModal(false);
    Alert.alert('Success', 'Thank you for your review!');
    router.replace('/(tabs)');
  };

  const handleSkipRating = () => {
    setShowRatingModal(false);
    router.replace('/(tabs)');
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        size={12}
        color={index < Math.floor(rating) ? '#f59e0b' : '#e5e5e5'}
        fill={index < Math.floor(rating) ? '#f59e0b' : 'transparent'}
      />
    ));
  };

  const renderProgressBar = () => (
    <View style={styles.progressSection}>
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <Animated.View style={[styles.progressFill, animatedProgressStyle]} />
        </View>
        <View style={styles.statusSteps}>
          {jobStatuses.map((status, idx) => {
            const isCompleted = idx <= getStatusIndex();
            const isCurrent = status.key === currentStatus;
            return (
              <View key={status.key} style={styles.statusStep}>
                <View
                  style={[
                    styles.statusDot,
                    isCompleted && styles.completedDot,
                    isCurrent && styles.currentDot,
                  ]}
                >
                  {isCompleted && <CheckCircle size={12} color="#fff" />}
                </View>
                <Text
                  style={[
                    styles.statusLabel,
                    isCompleted && styles.completedLabel,
                    isCurrent && styles.currentLabel,
                  ]}
                >
                  {status.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );

  const renderCancelModal = () => (
    <Modal visible={showCancelModal} transparent animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Cancel Booking</Text>
            <TouchableOpacity onPress={() => setShowCancelModal(false)}>
              <X size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <Text style={styles.modalSubtitle}>Please select reason(s) for cancellation:</Text>
          <ScrollView style={styles.reasonsList}>
            {cancelReasons.map((reason, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  styles.reasonItem,
                  selectedCancelReasons.includes(reason) && styles.selectedReason,
                ]}
                onPress={() => toggleCancelReason(reason)}
              >
                <Text
                  style={[
                    styles.reasonText,
                    selectedCancelReasons.includes(reason) && styles.selectedReasonText,
                  ]}
                >
                  {reason}
                </Text>
                {selectedCancelReasons.includes(reason) && <CheckCircle size={16} color="#05f51d" />}
              </TouchableOpacity>
            ))}
          </ScrollView>
          <TouchableOpacity style={styles.confirmCancelButton} onPress={handleCancelConfirm}>
            <Text style={styles.confirmCancelText}>Confirm Cancellation</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const renderPaymentModal = () => (
    <Modal visible={showPaymentModal} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Job Completed</Text>
          </View>
          <Text style={styles.modalSubtitle}>Service has been completed successfully</Text>
          <View style={styles.paymentDetails}>
            <Text style={styles.paymentLabel}>Total Amount</Text>
            <Text style={styles.paymentAmount}>PKR {providerData.visitingCharge || booking?.amount || 0}</Text>
          </View>
          <TouchableOpacity style={styles.payButton} onPress={handlePaymentComplete}>
            <Text style={styles.payButtonText}>Confirm Payment</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const renderRatingModal = () => (
    <Modal visible={showRatingModal} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Rate Your Experience</Text>
            <TouchableOpacity onPress={handleSkipRating}>
              <X size={24} color="#666" />
            </TouchableOpacity>
          </View>
          <View style={styles.ratingSection}>
            <Image 
              source={{ uri: providerData.avatar || providerData.profilePhoto || 'https://via.placeholder.com/80' }} 
              style={styles.ratingProviderPhoto} 
            />
            <Text style={styles.ratingProviderName}>{providerData.name}</Text>
            <View style={styles.starRating}>
              {Array.from({ length: 5 }, (_, idx) => (
                <TouchableOpacity key={idx} onPress={() => setRating(idx + 1)}>
                  <Star
                    size={32}
                    color={idx < rating ? '#f59e0b' : '#e5e5e5'}
                    fill={idx < rating ? '#f59e0b' : 'transparent'}
                  />
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.reviewInput}
              placeholder="Write your review (optional)"
              value={review}
              onChangeText={setReview}
              multiline
              numberOfLines={3}
              placeholderTextColor="#999"
            />
          </View>
          <View style={styles.ratingButtonsContainer}>
            <TouchableOpacity style={styles.submitRatingButton} onPress={handleRatingSubmit}>
              <Text style={styles.submitRatingText}>Submit Review</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Service Booking</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {renderProgressBar()}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Service Provider</Text>
          <View style={styles.providerDetailsCard}>
            <View style={styles.providerHeader}>
              <Image 
                source={{ uri: providerData.avatar || providerData.profilePhoto || 'https://via.placeholder.com/60' }} 
                style={styles.providerPhoto} 
              />
              <View style={styles.providerInfo}>
                <Text style={styles.providerName}>{providerData.name}</Text>
                <View style={styles.ratingContainer}>
                  {renderStars(providerData.rating || 4.5)}
                  <Text style={styles.ratingText}>({providerData.reviews || 0} reviews)</Text>
                </View>
                <Text style={styles.VisitCharge}>Visit Charges: PKR {providerData.visitingCharge || booking?.amount || 0}</Text>
              </View>
            </View>
            <View style={styles.providerDetails}>
              <View style={styles.detailRow}>
                <MapPin size={16} color="#666" />
                <Text style={styles.detailText}>{providerData.location || 'Location not available'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Clock size={16} color="#666" />
                <Text style={styles.detailText}>Experience: {providerData.experience || 'Not specified'}</Text>
              </View>
            </View>
            <View style={styles.contactButtons}>
              <TouchableOpacity 
                style={styles.contactButton}
                onPress={() => {
                  if (providerData.phone) {
                    Linking.openURL(`tel:${providerData.phone}`);
                  } else {
                    Alert.alert('Contact Information', 'Phone number not available');
                  }
                }}
              >
                <Phone size={20} color="#05f51d" />
                <Text style={styles.contactButtonText}>Call</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.contactButton}>
                <MessageCircle size={20} color="#05f51d" />
                <Text style={styles.contactButtonText}>Chat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Service Details</Text>
          <View style={styles.serviceDetailsCard}>
            <View style={styles.categorySection}>
              <Text style={styles.serviceCategory}>{category || providerData.category || 'Service'}</Text>
              <Text style={styles.serviceDescription}>
                {providerData.availability || 'Available'}
              </Text>
            </View>
            <View style={styles.bookingDetails}>
              <View style={styles.detailRow}>
                <Star size={16} color="#f59e0b" />
                <Text style={styles.detailText}>
                  Rating: {providerData.rating || 4.5}/5
                </Text>
              </View>
              <View style={styles.detailRow}>
                <CheckCircle size={16} color="#05f51d" />
                <Text style={styles.detailText}>
                  Verified Provider
                </Text>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      {currentStatus !== 'completed' && (
        <View style={styles.bottomSection}>
          <TouchableOpacity 
            style={styles.confirmButton}
            onPress={() => {
              // Simulate job confirmation
              setCurrentStatus('arriving');
              progressWidth.value = withTiming(40);
            }}
          >
            <Text style={styles.confirmButtonText}>Confirm Booking</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={() => setShowCancelModal(true)}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      )}

      {renderCancelModal()}
      {renderPaymentModal()}
      {renderRatingModal()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 16,
    backgroundColor: '#19034d',
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#19034d',
    marginBottom: 16,
  },
  progressSection: {
    marginBottom: 32,
    marginTop: 16,
  },
  progressContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 20,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#e5e5e5',
    borderRadius: 3,
    marginBottom: 20,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#05f51d',
    borderRadius: 3,
  },
  statusSteps: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statusStep: {
    alignItems: 'center',
    flex: 1,
  },
  statusDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#e5e5e5',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  completedDot: {
    backgroundColor: '#05f51d',
  },
  currentDot: {
    backgroundColor: '#05f51d',
    borderWidth: 3,
    borderColor: '#f0fff1',
  },
  statusLabel: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
  },
  completedLabel: {
    color: '#05f51d',
    fontWeight: '600',
  },
  currentLabel: {
    color: '#05f51d',
    fontWeight: '600',
  },
  providerDetailsCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 20,
  },
  providerHeader: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  providerPhoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 16,
  },
  providerInfo: {
    flex: 1,
    gap: 4,
  },
  providerName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#19034d',
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ratingText: {
    fontSize: 12,
    color: '#666',
  },
  VisitCharge: {
    fontSize: 14,
    fontWeight: '600',
    color: '#05f51d',
  },
  providerDetails: {
    gap: 8,
    marginBottom: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 14,
    color: '#333',
  },
  contactButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  contactButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#05f51d',
  },
  contactButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#05f51d',
  },
  serviceDetailsCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 20,
  },
  categorySection: {
    marginBottom: 16,
  },
  serviceCategory: {
    fontSize: 16,
    fontWeight: '600',
    color: '#19034d',
    marginBottom: 8,
  },
  serviceDescription: {
    fontSize: 14,
    color: '#666',
  },
  bookingDetails: {
    gap: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e5e5',
  },
  bottomSection: {
    paddingHorizontal: 24,
    paddingBottom: 32,
    paddingTop: 16,
    gap: 12,
  },
  confirmButton: {
    backgroundColor: '#05f51d',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#19034d',
  },
  cancelButton: {
    backgroundColor: '#fee2e2',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dc2626',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#dc2626',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    width: '90%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#19034d',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  reasonsList: {
    maxHeight: 300,
    marginBottom: 20,
  },
  reasonItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  selectedReason: {
    backgroundColor: '#f0fff1',
    borderColor: '#05f51d',
  },
  reasonText: {
    fontSize: 14,
    color: '#333',
  },
  selectedReasonText: {
    color: '#05f51d',
    fontWeight: '600',
  },
  confirmCancelButton: {
    backgroundColor: '#dc2626',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  paymentDetails: {
    alignItems: 'center',
    marginVertical: 24,
  },
  paymentLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  paymentAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#05f51d',
  },
  payButton: {
    backgroundColor: '#05f51d',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  payButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#19034d',
  },
  ratingSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  ratingProviderPhoto: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: 16,
  },
  ratingProviderName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#19034d',
    marginBottom: 16,
  },
  starRating: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  reviewInput: {
    width: '100%',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    color: '#333',
    textAlignVertical: 'top',
    minHeight: 80,
  },
  ratingButtonsContainer: {
    width: '100%',
  },
  submitRatingButton: {
    backgroundColor: '#05f51d',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  submitRatingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#19034d',
  },
});
