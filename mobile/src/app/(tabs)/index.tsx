import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Plus, Wifi, WifiOff } from 'lucide-react-native';
import {
  MOCK_TANKS,
  MOCK_ALERTS,
  Tank,
  TankAlert,
  getTankStatus,
  getTankTypeColor,
  getStatusColor,
  formatVolume,
  getSignalBars,
  formatRelativeTime,
} from '@/lib/tankData';
import { TankFill } from '@/components/TankFill';
import {
  isFirebaseConfigured,
  subscribeUserTanks,
  subscribeUserAlerts,
  subscribeSensors,
  subscribeAlerts,
} from '@/lib/firebase';
import { useAuthStore } from '@/lib/state/authStore';

function SignalIcon({ bars, online }: { bars: number; online: boolean }) {
  if (!online) {
    return <WifiOff size={12} color="#6B7280" />;
  }
  return (
    <View style={styles.signalBars}>
      {[1, 2, 3, 4].map((b) => (
        <View
          key={b}
          style={[
            styles.signalBar,
            {
              height: 3 + b * 2,
              backgroundColor: b <= bars ? '#10B981' : '#30363D',
            },
          ]}
        />
      ))}
    </View>
  );
}

function StatCard({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <View style={styles.statCard}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function TankCard({ tank }: { tank: Tank }) {
  const router = useRouter();
  const status = getTankStatus(tank);
  const statusColor = getStatusColor(status);
  const typeColor = getTankTypeColor(tank.type);
  const signalBars = getSignalBars(tank.signalStrength);
  const volume = formatVolume(tank.level, tank.capacity);
  const relTime = formatRelativeTime(tank.lastUpdated);

  return (
    <Pressable
      testID={`tank-card-${tank.id}`}
      onPress={() =>
        router.push({ pathname: '/tank-detail', params: { id: tank.id } })
      }
      style={({ pressed }) => [styles.tankCard, pressed && { opacity: 0.85 }]}
    >
      <LinearGradient
        colors={['#161B22', '#0F1419']}
        style={styles.tankCardGradient}
      >
        {/* Left: fill bar */}
        <TankFill
          level={tank.level}
          online={tank.online}
          width={44}
          height={100}
          showLabel
        />

        {/* Main info */}
        <View style={styles.tankInfo}>
          {/* Name row */}
          <View style={styles.tankNameRow}>
            <Text style={styles.tankName} numberOfLines={1}>
              {tank.name}
            </Text>
            <View style={[styles.typeBadge, { backgroundColor: `${typeColor}22`, borderColor: `${typeColor}44` }]}>
              <Text style={[styles.typeBadgeText, { color: typeColor }]}>
                {tank.type.toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Level + volume */}
          <View style={styles.levelRow}>
            <Text style={styles.levelValue}>{tank.online ? `${tank.level}` : '--'}</Text>
            <Text style={styles.levelUnit}>%</Text>
            <Text style={styles.volumeText}>
              {tank.online ? `${volume} L` : 'Offline'}
            </Text>
          </View>

          {/* Capacity bar */}
          <View style={styles.capacityBarBg}>
            <View
              style={[
                styles.capacityBarFill,
                {
                  width: `${tank.online ? tank.level : 0}%`,
                  backgroundColor: statusColor,
                },
              ]}
            />
            {/* Low alert marker */}
            <View
              style={[
                styles.alertMarker,
                { left: `${tank.lowAlert}%` as unknown as number },
              ]}
            />
          </View>

          {/* Footer */}
          <View style={styles.tankFooter}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {status}
            </Text>
            <Text style={styles.separator}>·</Text>
            <Text style={styles.updateTime}>{relTime}</Text>
            <View style={{ flex: 1 }} />
            <SignalIcon bars={signalBars} online={tank.online} />
          </View>
        </View>
      </LinearGradient>
    </Pressable>
  );
}

export default function DashboardScreen() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === 'admin';
  const firstName = user?.displayName?.split(' ')[0] ?? null;

  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [tanks, setTanks] = useState<Tank[]>(MOCK_TANKS);
  const [alerts, setAlerts] = useState<TankAlert[]>(MOCK_ALERTS);
  const router = useRouter();

  useEffect(() => {
    if (!isFirebaseConfigured()) return;

    let unsubSensors: (() => void) | undefined;
    let unsubAlerts: (() => void) | undefined;

    if (user) {
      // Use user-scoped subscriptions when logged in
      unsubSensors = subscribeUserTanks(
        user.uid,
        isAdmin,
        (liveTanks) => {
          if (liveTanks.length > 0) setTanks(liveTanks);
        },
        (connected) => setFirebaseConnected(connected)
      );
      unsubAlerts = subscribeUserAlerts(
        user.uid,
        isAdmin,
        (liveAlerts) => setAlerts(liveAlerts)
      );
    } else {
      // Fallback: show all sensors unauthenticated
      unsubSensors = subscribeSensors(
        (liveTanks) => {
          if (liveTanks.length > 0) setTanks(liveTanks);
        },
        (connected) => setFirebaseConnected(connected)
      );
      unsubAlerts = subscribeAlerts((liveAlerts) => setAlerts(liveAlerts));
    }

    return () => {
      unsubSensors?.();
      unsubAlerts?.();
    };
  }, [user?.uid, isAdmin]);

  const onlineCount = tanks.filter((t) => t.online).length;
  const alertCount = alerts.filter(
    (a) => a.type === 'critical' || a.type === 'low' || a.type === 'offline'
  ).length;

  const handleAddTank = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#0D1117" />
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>KEL TankIQ</Text>
            {firstName ? (
              <Text style={styles.headerSubtitle}>
                {isAdmin ? `Welcome, ${firstName}` : `Hi, ${firstName}`}
              </Text>
            ) : (
              <Text style={styles.headerSubtitle}>Industrial Monitor</Text>
            )}
          </View>
          <View style={styles.headerRight}>
            <View
              style={[
                styles.connectionDot,
                { backgroundColor: firebaseConnected ? '#10B981' : '#F59E0B' },
              ]}
            />
            <Text style={styles.connectionText}>
              {firebaseConnected ? 'Live' : isFirebaseConfigured() ? 'Connecting' : 'Demo'}
            </Text>
          </View>
        </View>

        {/* Stats row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={styles.statsRow}
        >
          <StatCard label="Total Tanks" value={tanks.length} color="#E6EDF3" />
          <StatCard label="Online" value={onlineCount} color="#10B981" />
          <StatCard label="Active Alerts" value={alertCount} color="#EF4444" />
          <StatCard
            label="Avg Level"
            value={onlineCount > 0 ? `${Math.round(tanks.filter((t) => t.online).reduce((s, t) => s + t.level, 0) / onlineCount)}%` : '--'}
            color="#F59E0B"
          />
        </ScrollView>

        {/* Section header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {isAdmin ? 'ALL TANKS' : 'MY TANKS'}
          </Text>
          <Text style={styles.sectionCount}>{tanks.length} units</Text>
        </View>

        {/* Tank list */}
        <ScrollView
          style={styles.tankList}
          contentContainerStyle={styles.tankListContent}
          showsVerticalScrollIndicator={false}
        >
          {tanks.map((tank) => (
            <TankCard key={tank.id} tank={tank} />
          ))}
          <View style={{ height: 100 }} />
        </ScrollView>

        {/* FAB */}
        <Pressable
          testID="add-tank-fab"
          onPress={handleAddTank}
          style={({ pressed }) => [styles.fab, pressed && { opacity: 0.8, transform: [{ scale: 0.95 }] }]}
        >
          <LinearGradient
            colors={['#F59E0B', '#D97706']}
            style={styles.fabGradient}
          >
            <Plus size={24} color="#0D1117" strokeWidth={2.5} />
          </LinearGradient>
        </Pressable>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  headerSubtitle: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: '#8B949E',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#161B22',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#30363D',
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  connectionText: {
    fontSize: 12,
    fontFamily: 'IBMPlexMono_500Medium',
    color: '#8B949E',
  },
  statsRow: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 10,
  },
  statCard: {
    backgroundColor: '#161B22',
    borderWidth: 1,
    borderColor: '#21262D',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    minWidth: 90,
  },
  statValue: {
    fontSize: 22,
    fontFamily: 'IBMPlexMono_700Bold',
    letterSpacing: 0.5,
  },
  statLabel: {
    fontSize: 10,
    fontFamily: 'Inter_500Medium',
    color: '#8B949E',
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 8,
    paddingTop: 4,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#8B949E',
    letterSpacing: 2,
  },
  sectionCount: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#4B5563',
  },
  tankList: {
    flex: 1,
  },
  tankListContent: {
    paddingHorizontal: 16,
    gap: 10,
  },
  tankCard: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#21262D',
  },
  tankCardGradient: {
    flexDirection: 'row',
    padding: 14,
    gap: 14,
    alignItems: 'center',
  },
  tankInfo: {
    flex: 1,
    gap: 6,
  },
  tankNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tankName: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: '#E6EDF3',
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  typeBadgeText: {
    fontSize: 9,
    fontFamily: 'IBMPlexMono_700Bold',
    letterSpacing: 0.8,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  levelValue: {
    fontSize: 28,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#E6EDF3',
    lineHeight: 32,
  },
  levelUnit: {
    fontSize: 14,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#8B949E',
    marginBottom: 2,
  },
  volumeText: {
    fontSize: 13,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#8B949E',
    marginLeft: 8,
    marginBottom: 2,
  },
  capacityBarBg: {
    height: 4,
    backgroundColor: '#21262D',
    borderRadius: 2,
    overflow: 'visible',
    position: 'relative',
  },
  capacityBarFill: {
    height: 4,
    borderRadius: 2,
    maxWidth: '100%',
  },
  alertMarker: {
    position: 'absolute',
    top: -3,
    width: 2,
    height: 10,
    backgroundColor: '#F59E0B',
    borderRadius: 1,
    marginLeft: -1,
  },
  tankFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    letterSpacing: 0.3,
  },
  separator: {
    color: '#30363D',
    fontSize: 12,
  },
  updateTime: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: '#4B5563',
  },
  signalBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  signalBar: {
    width: 3,
    borderRadius: 1,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    borderRadius: 28,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  fabGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
