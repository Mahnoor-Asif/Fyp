import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  Alert, ActivityIndicator, Platform
} from 'react-native';
import { useRouter } from 'expo-router';
import { Check, ArrowLeft } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

interface Category {
  _id: string;
  name: string;
  subcategories: Array<{
    _id: string;
    name: string;
    visitCharge?: number;
  }>;
}

// 🔄 Sync updated provider data to admin panel (background operation)
const syncUpdatedProviderToAdmin = async (email: string, selectedSkills: any[]) => {
  try {
    console.log('🔄 Syncing updated skills to admin panel...');
    
    const registrationData = await AsyncStorage.getItem('registrationData');
    if (!registrationData) {
      console.warn('⚠️ No registration data found for sync');
      return;
    }
    
    const formData = JSON.parse(registrationData);
    const skillsList: string[] = [];
    
    selectedSkills.forEach((skill) => {
      if (skill.subcategories && Array.isArray(skill.subcategories)) {
        skillsList.push(...skill.subcategories);
      }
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
      skills: skillsList,
      status: 'pending'
    };

    const response = await axios.post(
      'http://localhost:5001/api/admin/add-provider',
      syncPayload,
      { headers: { 'Content-Type': 'application/json' }, timeout: 10000 }
    );

    if (response.data?.success) {
      console.log('✅ Provider skills synced to admin panel!');
    }
  } catch (error: any) {
    console.warn('⚠️ Admin sync for skills failed (non-blocking):', error.message);
  }
};


export default function SkillsSelection() {
  const router = useRouter();
  const [selectedSkills, setSelectedSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchingCategories, setFetchingCategories] = useState(true);
  const [userEmail, setUserEmail] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // 1. Fetch email and categories from backend
  useEffect(() => {
    const getSavedEmailAndCategories = async () => {
      try {
        const data = await AsyncStorage.getItem('registrationData');
        if (data) {
          const parsed = JSON.parse(data);
          setUserEmail(parsed.email);
          setSelectedCategoryId(parsed.selectedCategory || null);
          // Initialize selected skills with the category from registration
          if (parsed.selectedCategory) {
            setSelectedSkills([
              {
                category: parsed.selectedCategory,
                categoryId: parsed.selectedCategory,
                categoryName: '', // Will be set after fetching
                subcategories: parsed.selectedSubcategory ? [parsed.selectedSubcategory] : []
              }
            ]);
          }
        } else {
          Alert.alert("Error", "Session expired. Please start registration again.");
          router.replace('/registration');
        }
        // Fetch categories from backend
        await fetchCategories();
      } catch (e) {
        console.error("Error:", e);
      }
    };
    getSavedEmailAndCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setFetchingCategories(true);
      console.log('[SKILLS-SELECTION] Fetching categories from http://localhost:5001/api/categories');
      const response = await axios.get('http://localhost:5001/api/categories');
      console.log('[SKILLS-SELECTION] Categories received:', response.data);
      setCategories(response.data || []);
      
      // Set category name in selectedSkills once categories are loaded
      if (selectedCategoryId && response.data) {
        const cat = response.data.find((c: Category) => c._id === selectedCategoryId);
        if (cat) {
          console.log('[SKILLS-SELECTION] Found matching category:', cat.name);
          setSelectedSkills((prev) => {
            if (prev.length > 0) {
              return [{
                ...prev[0],
                categoryName: cat.name
              }];
            }
            return prev;
          });
        }
      }
    } catch (error: any) {
      console.error('[SKILLS-SELECTION] Failed to fetch categories:', error.message);
      console.error('[SKILLS-SELECTION] Full error:', error);
      Alert.alert('Error', 'Failed to load categories. Please try again.');
    } finally {
      setFetchingCategories(false);
    }
  };

  const toggleCategory = (categoryId: string, categoryName: string) => {
    const idx = selectedSkills.findIndex((s) => s.categoryId === categoryId);
    if (idx >= 0) {
      setSelectedSkills(selectedSkills.filter((s) => s.categoryId !== categoryId));
      setSelectedCategoryId(null);
    } else {
      setSelectedSkills([...selectedSkills, {
        category: categoryName,
        categoryId: categoryId,
        categoryName: categoryName,
        subcategories: []
      }]);
      setSelectedCategoryId(categoryId);
    }
  };

  const toggleSubcategory = (categoryId: string, subcategoryId: string) => {
    setSelectedSkills((prev: any) => {
      const idx = prev.findIndex((s: any) => s.categoryId === categoryId);
      if (idx < 0) return prev;
      const updated = [...prev];
      const subs = updated[idx].subcategories;
      updated[idx].subcategories = subs.includes(subcategoryId)
        ? subs.filter((x: string) => x !== subcategoryId)
        : [...subs, subcategoryId];
      return updated;
    });
  };

  // 2. Connect to Backend & MongoDB
  const handleNext = async () => {
    const hasSubSkills = selectedSkills.some(s => s.subcategories.length > 0);

    if (!hasSubSkills) {
      Alert.alert('Selection Required', 'Please select at least one specific skill.');
      return;
    }

    setLoading(true);
    try {
      // API call to update the user record created in Step 1
      const response = await axios.post('http://localhost:5000/api/auth/update-skills', {
        email: userEmail,
        skills: selectedSkills
      });

      if (response.data.success) {
        // Save skills locally for the next screen summary
        await AsyncStorage.setItem('userSkills', JSON.stringify(selectedSkills));
        router.push('/certifications');
      } else {
        Alert.alert('Error', response.data.message || 'Failed to save skills.');
      }
    } catch (error: any) {
      console.error("Update Skills Error:", error.response?.data || error.message);
      Alert.alert('Error', error.response?.data?.message || 'Failed to save skills.');
    } finally {
      setLoading(false);
    }
  };

  const isCategorySelected = (categoryId: string) => selectedSkills.some((s: any) => s.categoryId === categoryId);
  const isSubSelected = (categoryId: string, subcategoryId: string) => selectedSkills.find((s: any) => s.categoryId === categoryId)?.subcategories.includes(subcategoryId) || false;

  if (fetchingCategories) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator color="#19034d" size="large" />
          <Text style={styles.loadingText}>Loading categories...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
        <ArrowLeft size={24} color="#19034d" />
      </TouchableOpacity>

      <View style={styles.header}>
        <Text style={styles.title}>Select Your Skills</Text>
        <Text style={styles.subtitle}>What services will you provide?</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {categories.map(cat => (
          <View key={cat._id} style={{ marginBottom: 15 }}>
            <TouchableOpacity
              activeOpacity={0.7}
              style={[styles.categoryButton, isCategorySelected(cat._id) && styles.categoryButtonSelected]}
              onPress={() => toggleCategory(cat._id, cat.name)}
            >
              <Text style={[styles.categoryText, isCategorySelected(cat._id) && styles.categoryTextSelected]}>
                {cat.name}
              </Text>
              {isCategorySelected(cat._id) && <Check size={20} color="#05f51d" />}
            </TouchableOpacity>

            {isCategorySelected(cat._id) && (
              <View style={styles.subContainer}>
                {cat.subcategories.map(sub => (
                  <TouchableOpacity
                    key={sub._id}
                    style={[styles.subButton, isSubSelected(cat._id, sub._id) && styles.subButtonSelected]}
                    onPress={() => toggleSubcategory(cat._id, sub._id)}
                  >
                    <View style={styles.subItemContent}>
                      <Text style={[styles.subText, isSubSelected(cat._id, sub._id) && styles.subTextSelected]}>
                        {sub.name}
                      </Text>
                      {sub.visitCharge && (
                        <Text style={styles.visitChargeText}>Visit Charge: Rs {sub.visitCharge}</Text>
                      )}
                    </View>
                    {isSubSelected(cat._id, sub._id) && <Check size={16} color="#05f51d" />}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.nextButton, loading && { opacity: 0.7 }]}
          onPress={handleNext}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#19034d" />
          ) : (
            <Text style={styles.nextButtonText}>Save & Next</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 24, paddingTop: 50 },
  backButton: { marginBottom: 10, width: 40 },
  header: { marginBottom: 20 },
  title: { fontSize: 26, fontWeight: '800', color: '#19034d' },
  subtitle: { fontSize: 15, color: '#666', marginTop: 4 },
  categoryButton: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#f0f0f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  categoryButtonSelected: {
    backgroundColor: '#19034d'
  },
  categoryText: { fontSize: 16, fontWeight: '600', color: '#333' },
  categoryTextSelected: { color: '#fff' },
  subContainer: {
    marginTop: 10,
    paddingLeft: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#19034d'
  },
  subButton: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 8,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  subButtonSelected: {
    backgroundColor: '#e8f5e9',
    borderColor: '#05f51d'
  },
  subItemContent: {
    flex: 1,
    marginRight: 10
  },
  subText: { fontSize: 14, color: '#555' },
  subTextSelected: { color: '#1b5e20', fontWeight: '600' },
  visitChargeText: {
    fontSize: 12,
    color: '#999',
    marginTop: 4
  },
  footer: {
    paddingVertical: 20,
    paddingHorizontal: 24,
    borderTopWidth: 1,
    borderTopColor: '#eee'
  },
  nextButton: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    backgroundColor: '#19034d',
    borderRadius: 10,
    alignItems: 'center'
  },
  nextButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center'
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: '#666'
  }
});
