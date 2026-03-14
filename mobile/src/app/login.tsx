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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react-native';
import { signIn, isFirebaseConfigured } from '@/lib/firebase';
import { useAuthStore } from '@/lib/state/authStore';

export default function LoginScreen() {
  const router = useRouter();
  const setUser = useAuthStore((s) => s.setUser);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorVisible, setErrorVisible] = useState(false);

  const configured = isFirebaseConfigured();

  function showError(msg: string) {
    setErrorMsg(msg);
    setErrorVisible(true);
  }

  async function handleSignIn() {
    if (!email.trim() || !password.trim()) {
      showError('Please enter your email and password.');
      return;
    }

    if (!configured) {
      showError('Firebase is not configured. Please add your Firebase environment variables.');
      return;
    }

    setLoading(true);
    try {
      const profile = await signIn(email.trim().toLowerCase(), password);
      setUser(profile);
      if (profile.role === 'admin') {
        router.replace('/admin' as any);
      } else {
        router.replace('/(tabs)');
      }
    } catch (e: any) {
      const code = e?.code ?? '';
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        showError('Invalid email or password. Please try again.');
      } else if (code === 'auth/too-many-requests') {
        showError('Too many failed attempts. Please try again later.');
      } else {
        showError(e?.message ?? 'Sign in failed. Please try again.');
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
        {/* Logo */}
        <View style={styles.logoSection}>
          <View style={styles.logoIconWrap}>
            <LinearGradient
              colors={['#F59E0B', '#D97706']}
              style={styles.logoIconGradient}
            >
              <Text style={styles.logoEmoji}>🛢️</Text>
            </LinearGradient>
          </View>
          <Text style={styles.logoTitle}>KEL TankIQ</Text>
          <Text style={styles.logoSubtitle}>INDUSTRIAL MONITOR</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sign In</Text>
          <Text style={styles.cardSubtitle}>Access your tank monitoring dashboard</Text>

          {/* Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Email</Text>
            <View style={styles.inputWrap}>
              <Mail size={16} color="#4B5563" style={styles.inputIcon} />
              <TextInput
                testID="login-email-input"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@company.com"
                placeholderTextColor="#4B5563"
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
                testID="login-password-input"
                style={[styles.input, styles.inputPassword]}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#4B5563"
                secureTextEntry={!showPassword}
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleSignIn}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeBtn}
                hitSlop={8}
              >
                {showPassword
                  ? <EyeOff size={16} color="#4B5563" />
                  : <Eye size={16} color="#4B5563" />}
              </Pressable>
            </View>
          </View>

          {/* Sign In Button */}
          <Pressable
            testID="login-submit-button"
            onPress={handleSignIn}
            disabled={loading}
            style={({ pressed }) => [styles.signInBtn, pressed && { opacity: 0.85 }]}
          >
            <LinearGradient
              colors={loading ? ['#78350F', '#78350F'] : ['#F59E0B', '#D97706']}
              style={styles.signInBtnGradient}
            >
              {loading
                ? <ActivityIndicator color="#0D1117" />
                : <Text style={styles.signInBtnText}>Sign In</Text>}
            </LinearGradient>
          </Pressable>

          {/* Create Account */}
          <View style={styles.createAccountRow}>
            <Text style={styles.createAccountText}>Don't have an account?</Text>
            <Pressable onPress={() => router.push('/signup' as any)} hitSlop={6}>
              <Text style={styles.createAccountLink}>Create Account</Text>
            </Pressable>
          </View>
        </View>

        {/* Demo Accounts */}
        <View style={styles.demoSection}>
          <Text style={styles.demoTitle}>DEMO ACCOUNTS</Text>
          <View style={styles.demoCard}>
            <View style={styles.demoRow}>
              <View style={[styles.demoRoleBadge, { backgroundColor: '#DC262622', borderColor: '#DC262644' }]}>
                <Text style={[styles.demoRoleText, { color: '#DC2626' }]}>ADMIN</Text>
              </View>
              <View style={styles.demoCredentials}>
                <Text style={styles.demoEmail}>admin@keltankiq.com</Text>
                <Text style={styles.demoPassword}>Admin123!</Text>
              </View>
            </View>
            <View style={styles.demoDivider} />
            <View style={styles.demoRow}>
              <View style={[styles.demoRoleBadge, { backgroundColor: '#10B98122', borderColor: '#10B98144' }]}>
                <Text style={[styles.demoRoleText, { color: '#10B981' }]}>USER</Text>
              </View>
              <View style={styles.demoCredentials}>
                <Text style={styles.demoEmail}>user@keltankiq.com</Text>
                <Text style={styles.demoPassword}>User123!</Text>
              </View>
            </View>
          </View>
          {!configured && (
            <Text style={styles.noFirebaseNote}>
              Firebase not configured — add ENV vars to enable auth
            </Text>
          )}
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
            <Text style={styles.modalTitle}>Sign In Failed</Text>
            <Text style={styles.modalMessage}>{errorMsg}</Text>
            <Pressable
              style={styles.modalBtn}
              onPress={() => setErrorVisible(false)}
            >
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
    backgroundColor: '#0D1117',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  logoIconWrap: {
    marginBottom: 16,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  logoIconGradient: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoEmoji: {
    fontSize: 36,
  },
  logoTitle: {
    fontSize: 26,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#E6EDF3',
    letterSpacing: 2,
  },
  logoSubtitle: {
    fontSize: 10,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#4B5563',
    letterSpacing: 3,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#161B22',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#30363D',
    padding: 24,
    marginBottom: 24,
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: '#E6EDF3',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    marginBottom: 24,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#8B949E',
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D1117',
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
    height: 48,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: '#E6EDF3',
  },
  inputPassword: {
    paddingRight: 8,
  },
  eyeBtn: {
    padding: 4,
  },
  signInBtn: {
    borderRadius: 12,
    overflow: 'hidden',
    marginTop: 8,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  signInBtnGradient: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtnText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: '#0D1117',
    letterSpacing: 0.3,
  },
  createAccountRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: 20,
  },
  createAccountText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
  },
  createAccountLink: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: '#F59E0B',
  },
  demoSection: {
    alignItems: 'center',
    gap: 10,
  },
  demoTitle: {
    fontSize: 10,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#4B5563',
    letterSpacing: 2,
  },
  demoCard: {
    width: '100%',
    backgroundColor: '#161B22',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#21262D',
    overflow: 'hidden',
  },
  demoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  demoDivider: {
    height: 1,
    backgroundColor: '#21262D',
    marginHorizontal: 12,
  },
  demoRoleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    minWidth: 52,
    alignItems: 'center',
  },
  demoRoleText: {
    fontSize: 9,
    fontFamily: 'IBMPlexMono_700Bold',
    letterSpacing: 0.8,
  },
  demoCredentials: {
    gap: 2,
  },
  demoEmail: {
    fontSize: 12,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#8B949E',
  },
  demoPassword: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#4B5563',
  },
  noFirebaseNote: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: '#F59E0B',
    textAlign: 'center',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#161B22',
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
    color: '#E6EDF3',
  },
  modalMessage: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: '#8B949E',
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
    color: '#0D1117',
  },
});
