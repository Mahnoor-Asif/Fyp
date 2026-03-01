const axios = require('axios');

const categories = [
  {
    name: 'Plumbing',
    subcategories: [
      { name: 'Pipe Repair', visitCharge: 50 },
      { name: 'Drain Cleaning', visitCharge: 40 },
      { name: 'Water Heater Fix', visitCharge: 80 }
    ]
  },
  {
    name: 'Electrical',
    subcategories: [
      { name: 'Switch Repair', visitCharge: 30 },
      { name: 'Wiring Installation', visitCharge: 100 },
      { name: 'LED Installation', visitCharge: 45 }
    ]
  },
  {
    name: 'Cleaning',
    subcategories: [
      { name: 'House Cleaning', visitCharge: 60 },
      { name: 'Window Cleaning', visitCharge: 35 },
      { name: 'Deep Cleaning', visitCharge: 120 }
    ]
  },
  {
    name: 'Home Maintenance',
    subcategories: [
      { name: 'Wall Painting', visitCharge: 70 },
      { name: 'Door Repair', visitCharge: 55 },
      { name: 'Tile Installation', visitCharge: 90 }
    ]
  }
];

async function seedCategories() {
  try {
    console.log('🌱 Starting to seed categories...\n');
    
    const baseUrl = 'http://localhost:5001/api/categories';
    
    for (const category of categories) {
      try {
        // Add category
        const categoryResponse = await axios.post(baseUrl, { name: category.name });
        const categoryId = categoryResponse.data._id;
        console.log(`✅ Created category: ${category.name} (ID: ${categoryId})`);
        
        // Add subcategories
        if (category.subcategories && category.subcategories.length > 0) {
          for (const subcategory of category.subcategories) {
            try {
              await axios.post(`${baseUrl}/${categoryId}/subcategories`, {
                name: subcategory.name,
                visitCharge: subcategory.visitCharge
              });
              console.log(`  ✓ Added subcategory: ${subcategory.name} ($${subcategory.visitCharge})`);
            } catch (error) {
              console.error(`  ✗ Failed to add subcategory ${subcategory.name}:`, error.response?.data || error.message);
            }
          }
        }
        console.log();
      } catch (error) {
        console.error(`✗ Failed to create category ${category.name}:`, error.response?.data || error.message);
      }
    }
    
    console.log('✅ Category seeding completed!');
  } catch (error) {
    console.error('Error:', error.message);
  }
}

seedCategories();
