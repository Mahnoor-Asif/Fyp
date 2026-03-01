const testRealTimeAcceptance = async () => {
  try {
    console.log('🧪 Testing Real-Time Job Acceptance Flow\n');

    // 1. Get an available job
    console.log('1️⃣ Fetching available jobs...');
    const jobsRes = await fetch('http://localhost:5004/api/jobs');
    const jobsData = await jobsRes.json();
    const jobs = jobsData.data || [];
    
    if (jobs.length === 0) {
      console.error('❌ No jobs found');
      return;
    }

    const testJob = jobs[0];
    const jobId = testJob._id;
    console.log(`✅ Job found: ${jobId}`);
    console.log(`   Initial status: ${testJob.status}\n`);

    // 2. Simulate service seeker polling
    console.log('2️⃣ Service seeker polling starts...');
    let pollCount = 0;
    const maxPolls = 15; // Poll for 15 seconds
    let acceptedProviderFound = false;

    const pollJob = async () => {
      while (pollCount < maxPolls && !acceptedProviderFound) {
        await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
        pollCount++;

        try {
          const response = await fetch(`http://localhost:5000/api/bookings/${jobId}`);
          const responseData = await response.json();
          const job = responseData.data || responseData;
          
          console.log(`   Poll #${pollCount}: Status=${job.status}, Providers=${job.matchedProviders?.length || 0}`);
          
          if (job.status === 'matched' && job.matchedProviders?.length > 0) {
            console.log(`✅ PROVIDER FOUND! ${job.matchedProviders[0].name}`);
            acceptedProviderFound = true;
            return;
          }
        } catch (error) {
          console.error(`   Poll error:`, error.message);
        }
      }
      
      if (!acceptedProviderFound) {
        console.log('⏱️  No provider accepted within timeout');
      }
    };

    // Start polling in background
    const pollingPromise = pollJob();

    // Wait a moment, then simulate provider acceptance
    await new Promise(resolve => setTimeout(resolve, 2000));

    console.log('\n3️⃣ Service provider accepting job...');
    const acceptPayload = {
      providerId: `provider-test-${Date.now()}`,
      providerName: 'Test Provider Real-Time',
      providerPhone: '+92 300 9876543',
      providerRating: 4.8,
      proposedPrice: 600,
      action: 'accepted'
    };

    const acceptRes = await fetch(
      `http://localhost:5004/api/jobs/${jobId}/respond`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(acceptPayload)
      }
    );
    const acceptData = await acceptRes.json();
    console.log(`✅ Job accepted by provider\n`);

    // Wait for polling to detect the change
    await pollingPromise;

    console.log('\n📊 Test Result:');
    if (acceptedProviderFound) {
      console.log('✅ Real-time acceptance working! Provider appeared in polling within expected time.');
    } else {
      console.log('❌ Real-time acceptance NOT working. Provider did not appear during polling.');
    }

  } catch (error) {
    console.error('Error:', error.message);
  }
};

testRealTimeAcceptance();
