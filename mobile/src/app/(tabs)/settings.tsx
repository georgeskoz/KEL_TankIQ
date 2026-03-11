import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Switch,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Wifi,
  Bell,
  Volume2,
  Clock,
  Gauge,
  Info,
  ChevronRight,
} from 'lucide-react-native';
import { isFirebaseConfigured, subscribeSensors } from '@/lib/firebase';

function SettingRow({
  icon,
  label,
  value,
  onPress,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string;
  onPress?: () => void;
  children?: React.ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.settingRow, pressed && onPress ? { opacity: 0.7 } : null]}
    >
      <View style={styles.settingIcon}>{icon}</View>
      <Text style={styles.settingLabel}>{label}</Text>
      <View style={styles.settingRight}>
        {value ? <Text style={styles.settingValue}>{value}</Text> : null}
        {children}
        {onPress ? <ChevronRight size={14} color="#4B5563" /> : null}
      </View>
    </Pressable>
  );
}

function SectionHeader({ title }: { title: string }) {
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

export default function SettingsScreen() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundAlertsEnabled, setSoundAlertsEnabled] = useState(false);
  const [updateInterval, setUpdateInterval] = useState<'5s' | '10s' | '30s' | '1m'>('10s');
  const [units, setUnits] = useState<'%' | 'Liters' | 'Gallons'>('Liters');
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const configured = isFirebaseConfigured();

  useEffect(() => {
    if (!configured) return;
    const unsub = subscribeSensors(
      () => {},
      (connected) => setFirebaseConnected(connected)
    );
    return unsub;
  }, [configured]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.container}>
        <LinearGradient
          colors={['#161B22', '#0D1117']}
          style={styles.header}
        >
          <Text style={styles.headerTitle}>Settings</Text>
        </LinearGradient>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Firebase status */}
          <SectionHeader title="CONNECTION" />
          <View style={styles.card}>
            <View style={styles.firebaseStatus}>
              <View style={styles.firebaseLeft}>
                <Wifi size={18} color={firebaseConnected ? '#10B981' : '#6B7280'} />
                <View>
                  <Text style={styles.firebaseTitle}>Firebase Realtime DB</Text>
                  <Text style={[styles.firebaseSubtitle, { color: firebaseConnected ? '#10B981' : configured ? '#F59E0B' : '#6B7280' }]}>
                    {firebaseConnected ? 'Connected — Live data' : configured ? 'Connecting...' : 'Add ENV vars to connect'}
                  </Text>
                </View>
              </View>
              <View style={[styles.statusPill, { backgroundColor: firebaseConnected ? '#10B98122' : configured ? '#F59E0B22' : '#6B728022', borderColor: firebaseConnected ? '#10B98144' : configured ? '#F59E0B44' : '#6B728044' }]}>
                <Text style={[styles.statusPillText, { color: firebaseConnected ? '#10B981' : configured ? '#F59E0B' : '#6B7280' }]}>
                  {firebaseConnected ? 'LIVE' : configured ? 'WAIT' : 'DEMO'}
                </Text>
              </View>
            </View>
          </View>

          {/* Update interval */}
          <SectionHeader title="DATA" />
          <View style={styles.card}>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Clock size={16} color="#8B949E" />
              </View>
              <Text style={styles.settingLabel}>Update Interval</Text>
              <View style={styles.segmentRow}>
                {(['5s', '10s', '30s', '1m'] as const).map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setUpdateInterval(v)}
                    style={[
                      styles.segment,
                      updateInterval === v && styles.segmentActive,
                    ]}
                  >
                    <Text style={[styles.segmentText, updateInterval === v && styles.segmentTextActive]}>
                      {v}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Gauge size={16} color="#8B949E" />
              </View>
              <Text style={styles.settingLabel}>Units</Text>
              <View style={styles.segmentRow}>
                {(['%', 'Liters', 'Gallons'] as const).map((v) => (
                  <Pressable
                    key={v}
                    onPress={() => setUnits(v)}
                    style={[
                      styles.segment,
                      units === v && styles.segmentActive,
                    ]}
                  >
                    <Text style={[styles.segmentText, units === v && styles.segmentTextActive]}>
                      {v}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* Notifications */}
          <SectionHeader title="NOTIFICATIONS" />
          <View style={styles.card}>
            <SettingRow
              icon={<Bell size={16} color="#8B949E" />}
              label="Push Notifications"
            >
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: '#30363D', true: '#F59E0B44' }}
                thumbColor={notificationsEnabled ? '#F59E0B' : '#4B5563'}
              />
            </SettingRow>

            <View style={styles.divider} />

            <SettingRow
              icon={<Volume2 size={16} color="#8B949E" />}
              label="Sound Alerts"
            >
              <Switch
                value={soundAlertsEnabled}
                onValueChange={setSoundAlertsEnabled}
                trackColor={{ false: '#30363D', true: '#F59E0B44' }}
                thumbColor={soundAlertsEnabled ? '#F59E0B' : '#4B5563'}
              />
            </SettingRow>
          </View>

          {/* About */}
          <SectionHeader title="ABOUT" />
          <View style={styles.card}>
            <SettingRow
              icon={<Info size={16} color="#8B949E" />}
              label="App Version"
              value="1.0.0"
            />
            <View style={styles.divider} />
            <View style={styles.aboutSection}>
              <Text style={styles.aboutTitle}>KEL TankIQ</Text>
              <Text style={styles.aboutSubtitle}>Professional Tank Monitoring System</Text>
              <Text style={styles.aboutBody}>
                Real-time IoT monitoring for ESP32 ultrasonic sensors. Monitor water, diesel, oil, and fuel tanks from anywhere.
              </Text>
              <Text style={styles.aboutFooter}>© 2025 KEL Industrial Systems</Text>
            </View>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0D1117',
  },
  container: {
    flex: 1,
    backgroundColor: '#0D1117',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#21262D',
  },
  headerTitle: {
    fontSize: 22,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#E6EDF3',
    letterSpacing: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#8B949E',
    letterSpacing: 2,
    marginBottom: 8,
    marginLeft: 2,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#161B22',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#21262D',
    marginBottom: 16,
    overflow: 'hidden',
  },
  firebaseStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 12,
  },
  firebaseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  firebaseTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: '#E6EDF3',
  },
  firebaseSubtitle: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 10,
    fontFamily: 'IBMPlexMono_700Bold',
    letterSpacing: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  settingIcon: {
    width: 28,
    alignItems: 'center',
  },
  settingLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: '#E6EDF3',
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  settingValue: {
    fontSize: 13,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#8B949E',
  },
  divider: {
    height: 1,
    backgroundColor: '#21262D',
    marginHorizontal: 14,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: '#0D1117',
    borderRadius: 8,
    padding: 2,
    gap: 2,
  },
  segment: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  segmentActive: {
    backgroundColor: '#F59E0B',
  },
  segmentText: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_500Medium',
    color: '#6B7280',
  },
  segmentTextActive: {
    color: '#0D1117',
  },
  aboutSection: {
    padding: 16,
    gap: 4,
  },
  aboutTitle: {
    fontSize: 16,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#F59E0B',
    letterSpacing: 1,
  },
  aboutSubtitle: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: '#8B949E',
    marginBottom: 8,
  },
  aboutBody: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: '#6B7280',
    lineHeight: 20,
  },
  aboutFooter: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#4B5563',
    marginTop: 8,
  },
});
