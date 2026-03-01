const mongoose = require("mongoose");
const Provider = require("./models/Provider.js");
require("dotenv").config();

async function createTestProvider() {
  try {
    await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/adminDB", {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("✓ MongoDB connected");

    // Create test provider
    const testProvider = new Provider({
      name: "Test Provider",
      email: "testprovider@example.com",
      password: "test123456",
      contactNumber: "+923001234567",
      cnicNumber: "12345-6789012-3",
      service: "Cleaning",
      serviceType: "Provider",
      status: "approved",
    });

    await testProvider.save();
    console.log("✓ Test provider created successfully!");
    console.log(`Email: testprovider@example.com`);
    console.log(`Contact: +923001234567`);

  } catch (error) {
    console.error("✗ Error:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

createTestProvider();
