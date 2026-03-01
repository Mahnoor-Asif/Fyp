// import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
// import { Clock } from 'lucide-react-native';

// export default function PendingApproval() {
//   return (
//     <View style={styles.container}>
//       <View style={styles.iconContainer}>
//         <Clock size={80} color="#19034d" />
//       </View>

//       <Text style={styles.title}>Registration Under Review</Text>

//       <Text style={styles.message}>
//         Your registration has been submitted successfully. Our admin team will verify your documents within 24 hours.
//       </Text>

//       <Text style={styles.subMessage}>
//         You will receive an email notification once your account is approved.
//       </Text>

//       <View style={styles.infoBox}>
//         <Text style={styles.infoTitle}>What happens next?</Text>
//         <Text style={styles.infoText}>
//           1. Admin reviews your documents{'\n'}
//           2. You receive approval email{'\n'}
//           3. Set up your password{'\n'}
//           4. Complete onboarding{'\n'}
//           5. Start accepting jobs
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//     padding: 20,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   iconContainer: {
//     width: 160,
//     height: 160,
//     borderRadius: 80,
//     backgroundColor: '#f0ebf8',
//     justifyContent: 'center',
//     alignItems: 'center',
//     marginBottom: 30,
//   },
//   title: {
//     fontSize: 28,
//     fontWeight: 'bold',
//     color: '#19034d',
//     textAlign: 'center',
//     marginBottom: 20,
//   },
//   message: {
//     fontSize: 16,
//     color: '#666',
//     textAlign: 'center',
//     lineHeight: 24,
//     marginBottom: 12,
//   },
//   subMessage: {
//     fontSize: 14,
//     color: '#999',
//     textAlign: 'center',
//     marginBottom: 30,
//   },
//   infoBox: {
//     backgroundColor: '#f0ebf8',
//     padding: 20,
//     borderRadius: 12,
//     width: '100%',
//     borderLeftWidth: 4,
//     borderLeftColor: '#19034d',
//   },
//   infoTitle: {
//     fontSize: 16,
//     fontWeight: 'bold',
//     color: '#19034d',
//     marginBottom: 12,
//   },
//   infoText: {
//     fontSize: 14,
//     color: '#666',
//     lineHeight: 22,
//   },
// });



import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Clock, CheckCircle } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

export default function PendingApproval() {
  const router = useRouter();
  const [isApproved, setIsApproved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [providerId, setProviderId] = useState<string | null>(null);

  useEffect(() => {
    checkApprovalStatus();
    const interval = setInterval(checkApprovalStatus, 30000); // Check every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const checkApprovalStatus = async () => {
    try {
      const registrationData = await AsyncStorage.getItem('registrationData');
      if (registrationData) {
        const data = JSON.parse(registrationData);
        if (data.providerId) {
          setProviderId(data.providerId);
          const response = await axios.get(
            `http://localhost:5001/api/admin/check-approval/${data.providerId}`
          );
          if (response.data.success && response.data.isApproved) {
            setIsApproved(true);
            console.log("[PENDING-APPROVAL] Provider approved!");
          }
        }
      }
    } catch (error) {
      console.error("[PENDING-APPROVAL] Error checking approval status:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleProceedToSettings = () => {
    console.log("[PENDING-APPROVAL] Proceeding to account settings");
    router.replace('/otp-verification');
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#19034d" />
        <Text style={styles.loadingText}>Checking approval status...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        {isApproved ? (
          <CheckCircle size={80} color="#05f51d" />
        ) : (
          <Clock size={80} color="#19034d" />
        )}
      </View>

      <Text style={styles.title}>
        {isApproved ? "Profile Approved!" : "Registration Under Review"}
      </Text>

      <Text style={styles.message}>
        {isApproved
          ? "Congratulations! Your profile has been approved by our admin team."
          : "Your registration has been submitted successfully. Our admin team will verify your documents within 24 hours."}
      </Text>

      <Text style={styles.subMessage}>
        {isApproved
          ? "You can now proceed to set up your account and start accepting jobs."
          : "You will receive an email notification once your account is approved."}
      </Text>

      <View style={styles.infoBox}>
        <Text style={styles.infoTitle}>What happens next?</Text>
        <Text style={styles.infoText}>
          {isApproved
            ? "1. Click 'Proceed to Account Settings'\n2. Set up your secure password\n3. Complete your profile\n4. Start accepting jobs"
            : "1. Admin reviews your documents\n2. You receive approval email\n3. Set up your password\n4. Complete onboarding\n5. Start accepting jobs"}
        </Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={handleProceedToSettings}>
        <Text style={styles.buttonText}>Set Account</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#f0ebf8',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#19034d',
    textAlign: 'center',
    marginBottom: 20,
  },
  message: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 12,
  },
  subMessage: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
    marginBottom: 30,
  },
  infoBox: {
    backgroundColor: '#f0ebf8',
    padding: 20,
    borderRadius: 12,
    width: '100%',
    borderLeftWidth: 4,
    borderLeftColor: '#19034d',
    marginBottom: 40,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#19034d',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 22,
  },
  button: {
    backgroundColor: '#05f51d',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 10,
  },
  buttonText: {
    color: '#19034d',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
});
