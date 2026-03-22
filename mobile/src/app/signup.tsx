import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Modal,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Eye, EyeOff, Lock, Mail, User, Building2, Phone } from 'lucide-react-native';
import { signUp, isFirebaseConfigured } from '@/lib/firebase';
import { useAuthStore } from '@/lib/state/authStore';
import { Copyright } from '@/components/Copyright';

export default function SignupScreen() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorVisible, setErrorVisible] = useState(false);

  function showError(msg: string) {
    setErrorMsg(msg);
    setErrorVisible(true);
  }

  function validate(): boolean {
    if (!displayName.trim()) {
      showError('Please enter your full name.');
      return false;
    }
    if (!email.trim() || !email.includes('@')) {
      showError('Please enter a valid email address.');
      return false;
    }
    if (password.length < 6) {
      showError('Password must be at least 6 characters.');
      return false;
    }
    if (password !== confirmPassword) {
      showError('Passwords do not match.');
      return false;
    }
    return true;
  }

  async function handleSignUp() {
    if (!validate()) return;

    if (!isFirebaseConfigured()) {
      showError('Firebase is not configured. Please add your Firebase environment variables.');
      return;
    }

    setLoading(true);
    try {
      const profile = await signUp(
        email.trim().toLowerCase(),
        password,
        displayName.trim(),
        company.trim() || undefined,
        phone.trim() || undefined
      );
      setUser(profile);
      router.replace('/(tabs)');
    } catch (e: any) {
      const code = e?.code ?? '';
      if (code === 'auth/email-already-in-use') {
        showError('This email is already registered. Please sign in instead.');
      } else if (code === 'auth/invalid-email') {
        showError('Invalid email address.');
      } else if (code === 'auth/weak-password') {
        showError('Password is too weak. Use at least 6 characters.');
      } else {
        showError(e?.message ?? 'Account creation failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Create Account</Text>
          <Text style={styles.cardSubtitle}>Set up your monitoring account</Text>

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <View style={styles.inputWrap}>
              <User size={16} color="#4B5563" style={styles.inputIcon} />
              <TextInput
                testID="signup-name-input"
                style={styles.input}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="John Smith"
                placeholderTextColor="#FFFFFF"
                autoCapitalize="words"
                returnKeyType="next"
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email</Text>
            <View style={styles.inputWrap}>
              <Mail size={16} color="#4B5563" style={styles.inputIcon} />
              <TextInput
                testID="signup-email-input"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@company.com"
                placeholderTextColor="#FFFFFF"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                returnKeyType="next"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Password</Text>
            <View style={styles.inputWrap}>
              <Lock size={16} color="#4B5563" style={styles.inputIcon} />
              <TextInput
                testID="signup-password-input"
                style={[styles.input, styles.inputPassword]}
                value={password}
                onChangeText={setPassword}
                placeholder="Min. 6 characters"
                placeholderTextColor="#FFFFFF"
                secureTextEntry={!showPassword}
                returnKeyType="next"
              />
              <Pressable onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn} hitSlop={8}>
                {showPassword ? <EyeOff size={16} color="#4B5563" /> : <Eye size={16} color="#4B5563" />}
              </Pressable>
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Confirm Password</Text>
            <View style={styles.inputWrap}>
              <Lock size={16} color="#4B5563" style={styles.inputIcon} />
              <TextInput
                testID="signup-confirm-password-input"
                style={[styles.input, styles.inputPassword]}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Repeat password"
                placeholderTextColor="#FFFFFF"
                secureTextEntry={!showConfirm}
                returnKeyType="next"
              />
              <Pressable onPress={() => setShowConfirm((v) => !v)} style={styles.eyeBtn} hitSlop={8}>
                {showConfirm ? <EyeOff size={16} color="#4B5563" /> : <Eye size={16} color="#4B5563" />}
              </Pressable>
            </View>
          </View>

          {/* Optional divider */}
          <View style={styles.optionalRow}>
            <View style={styles.optionalLine} />
            <Text style={styles.optionalText}>OPTIONAL</Text>
            <View style={styles.optionalLine} />
          </View>

          {/* Company */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Company</Text>
            <View style={styles.inputWrap}>
              <Building2 size={16} color="#4B5563" style={styles.inputIcon} />
              <TextInput
                testID="signup-company-input"
                style={styles.input}
                value={company}
                onChangeText={setCompany}
                placeholder="Your company name"
                placeholderTextColor="#FFFFFF"
                autoCapitalize="words"
                returnKeyType="next"
              />
            </View>
          </View>

          {/* Phone */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Phone</Text>
            <View style={styles.inputWrap}>
              <Phone size={16} color="#4B5563" style={styles.inputIcon} />
              <TextInput
                testID="signup-phone-input"
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="+1 (555) 000-0000"
                placeholderTextColor="#FFFFFF"
                keyboardType="phone-pad"
                returnKeyType="done"
                onSubmitEditing={handleSignUp}
              />
            </View>
          </View>

          {/* Submit */}
          <Pressable
            testID="signup-submit-button"
            onPress={handleSignUp}
            disabled={loading}
            style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.85 }]}
          >
            <LinearGradient
              colors={loading ? ['#78350F', '#78350F'] : ['#F59E0B', '#D97706']}
              style={styles.submitBtnGradient}
            >
              {loading
                ? <ActivityIndicator color="#5A5A5A" />
                : <Text style={styles.submitBtnText}>Create Account</Text>}
            </LinearGradient>
          </Pressable>

          {/* Sign In link */}
          <View style={styles.signInRow}>
            <Text style={styles.signInText}>Already have an account?</Text>
            <Pressable onPress={() => router.back()} hitSlop={6}>
              <Text style={styles.signInLink}>Sign In</Text>
            </Pressable>
          </View>
          {/* Privacy Policy note */}
          <View style={styles.privacyRow}>
            <Text style={styles.privacyText}>By creating an account, you agree to our</Text>
            <Pressable onPress={() => router.push('/privacy-policy' as any)} hitSlop={6}>
              <Text style={styles.privacyLink}>Privacy Policy</Text>
            </Pressable>
          </View>
          <Copyright />
        </View>
      </ScrollView>

      {/* Error Modal */}
      <Modal
        visible={errorVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setErrorVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setErrorVisible(false)}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Registration Error</Text>
            <Text style={styles.modalMessage}>{errorMsg}</Text>
            <Pressable style={styles.modalBtn} onPress={() => setErrorVisible(false)}>
              <Text style={styles.modalBtnText}>OK</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#5A5A5A',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
    paddingTop: 8,
  },
  header: {
    marginBottom: 24,
    marginTop: 8,
  },
  logoImage: {
    width: 220,
    height: 100,
    alignSelf: 'center',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logoIcon: {
    width: 48,
    height: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEmoji: {
    fontSize: 24,
  },
  logoTitle: {
    fontSize: 20,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#FFFFFF',
    letterSpacing: 1.5,
  },
  logoSubtitle: {
    fontSize: 9,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#4B5563',
    letterSpacing: 2.5,
    marginTop: 2,
  },
  card: {
    backgroundColor: '#252525',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#30363D',
    padding: 24,
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#E0E0E0',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#5A5A5A',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#30363D',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 46,
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  inputPassword: {
    paddingRight: 8,
  },
  eyeBtn: {
    padding: 4,
  },
  optionalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
    marginTop: 4,
  },
  optionalLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#5A5A5A',
  },
  optionalText: {
    fontSize: 9,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#4B5563',
    letterSpacing: 2,
  },
  submitBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  submitBtnGradient: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: '#5A5A5A',
    letterSpacing: 0.3,
  },
  signInRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
  },
  signInText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#E0E0E0',
  },
  signInLink: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#F59E0B',
  },
  privacyRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginTop: 8,
  },
  privacyText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: '#E0E0E0',
  },
  privacyLink: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: '#F59E0B',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#252525',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#30363D',
    padding: 24,
    width: '100%',
    maxWidth: 340,
    gap: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  modalMessage: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
    lineHeight: 20,
  },
  modalBtn: {
    backgroundColor: '#F59E0B',
    borderRadius: 10,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  modalBtnText: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#5A5A5A',
  },
});
