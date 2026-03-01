const mongoose = require('mongoose');

// Connect to MongoDB
const mongoUrl = process.env.MONGO_URL || 'mongodb://127.0.0.1:27017/adminDB';

mongoose.connect(mongoUrl, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => {
    console.log('✅ Connected to MongoDB');
    checkCategories();
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

async function checkCategories() {
  try {
    // Define the schema
    const subcategorySchema = new mongoose.Schema({
      name: { type: String, required: true, trim: true },
      visitCharge: { type: Number, default: 0, min: 0 }
    }, { _id: true });

    const categorySchema = new mongoose.Schema({
      name: {
        type: String,
        required: true,
        trim: true,
        unique: true
      },
      subcategories: [subcategorySchema]
    }, { timestamps: true });

    const Category = mongoose.model('Category', categorySchema);

    // Check how many categories exist
    const count = await Category.countDocuments();
    console.log(`\n📊 Total Categories in DB: ${count}\n`);

    if (count === 0) {
      console.log('⚠️  No categories found in database!');
      console.log('\nYou can seed initial data by calling: POST http://localhost:5001/api/categories/seed/initial-data\n');
    } else {
      // Get all categories
      const categories = await Category.find().lean();
      
      categories.forEach((cat, idx) => {
        console.log(`\n📁 Category ${idx + 1}: "${cat.name}"`);
        console.log(`   ID: ${cat._id}`);
        console.log(`   Subcategories: ${cat.subcategories?.length || 0}`);
        
        if (cat.subcategories && cat.subcategories.length > 0) {
          cat.subcategories.forEach((sub, subIdx) => {
            console.log(`   ├─ ${subIdx + 1}. "${sub.name}" (Charge: PKR ${sub.visitCharge})`);
          });
        } else {
          console.log(`   └─ ⚠️  No subcategories!`);
        }
      });

      console.log(`\n✅ Database check complete!\n`);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error checking categories:', error.message);
    process.exit(1);
  }
}
