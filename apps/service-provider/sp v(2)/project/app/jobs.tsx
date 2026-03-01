import React, { useState, useEffect, useRef } from 'react';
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
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import {
  ArrowLeft,
  Star,
  Phone,
  MessageCircle,
  MapPin,
  Clock,
  X,
  CircleCheck as CheckCircle,
  RefreshCw,
  Bell,
} from 'lucide-react-native';

interface Job {
  id: string;
  category: string;
  subcategory: string;
  description: string;
  location: string;
  customerName: string;
  customerEmail?: string;
  customerPhone?: string;
  customerCity?: string;
  price: number;
  photos: string[];
  bookingType?: string;
  scheduledDate?: string;
  scheduledTime?: string;
}

const cancelReasons = [
  'Change of plan',
  'Found another provider',
  'Provider is late',
  'Wrong location',
  'Emergency came up',
  'Price too high',
  'Other',
];

export default function JobsScreen() {
  const router = useRouter();
  const [incomingJobs, setIncomingJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [selectedCancelReason, setSelectedCancelReason] = useState<string | null>(null);
  const focusCheckRef = useRef<NodeJS.Timeout | null>(null);

  const fetchJobs = async () => {
    try {
      console.log(' Fetching jobs from: http://192.168.18.20:5004/api/jobs');

      const response = await fetch('http://192.168.18.20:5004/api/jobs');
      const data = await response.json();
      console.log(' Total jobs fetched:', data.data?.length || 0);

      let jobsArray = [];
      if (data.data && Array.isArray(data.data)) {
        jobsArray = data.data;
      } else if (Array.isArray(data)) {
        jobsArray = data;
      }

      if (jobsArray.length > 0) {
        const formattedJobs = jobsArray.map((job: any) => ({
          id: job._id || job.id,
          category: job.category || '',
          subcategory: job.subcategory || '',
          description: job.description || '',
          location: job.location || job.address || '',
          customerName: job.customerName || job.name || '',
          customerEmail: job.customerEmail || job.email || '',
          customerPhone: job.customerPhone || job.phone || '',
          customerCity: job.customerCity || '',
          price: job.price || job.amount || 0,
          bookingType: job.bookingType || 'now',
          scheduledDate: job.scheduledDate || job.scheduleDate || '',
          scheduledTime: job.scheduledTime || job.scheduleTime || '',
          photos: job.photos || [],
        }));
        console.log(' Jobs loaded:', formattedJobs.length);
        setIncomingJobs(formattedJobs);
        setError(null);
      } else {
        setIncomingJobs([]);
        setError(null);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error fetching jobs:', error);
      setError('Failed to load jobs');
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;
    fetchJobs();

    const interval = setInterval(() => {
      if (isMounted) {
        fetchJobs();
      }
    }, 10000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      if (focusCheckRef.current) {
        clearTimeout(focusCheckRef.current);
      }
      
      focusCheckRef.current = setTimeout(() => {
        fetchJobs();
      }, 500);
      
      return () => {
        if (focusCheckRef.current) {
          clearTimeout(focusCheckRef.current);
        }
      };
    }, [])
  );

  const acceptJob = async (job: Job) => {
    try {
      const response = await fetch(http://192.168.18.20:5004/api/jobs//respond, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          providerId: 'provider-' + Date.now(),
          providerName: 'Service Provider',
          providerPhone: '+92 300 1234567',
          providerRating: 5,
          proposedPrice: job.price,
          action: 'accepted',
        }),
      });

      if (response.ok) {
        setIncomingJobs(prev => prev.filter(j => j.id !== job.id));

        Alert.alert('Job Accepted! ', You accepted: , [
          {
            text: 'View Job Details',
            onPress: () => {
              router.push({
                pathname: '/job-tracking',
                params: {
                  provider: JSON.stringify({
                    name: job.customerName,
                    photo: 'https://via.placeholder.com/150',
                    rating: 4.5,
                    reviews: 120,
                  }),
                  categories: JSON.stringify([{ name: job.category }]),
                  subcategories: JSON.stringify([{ name: job.subcategory, category: job.category }]),
                  bookingType: job.bookingType || 'now',
                  amount: job.price,
                  description: job.description,
                  scheduleDate: job.scheduledDate || '',
                  scheduleTime: job.scheduledTime || '',
                },
              });
            },
          },
        ]);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to accept job');
    }
  };

  const handleCancelConfirm = () => {
    if (!selectedCancelReason) {
      Alert.alert('Error', 'Please select a reason');
      return;
    }

    setShowCancelModal(false);
    Alert.alert('Job Rejected', Reason: );
    setIncomingJobs((prev) => prev.filter((j) => j.id !== selectedJob?.id));
    setSelectedCancelReason(null);
    setSelectedJob(null);
  };

  const renderJobs = () => {
    if (loading) {
      return <ActivityIndicator size="large" color="#19034d" style={{ marginTop: 50 }} />;
    }

    if (incomingJobs.length === 0) {
      return (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No incoming jobs</Text>
          <Text style={styles.emptySubtitle}>Waiting for new job requests...</Text>
        </View>
      );
    }

    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        {incomingJobs.map((job) => (
          <View key={job.id} style={styles.jobCard}>
            <View style={styles.jobCardHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.jobSubcategory}>{job.subcategory || 'Service'}</Text>
                <Text style={styles.jobCategory}>{job.category || 'General'}</Text>
              </View>
              <View style={styles.priceContainer}>
                <Text style={styles.priceLabel}>PKR</Text>
                <Text style={styles.jobPrice}>{job.price || 0}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.customerSection}>
              <Text style={styles.sectionLabel}>Customer Details</Text>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Name:</Text>
                <Text style={styles.infoValue}>{job.customerName || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email:</Text>
                <Text style={styles.infoValue}>{job.customerEmail || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone:</Text>
                <Text style={styles.infoValue}>{job.customerPhone || 'N/A'}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Location:</Text>
                <Text style={styles.infoValue}>{job.location || 'N/A'}</Text>
              </View>
            </View>

            <View style={styles.descriptionBox}>
              <Text style={styles.descriptionLabel}>Job Description</Text>
              <Text style={styles.jobDescription}>{job.description}</Text>
            </View>

            {job.bookingType === 'scheduled' ? (
              <View style={styles.scheduledInfo}>
                <Clock size={16} color="#92400e" />
                <Text style={styles.scheduledLabel}>
                  {job.scheduledDate} at {job.scheduledTime}
                </Text>
              </View>
            ) : (
              <View style={styles.asapInfo}>
                <Text style={styles.asapText}> ASAP - Immediate Service</Text>
              </View>
            )}

            <View style={styles.jobActions}>
              <TouchableOpacity
                style={[styles.jobButton, { backgroundColor: '#3b82f6' }]}
                onPress={() => acceptJob(job)}
              >
                <Text style={styles.jobButtonText}> Accept</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.jobButton, { backgroundColor: '#ef4444' }]}
                onPress={() => {
                  setSelectedJob(job);
                  setShowCancelModal(true);
                }}
              >
                <Text style={styles.jobButtonText}> Reject</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
        <View style={{ height: 20 }} />
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerIcon}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.title}>Incoming Jobs</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={() => fetchJobs()} style={styles.headerIcon}>
            <RefreshCw size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.push('/notifications')} style={styles.headerIcon}>
            <Bell size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.content}>
        {renderJobs()}
      </View>

      <Modal visible={showCancelModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reject Job</Text>
              <TouchableOpacity onPress={() => setShowCancelModal(false)}>
                <X size={24} color="#666" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSubtitle}>Select reason for rejection:</Text>
            <ScrollView style={styles.reasonsList}>
              {cancelReasons.map((reason, i) => (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.reasonItem,
                    selectedCancelReason === reason && styles.selectedReason,
                  ]}
                  onPress={() => setSelectedCancelReason(reason)}
                >
                  <Text
                    style={[
                      styles.reasonText,
                      selectedCancelReason === reason && styles.selectedReasonText,
                    ]}
                  >
                    {reason}
                  </Text>
                  {selectedCancelReason === reason && <CheckCircle size={16} color="#3b82f6" />}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity style={styles.confirmCancelButton} onPress={handleCancelConfirm}>
              <Text style={styles.confirmCancelText}>Confirm Rejection</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#19034d',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerIcon: { marginTop: 0 },
  title: { color: '#fff', fontSize: 20, fontWeight: '700' },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },

  jobCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6',
  },

  jobCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },

  jobSubcategory: {
    fontSize: 16,
    fontWeight: '600',
    color: '#19034d',
    marginBottom: 4,
  },

  jobCategory: {
    fontSize: 12,
    color: '#3b82f6',
    fontWeight: '500',
  },

  priceContainer: { alignItems: 'flex-end' },
  priceLabel: { fontSize: 10, color: '#666' },
  jobPrice: { fontSize: 18, fontWeight: '700', color: '#3b82f6' },

  divider: { height: 1, backgroundColor: '#e5e7eb', marginVertical: 12 },

  customerSection: { marginBottom: 12 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: '#6b7280', marginBottom: 8 },

  infoRow: { flexDirection: 'row', marginBottom: 6 },
  infoLabel: { fontSize: 12, color: '#6b7280', fontWeight: '500', width: 60 },
  infoValue: { fontSize: 12, color: '#333', flex: 1 },

  descriptionBox: { backgroundColor: '#fff', padding: 10, borderRadius: 8, marginVertical: 8 },
  descriptionLabel: { fontSize: 12, fontWeight: '600', color: '#6b7280', marginBottom: 4 },
  jobDescription: { fontSize: 13, color: '#333', lineHeight: 18 },

  scheduledInfo: { flexDirection: 'row', backgroundColor: '#fef3c7', padding: 10, borderRadius: 8, marginVertical: 8, alignItems: 'center', gap: 8 },
  scheduledLabel: { fontSize: 12, fontWeight: '700', color: '#92400e' },

  asapInfo: { backgroundColor: '#dcfce7', padding: 10, borderRadius: 8, marginVertical: 8 },
  asapText: { fontSize: 12, fontWeight: '700', color: '#1e40af' },

  jobActions: { flexDirection: 'row', gap: 12, marginTop: 12 },
  jobButton: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  jobButtonText: { fontSize: 14, fontWeight: '600', color: '#fff' },

  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyTitle: { fontSize: 18, fontWeight: '600', color: '#19034d', marginBottom: 8 },
  emptySubtitle: { fontSize: 14, color: '#6b7280' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#fff', borderRadius: 20, padding: 24, width: '90%', maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#19034d' },
  modalSubtitle: { fontSize: 14, color: '#666', marginBottom: 16 },
  reasonsList: { maxHeight: 300, marginBottom: 20 },
  reasonItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, backgroundColor: '#f8f9fa', borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: 'transparent' },
  selectedReason: { backgroundColor: '#eff6ff', borderColor: '#60a5fa' },
  reasonText: { fontSize: 14, color: '#333' },
  selectedReasonText: { color: '#3b82f6', fontWeight: '600' },
  confirmCancelButton: { backgroundColor: '#dc2626', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  confirmCancelText: { fontSize: 16, fontWeight: '600', color: '#fff' },
});