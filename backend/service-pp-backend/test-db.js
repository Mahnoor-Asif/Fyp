import mongoose from 'mongoose';

mongoose.connect('mongodb://127.0.0.1:27017/serviceProviderDB').then(async () => {
  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();
  
  console.log('Collections in serviceProviderDB:');
  collections.forEach(c => console.log(' -', c.name));
  
  // Check providers collection
  const providerCount = await db.collection('providers').countDocuments();
  console.log('\nProviders count:', providerCount);
  
  if (providerCount > 0) {
    const provider = await db.collection('providers').findOne({});
    console.log('\nFirst provider document:');
    console.log(JSON.stringify(provider, null, 2));
  }
  
  process.exit(0);
}).catch(err => {
  console.error('Connection error:', err.message);
  process.exit(1);
});
