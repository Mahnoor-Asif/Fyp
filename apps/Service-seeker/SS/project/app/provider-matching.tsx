import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, FlatList, Image
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Star, MapPin, DollarSign, CheckCircle } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';

interface Provider {
  id: string;
  name: string;
  rating: number;
  reviews: number;
  visitingCharge: number;
  experience: string;
  availability: string;
  avatar?: string;
  category: string;
  distance?: string;
  email?: string;
  phone?: string;
  location?: string;
  providerName?: string;
}

export default function ProviderMatchingScreen() {
  const router = useRouter();
  const { bookingData, category, jobId } = useLocalSearchParams();

  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(true);
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [acceptedProvider, setAcceptedProvider] = useState<any>(null);
  const [acceptanceNotification, setAcceptanceNotification] = useState<any>(null);
  const [currentServiceProvider, setCurrentServiceProvider] = useState<any>(null);

  const booking = bookingData ? JSON.parse(bookingData as string) : null;

  // Fetch current logged-in service provider profile
  useEffect(() => {
    fetchCurrentServiceProviderProfile();
  }, []);

  const fetchCurrentServiceProviderProfile = async () => {
    try {
      console.log('Fetching current service provider registration data...');

      // Try to fetch from providers/me endpoint first
      let response = await fetch('http://192.168.18.20:5000/api/auth/providers/me', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      let providerData;
      if (!response.ok) {
        // Try alternative endpoint
        response = await fetch('http://192.168.18.20:5000/api/auth/me', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });
      }

      if (response.ok) {
        providerData = await response.json();
        console.log('✅ Provider registration data:', providerData);

        // Extract data from response (could be nested in data object or flat)
        const provData = providerData.data || providerData;

        const mappedProvider = {
          id: provData._id || provData.id,
          name: provData.name || provData.fullName || provData.businessName || 'Service Provider',
          category: provData.category || provData.serviceCategory || provData.specialization || 'Service Provider',
          rating: provData.rating || provData.averageRating || 4.5,
          phone: provData.phone || provData.phoneNumber || provData.contactNumber || '',
          email: provData.email || '',
          location: provData.location || provData.address || provData.city || '',
          city: provData.city || provData.selectedCity || '',
          country: provData.country || '',
          description: provData.description || provData.bio || '',
          avatar: provData.avatar || provData.profilePhoto || provData.photo || '',
          businessName: provData.businessName || '',
        };

        console.log('✅ Mapped provider registration data:', mappedProvider);
        setCurrentServiceProvider(mappedProvider);
      } else {
        console.log('⚠ Failed to fetch provider registration data');
      }
    } catch (error) {
      console.error('❌ Error fetching provider registration data:', error);
    }
  };

  // Poll for provider acceptance
  useEffect(() => {
    console.log('Provider-matching screen mounted with jobId:', jobId);
    if (!jobId) {
      console.log('No jobId provided, polling not started');
      return;
    }

    console.log('Starting polling for jobId:', jobId);
    const pollInterval = setInterval(async () => {
      try {
        console.log('Polling job status for:', jobId);
        const response = await fetch(`http://192.168.18.20:5000/api/jobs/${jobId}`);
        console.log('Polling response status:', response.status);
        if (response.ok) {
          const result = await response.json();
          console.log('Polling response:', JSON.stringify(result, null, 2));
          const job = result.data || result;
          console.log('Job status:', job?.status, 'MatchedProviders length:', job?.matchedProviders?.length);
          
          // Check if provider has accepted
          if (job?.status === 'matched' && job?.matchedProviders?.length > 0) {
            const acceptedProviderData = job.matchedProviders[0];
            console.log('✅ Provider accepted! Real provider data:', acceptedProviderData);

            // Map the real accepted provider data
            const realProvider: Provider = {
              id: acceptedProviderData.providerId || acceptedProviderData._id || acceptedProviderData.id,
              name: acceptedProviderData.name || acceptedProviderData.providerName || acceptedProviderData.fullName,
              email: acceptedProviderData.email,
              phone: acceptedProviderData.phone || acceptedProviderData.phoneNumber,
              location: acceptedProviderData.location || acceptedProviderData.address,
              rating: acceptedProviderData.rating || acceptedProviderData.averageRating || 4.5,
              reviews: acceptedProviderData.reviews || acceptedProviderData.totalReviews || 0,
              visitingCharge: acceptedProviderData.visitingCharge || acceptedProviderData.charge || 500,
              experience: acceptedProviderData.experience || acceptedProviderData.yearsOfExperience || '5+ years',
              availability: acceptedProviderData.availability || 'Available Now',
              category: acceptedProviderData.category || acceptedProviderData.serviceCategory || acceptedProviderData.specialization,
              avatar: acceptedProviderData.avatar || acceptedProviderData.profilePhoto,
              distance: acceptedProviderData.distance || '2 km',
            };

            console.log('✅ Real provider mapped:', realProvider);
            setAcceptedProvider(realProvider);
            setSearching(false);

            setProviders((prev) => {
              const exists = prev.some((p) => p.id === realProvider.id);
              if (!exists) {
                return [realProvider, ...prev];
              }
              return prev;
            });

            clearInterval(pollInterval);

            // Auto-navigate to job tracking after 2 seconds to let user see the acceptance
            const navigationTimer = setTimeout(() => {
              console.log('✅ Auto-navigating to job tracking...');
              router.push({
                pathname: '/job-tracking',
                params: {
                  jobId: jobId,
                  provider: JSON.stringify(realProvider),
                  providerName: realProvider.name,
                  status: 'matched',
                  bookingData: bookingData ? JSON.stringify(JSON.parse(bookingData as string)) : '{}',
                },
              });
            }, 2000);

            return () => clearTimeout(navigationTimer);
          }
        }
      } catch (error) {
        console.error('Error polling job status:', error);
      }
    }, 1000);

    return () => clearInterval(pollInterval);
  }, [jobId, router, bookingData]);

  // Fetch available service providers in the selected category
  useEffect(() => {
    fetchAvailableProviders();
  }, [category]);

  const fetchAvailableProviders = async () => {
    try {
      setLoading(true);
      console.log('Fetching REAL providers for category:', category);

      // First, fetch user's location from dashboard/profile
      let userLocation = '';
      try {
        const locationResponse = await fetch('http://192.168.18.20:5000/api/users/profile', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (locationResponse.ok) {
          const locationData = await locationResponse.json();
          userLocation = locationData.data?.location || locationData.location || locationData.data?.address || '';
          console.log('✅ User location from dashboard:', userLocation);
        }
      } catch (error) {
        console.log('Could not fetch user location:', error);
      }

      // Fetch real provider data from backend
      console.log('Fetching from: http://192.168.18.20:5000/api/auth/providers?category=' + category);
      const response = await fetch(
        `http://192.168.18.20:5000/api/auth/providers?category=${category}&limit=10`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      console.log('Response status:', response.status);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Raw response from backend:', JSON.stringify(data, null, 2));

      let providersArray: any[] = [];

      if (Array.isArray(data)) {
        providersArray = data;
      } else if (data.providers && Array.isArray(data.providers)) {
        providersArray = data.providers;
      } else if (data.data && Array.isArray(data.data)) {
        providersArray = data.data;
      } else {
        console.log('Unexpected response format:', data);
        providersArray = [];
      }

      console.log('Providers array length:', providersArray.length);

      if (providersArray.length > 0) {
        // Map real provider data
        const mappedProviders = providersArray.map((provider: any) => ({
          id: provider._id || provider.id,
          name: provider.name || provider.fullName,
          email: provider.email,
          phone: provider.phone || provider.phoneNumber,
          location: provider.location || provider.address || userLocation,
          rating: provider.rating || provider.averageRating || 4.5,
          reviews: provider.reviews || provider.totalReviews || provider.reviewCount || 0,
          visitingCharge: provider.visitingCharge || provider.charge || provider.serviceCharge || 500,
          experience: provider.experience || provider.yearsOfExperience || '5+ years',
          availability: provider.availability || provider.status || 'Available Now',
          category: provider.category || provider.serviceCategory || provider.specialization || category,
          avatar: provider.avatar || provider.profilePhoto || provider.photo,
          distance: provider.distance || '2 km',
          providerName: provider.name || provider.fullName,
        }));

        console.log('✅ Mapped REAL providers:', mappedProviders);
        setProviders(mappedProviders);
        setLoading(false);
        return;
      } else {
        console.log('⚠ No providers returned from backend');
        setProviders([]);
        setLoading(false);
        return;
      }
    } catch (error) {
      console.error('❌ Error fetching providers:', error);
      setProviders([]);
      setLoading(false);
    }
  };

  const handleSelectProvider = (providerId: string) => {
    const selectedProvider = providers.find(p => p.id === providerId);
    if (!selectedProvider) return;

    // Check if this is the accepted provider
    if (acceptedProvider && selectedProvider.id === acceptedProvider.id) {
      // Navigate to job-tracking for accepted provider
      console.log('Navigating to job-tracking - accepted provider clicked');
      router.push({
        pathname: '/job-tracking',
        params: {
          jobId: jobId,
          provider: JSON.stringify(selectedProvider),
          providerName: selectedProvider.name,
          status: 'matched',
          bookingData: JSON.stringify(booking),
        },
      });
    } else {
      // Navigate to provider details for other providers
      console.log('Navigating to provider-details');
      router.push({
        pathname: '/provider-details',
        params: {
          provider: JSON.stringify(selectedProvider),
          bookingData: JSON.stringify(booking),
          category: category,
        },
      });
    }
  };

  const handleConfirmSelection = async () => {
    if (!selectedProviderId) {
      Alert.alert('Error', 'Please select a provider');
      return;
    }

    if (!booking) {
      Alert.alert('Error', 'Booking data not found');
      return;
    }

    try {
      setSubmitting(true);
      const selectedProvider = providers.find(p => p.id === selectedProviderId);

      const jobData = {
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        customerPhone: booking.customerPhone,
        customerCity: booking.customerCity,
        address: booking.address,
        location: booking.location,

        category: booking.category,
        subcategory: booking.subcategory,
        description: booking.description,
        photos: booking.photos || [],

        bookingType: booking.bookingType,
        scheduledDate: booking.scheduledDate || null,
        scheduledTime: booking.scheduledTime || null,

        providerId: selectedProviderId,
        providerName: selectedProvider?.name,
        providerEmail: selectedProvider?.email || 'provider@example.com',
        providerPhone: selectedProvider?.phone || '',

        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      console.log('Posting job to backend:', jobData);

      const response = await fetch('http://192.168.18.20:5000/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobData),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const result = await response.json();
      console.log('Job created successfully:', result);

      Alert.alert(
        'Success',
        `Your booking has been sent to ${selectedProvider?.name}. You will be notified once they accept or reject your request.`,
        [
          {
            text: 'OK',
            onPress: () => {
              router.push({
                pathname: '/job-tracking',
                params: {
                  jobId: result._id,
                  status: 'pending',
                  providerName: selectedProvider?.name,
                }
              });
            }
          }
        ]
      );
    } catch (error) {
      console.error('Error submitting booking:', error);
      Alert.alert('Error', 'Failed to submit booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" backgroundColor="#19034d" />
        <View style={styles.headerNew}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitleNew}>Select Provider</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#05f51d" />
          <Text style={styles.loadingText}>Loading available providers...</Text>
        </View>
      </View>
    );
  }

  if (searching && acceptedProvider === null) {
    return (
      <View style={styles.container}>
        <StatusBar style="light" backgroundColor="#19034d" />
        <View style={styles.headerNew}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitleNew}>Searching Providers</Text>
          <View style={styles.placeholder} />
        </View>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24 }}>
          <ActivityIndicator size="large" color="#05f51d" style={{ marginBottom: 24 }} />
          <Text style={styles.searchingTitle}>Searching for Provider...</Text>
          <Text style={styles.searchingSubtitle}>We are finding the best provider for your request</Text>
          <View style={styles.dotsContainer}>
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#19034d" />

      <View style={styles.headerNew}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitleNew}>Providers</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Accepted Provider Highlight */}
      {acceptedProvider && (
        <View style={styles.acceptedProviderSection}>
          <View style={styles.acceptedBannerHeader}>
            <CheckCircle size={20} color="#05f51d" />
            <Text style={styles.acceptedBannerTitle}>Provider Accepted! Tap to continue →</Text>
          </View>
          <TouchableOpacity
            style={styles.acceptedProviderBanner}
            onPress={() => {
              console.log('✅ Navigating to job-tracking from accepted provider card');
              router.push({
                pathname: '/job-tracking',
                params: {
                  jobId: jobId,
                  provider: JSON.stringify(acceptedProvider),
                  providerName: acceptedProvider.name,
                  status: 'matched',
                  bookingData: bookingData ? JSON.stringify(JSON.parse(bookingData as string)) : '{}',
                },
              });
            }}
            activeOpacity={0.8}
          >
            <View style={styles.acceptedProviderInfo}>
              <Text style={styles.acceptedProviderName}>{acceptedProvider.name}</Text>
              <Text style={styles.acceptedProviderCategory}>{acceptedProvider.category}</Text>
              <View style={styles.acceptedProviderDetails}>
                <View style={styles.acceptedDetailItem}>
                  <Star size={14} color="#FFB800" fill="#FFB800" />
                  <Text style={styles.acceptedDetailText}>{acceptedProvider.rating} rating</Text>
                </View>
                <View style={styles.acceptedDetailItem}>
                  <MapPin size={14} color="#666" />
                  <Text style={styles.acceptedDetailText}>{acceptedProvider.location || 'Location not available'}</Text>
                </View>
              </View>
            </View>
            <View style={styles.acceptedArrow}>
              <Text style={styles.arrowIcon}>›</Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={providers}
        renderItem={({ item }) => (
          <TouchableOpacity
            key={item.id}
            style={[
              styles.newProviderCard,
              selectedProviderId === item.id && styles.selectedCardNew,
              acceptedProvider && acceptedProvider.id === item.id && styles.acceptedCardHighlight
            ]}
            onPress={() => handleSelectProvider(item.id)}
            activeOpacity={0.8}
          >
            <View style={styles.providerInfoRow}>
              <View style={styles.providerNameSection}>
                <Text style={styles.newProviderName}>{item.name}</Text>
                <Text style={styles.providerType}>{item.category}</Text>
              </View>
              <View style={styles.ratingBadge}>
                <Star size={16} color="#FFB800" fill="#FFB800" />
                <Text style={styles.ratingBadgeText}>{item.rating}</Text>
              </View>
            </View>

            {/* Accepted Badge */}
            {acceptedProvider && acceptedProvider.id === item.id && (
              <View style={styles.acceptedBadge}>
                <CheckCircle size={14} color="#fff" fill="#fff" />
                <Text style={styles.acceptedBadgeText}>Accepted</Text>
              </View>
            )}

            {/* Address and Location */}
            <View style={styles.locationSection}>
              <MapPin size={14} color="#666" />
              <View style={styles.addressContainer}>
                <Text style={styles.addressText}>{item.availability || 'Available Now'}</Text>
                <Text style={styles.locationText}>{item.location || 'Location not available'}</Text>
              </View>
            </View>

            {/* Contact Info */}
            <View style={styles.contactInfoSection}>
              {item.phone && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Phone:</Text>
                  <Text style={styles.infoValue}>{item.phone}</Text>
                </View>
              )}
              {item.email && (
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Email:</Text>
                  <Text style={styles.infoValue}>{item.email}</Text>
                </View>
              )}
            </View>

            {/* Price and Charges */}
            <View style={styles.priceSection}>
              <View style={styles.priceItem}>
                <Text style={styles.priceLabel}>Visiting Charge</Text>
                <Text style={styles.priceValue}>PKR {item.visitingCharge}</Text>
              </View>
              <View style={styles.priceItem}>
                <Text style={styles.priceLabel}>Experience</Text>
                <Text style={styles.priceValue}>{item.experience}</Text>
              </View>
            </View>

            {/* Reviews */}
            <View style={styles.reviewsSection}>
              <Text style={styles.reviewsText}>
                {item.reviews} reviews • {item.category}
              </Text>
            </View>
          </TouchableOpacity>
        )}
        keyExtractor={(item) => item.id}
        scrollEnabled={true}
        contentContainerStyle={styles.newProvidersList}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
      />

      {providers.length === 0 && (
        <View style={styles.emptyStateContainer}>
          <ActivityIndicator size="large" color="#05f51d" style={{ marginBottom: 16 }} />
          <Text style={styles.searchingTitle}>No Providers Available</Text>
          <Text style={styles.searchingSubtitle}>No service providers found for this category</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },

  headerNew: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 60,
    backgroundColor: '#19034d',
    borderBottomWidth: 1,
    borderBottomColor: '#2d1466',
  },
  headerTitleNew: {
    fontSize: 22,
    fontWeight: '700',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholder: {
    width: 44,
  },

  newProvidersList: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    gap: 16,
  },
  newProviderCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  selectedCardNew: {
    borderColor: '#05f51d',
    backgroundColor: '#f0fff1',
    borderWidth: 2,
  },
  acceptedCardHighlight: {
    borderColor: '#05f51d',
    backgroundColor: '#f0fff1',
    borderWidth: 2,
  },

  providerInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  providerNameSection: {
    flex: 1,
  },
  newProviderName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#19034d',
    marginBottom: 4,
  },
  providerType: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666666',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#fffbf0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  ratingBadgeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFB800',
  },

  acceptedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#05f51d',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  acceptedBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },

  locationSection: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  addressContainer: {
    flex: 1,
  },
  addressText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 4,
  },
  locationText: {
    fontSize: 13,
    fontWeight: '400',
    color: '#666666',
  },

  contactInfoSection: {
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666666',
    minWidth: 60,
  },
  infoValue: {
    fontSize: 12,
    fontWeight: '500',
    color: '#19034d',
    flex: 1,
  },

  priceSection: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  priceItem: {
    flex: 1,
  },
  priceLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#999999',
    marginBottom: 4,
  },
  priceValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#19034d',
  },

  reviewsSection: {
    paddingTop: 8,
  },
  reviewsText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666666',
  },

  loadingText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#666666',
    marginTop: 16,
  },

  searchingTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#19034d',
    marginBottom: 12,
    textAlign: 'center',
  },
  searchingSubtitle: {
    fontSize: 16,
    fontWeight: '400',
    color: '#666666',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    marginTop: 24,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#05f51d',
  },

  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  // Accepted Provider Banner
  acceptedProviderSection: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#f0fff1',
    borderBottomWidth: 1,
    borderBottomColor: '#05f51d',
  },
  acceptedBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  acceptedBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#05f51d',
  },
  acceptedProviderBanner: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#05f51d',
    alignItems: 'center',
  },
  acceptedProviderInfo: {
    flex: 1,
  },
  acceptedProviderName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#19034d',
    marginBottom: 4,
  },
  acceptedProviderCategory: {
    fontSize: 13,
    fontWeight: '500',
    color: '#666',
    marginBottom: 12,
  },
  acceptedProviderDetails: {
    flexDirection: 'row',
    gap: 16,
  },
  acceptedDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  acceptedDetailText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#666',
  },
  acceptedArrow: {
    marginLeft: 8,
  },
  arrowIcon: {
    fontSize: 24,
    color: '#05f51d',
    fontWeight: '700',
  },
});

