import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Alert,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function FaqScreen() {
  const [faqList, setFaqList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('faq');
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [newSubject, setNewSubject] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const pollingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch FAQs from admin backend
  useEffect(() => {
    fetchFAQs();
    getUserEmail();
  }, []);

  // Auto-refresh FAQs when FAQ tab is active
  useEffect(() => {
    if (activeTab === 'faq') {
      // Load immediately
      fetchFAQs();
      
      // Set up polling every 5 seconds
      pollingIntervalRef.current = setInterval(() => {
        fetchFAQs();
      }, 5000);
    } else {
      // Clear polling when switching away from FAQ tab
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }

    return () => {
      // Cleanup on unmount
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [activeTab]);

  const fetchFAQs = async () => {
    try {
      setLoading(true);
      // Fetch admin FAQs for Provider category
      const faqResponse = await axios.get('http://localhost:5001/api/faqs/category/Provider');
      const adminFAQs = faqResponse.data || [];
      
      // Fetch answered questions submitted by service providers
      const answeredResponse = await axios.get('http://localhost:5001/api/submitted-questions/service/Provider/Answered');
      const answeredQuestions = (answeredResponse.data || []).map((q: any) => ({
        question: q.subject,
        answer: q.answer,
        isSubmittedQuestion: true,
      }));
      
      // Combine admin FAQs and answered submitted questions
      const combinedFAQs = [...adminFAQs, ...answeredQuestions];
      setFaqList(combinedFAQs);
    } catch (error) {
      console.error('Error fetching FAQs:', error);
      // Provide fallback FAQs if backend is unavailable
      setFaqList([
        { question: 'How can I reset my password?', answer: 'Go to Profile  Change Password  Enter your new password and confirm.' },
        { question: 'How do I update my profile photo?', answer: 'Tap on your profile photo in the Profile screen and choose a new image from your gallery or camera.' },
        { question: 'Can I change my registered email address?', answer: 'Currently, you can\'t change your email address. Please contact support if you need help.' },
        { question: 'How do I delete my account?', answer: 'You can request account deletion from the Privacy & Security settings page.' },
        { question: 'Why am I not receiving notifications?', answer: 'Check your app notification settings and make sure permissions are enabled in your phone settings.' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getUserEmail = async () => {
    try {
      const email = await AsyncStorage.getItem('userEmail');
      if (email) setUserEmail(email);
    } catch (error) {
      console.error('Error getting user email:', error);
    }
  };

  const toggleExpand = (index: number) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  const handleSubmitQuestion = async () => {
    if (!newSubject.trim() || !newQuestion.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setSubmitting(true);
      await axios.post('http://localhost:5001/api/submitted-questions', {
        email: userEmail || 'guest',
        subject: newSubject.trim(),
        question: newQuestion.trim(),
          serviceType: 'Provider',
        });

        Alert.alert('Success', 'Your question has been submitted successfully!');
        setNewSubject('');
        setNewQuestion('');
      } catch (error) {
        console.error('Error submitting question:', error);
        Alert.alert('Error', 'Failed to submit question. Please try again.');
      } finally {
        setSubmitting(false);
      }
    };

    return (
      <View style={styles.container}>

      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'faq' && styles.activeTab]}
          onPress={() => setActiveTab('faq')}
        >
          <Text style={[styles.tabText, activeTab === 'faq' && styles.activeTabText]}>
            FAQs
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'ask' && styles.activeTab]}
          onPress={() => setActiveTab('ask')}
        >
          <Text style={[styles.tabText, activeTab === 'ask' && styles.activeTabText]}>
            Ask a Question
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'faq' ? (
          <>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#0066CC" />
                <Text style={styles.loadingText}>Loading FAQs...</Text>
              </View>
            ) : faqList.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No FAQs available</Text>
              </View>
            ) : (
              faqList.map((faq, index) => (
                <View key={index} style={styles.faqItem}>
                  <TouchableOpacity onPress={() => toggleExpand(index)}>
                    <Text style={styles.faqQuestion}>Q: {faq.question}</Text>
                  </TouchableOpacity>
                  {expandedIndex === index && (
                    <Text style={styles.faqAnswer}>A: {faq.answer}</Text>
                  )}
                </View>
              ))
            )}
          </>
        ) : (
          <>
            <Text style={styles.sectionTitle}>Ask a Question</Text>
            <TextInput
              style={styles.input}
              placeholder="Subject"
              value={newSubject}
              onChangeText={setNewSubject}
              placeholderTextColor="#999"
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Your Question"
              value={newQuestion}
              onChangeText={setNewQuestion}
              placeholderTextColor="#999"
              multiline
              numberOfLines={5}
            />
            <TouchableOpacity
              style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
              onPress={handleSubmitQuestion}
              disabled={submitting}
            >
              <Text style={styles.submitButtonText}>
                {submitting ? 'Submitting...' : 'Submit Question'}
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9f9f9',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0066CC',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#0066CC',
  },
  tabText: {
    fontSize: 14,
    color: '#999',
    fontWeight: '500',
  },
  activeTabText: {
    color: '#0066CC',
    fontWeight: '700',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#0066CC',
  },
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
  },
  faqItem: {
    backgroundColor: '#fff',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#0066CC',
  },
  faqQuestion: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  faqAnswer: {
    fontSize: 13,
    color: '#666',
    marginTop: 10,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 14,
    color: '#333',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  submitButton: {
    backgroundColor: '#0066CC',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
