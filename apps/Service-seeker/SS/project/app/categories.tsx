import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, Zap, Wrench, Home, Briefcase, Heart, Code, Check } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import axios from 'axios';

interface Category {
  id: number;
  name: string;
  icon: string;
  color: string;
  subcategories: string[];
}

export default function CategoriesScreen() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await axios.get('http://192.168.18.20:5000/api/settings/categories');
      if (response.data.success) {
        setCategories(response.data.data);
      } else {
        setCategories(defaultCategories);
      }
    } catch (error) {
      console.log('Using default categories');
      setCategories(defaultCategories);
    } finally {
      setLoading(false);
    }
  };

  const defaultCategories: Category[] = [
    { 
      id: 1, 
      name: 'Electrical', 
      icon: 'Zap', 
      color: '#ffb300', 
      subcategories: ['Wiring Installation', 'Circuit Breaker Repair', 'Light Fixture Install', 'Outlet Installation', 'Panel Upgrade', 'Ceiling Fan Install', 'Switch Installation', 'Electrical Inspection', 'Appliance Wiring', 'Emergency Electrical'] 
    },
    { 
      id: 2, 
      name: 'Plumbing', 
      icon: 'Wrench', 
      color: '#007bff', 
      subcategories: ['Pipe Repair', 'Leak Detection', 'Drain Cleaning', 'Faucet Installation', 'Toilet Repair', 'Water Heater Service', 'Pipe Installation', 'Sewer Cleaning', 'Fixture Replacement', 'Emergency Plumbing'] 
    },
  ];

  const getIcon = (iconName: string, color: string) => {
    const iconProps = { size: 28, color: color };
    switch (iconName) {
      case 'Zap': return <Zap {...iconProps} />;
      case 'Wrench': return <Wrench {...iconProps} />;
      case 'Home': return <Home {...iconProps} />;
      case 'Briefcase': return <Briefcase {...iconProps} />;
      case 'Heart': return <Heart {...iconProps} />;
      case 'Code': return <Code {...iconProps} />;
      default: return <Briefcase {...iconProps} />;
    }
  };

  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category.id);
    setTimeout(() => {
      router.push({
        pathname: '/subcategories',
        params: {
          category: JSON.stringify(category),
          categories: JSON.stringify(categories),
        },
      });
    }, 300);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <ArrowLeft size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Select Service</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#19034d" />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" backgroundColor="#19034d" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <ArrowLeft size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Service</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>Choose a service category</Text>

        <View style={styles.categoriesContainer}>
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryCard,
                selectedCategory === category.id && styles.selectedCard,
                { borderLeftColor: category.color }
              ]}
              onPress={() => handleCategorySelect(category)}
            >
              <View style={styles.cardContent}>
                <View style={[styles.iconBox, { backgroundColor: category.color }]}>
                  {getIcon(category.icon, '#fff')}
                </View>
                <View style={styles.textContent}>
                  <Text style={styles.categoryName}>{category.name}</Text>
                  <Text style={styles.subcategoryCount}>
                    {category.subcategories.length} services
                  </Text>
                </View>
                {selectedCategory === category.id && (
                  <View style={styles.checkmark}>
                    <Check size={24} color="#05f51d" />
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    backgroundColor: '#19034d',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 24,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1f2937',
    marginBottom: 24,
    textAlign: 'center',
  },
  categoriesContainer: {
    gap: 12,
  },
  categoryCard: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  selectedCard: {
    backgroundColor: '#f0fff1',
    borderBottomColor: '#05f51d',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContent: {
    flex: 1,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#19034d',
    marginBottom: 4,
  },
  subcategoryCount: {
    fontSize: 12,
    color: '#666',
  },
  checkmark: {
    marginLeft: 8,
  },
});
