import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
} from 'react-native';
import { ArrowLeft, FileText, Shield } from 'lucide-react-native';
import { useRouter } from 'expo-router';

interface DocumentContent {
  terms: string;
  privacy: string;
  updatedAtTerms: string;
  updatedAtPrivacy: string;
}

export default function HelpSupportScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy'>('terms');
  const [documents, setDocuments] = useState<DocumentContent>({
    terms: '',
    privacy: '',
    updatedAtTerms: 'January 2024',
    updatedAtPrivacy: 'January 2024',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        const response = await fetch('http://localhost:5001/api/settings');
        const data = await response.json();
        
        let termsContent = 'Terms & Conditions not available';
        let privacyContent = 'Privacy Policy not available';
        let termsUpdated = 'January 2024';
        let privacyUpdated = 'January 2024';

        if (Array.isArray(data)) {
          data.forEach((doc: any) => {
            if (doc.type === 'terms') {
              termsContent = doc.content;
              termsUpdated = doc.updatedAt ? new Date(doc.updatedAt).toLocaleDateString() : termsUpdated;
            } else if (doc.type === 'privacy') {
              privacyContent = doc.content;
              privacyUpdated = doc.updatedAt ? new Date(doc.updatedAt).toLocaleDateString() : privacyUpdated;
            }
          });
        }

        setDocuments({
          terms: termsContent,
          privacy: privacyContent,
          updatedAtTerms: termsUpdated,
          updatedAtPrivacy: privacyUpdated,
        });
      } catch (error) {
        console.error('Error fetching documents:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchDocuments();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Privacy & Security</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'terms' && styles.activeTab]}
          onPress={() => setActiveTab('terms')}
        >
          <Text style={[styles.tabText, activeTab === 'terms' && styles.activeTabText]}>
            Terms & Conditions
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tabButton, activeTab === 'privacy' && styles.activeTab]}
          onPress={() => setActiveTab('privacy')}
        >
          <Text style={[styles.tabText, activeTab === 'privacy' && styles.activeTabText]}>
            Privacy Policy
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
            <ActivityIndicator size="large" color="#05f51d" />
            <Text style={{ marginTop: 10, color: '#666', fontSize: 14 }}>Loading documents...</Text>
          </View>
        ) : activeTab === 'terms' ? (
          <>
            <View style={styles.iconContainer}>
              <FileText size={48} color="#05f51d" />
              <Text style={styles.lastUpdated}>Last updated: {documents.updatedAtTerms}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionText}>
                {documents.terms}
              </Text>
            </View>
          </>
        ) : (
          <>
            <View style={styles.iconContainer}>
              <Shield size={48} color="#05f51d" />
              <Text style={styles.lastUpdated}>Last updated: {documents.updatedAtPrivacy}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionText}>
                {documents.privacy}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#fff' },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#19034d',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
  },
  backButton: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },

  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#f1f1f1',
    marginHorizontal: 20,
    marginVertical: 16,
    borderRadius: 10,
  },
  tabButton: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 10 },
  tabText: { color: '#555', fontSize: 15, fontWeight: '500' },
  activeTab: { backgroundColor: '#05f51d' },
  activeTabText: { color: '#19034d', fontWeight: '700' },

  content: { paddingHorizontal: 20, paddingBottom: 30 },
  iconContainer: { alignItems: 'center', marginBottom: 30 },
  lastUpdated: { fontSize: 13, color: '#6B7280', marginTop: 10 },

  section: { marginBottom: 20 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: '#19034d', marginBottom: 8 },
  sectionText: { fontSize: 14, color: '#444', lineHeight: 22 },
});
