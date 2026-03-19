import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Edit3,
  Wifi,
  WifiOff,
  Thermometer,
  Activity,
} from 'lucide-react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolateColor,
  useDerivedValue,
} from 'react-native-reanimated';
import { ref, onValue, off } from 'firebase/database';
import { getFirebaseDB, isFirebaseConfigured, subscribeHistory } from '@/lib/firebase';
import {
  MOCK_TANKS,
  Tank,
  getTankStatus,
  getTankTypeColor,
  getStatusColor,
  formatVolume,
  getSignalBars,
  formatRelativeTime,
  getFillColor,
} from '@/lib/tankData';

// Large animated tank fill for detail view
function LargeTankFill({ level, online }: { level: number; online: boolean }) {
  const fillPercent = useSharedValue(0);
  const waveOffset = useSharedValue(0);

  useEffect(() => {
    fillPercent.value = withTiming(online ? level / 100 : 0, {
      duration: 1400,
      easing: Easing.out(Easing.cubic),
    });
  }, [level, online]);

  useEffect(() => {
    waveOffset.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, []);

  const fillColor = useDerivedValue(() =>
    interpolateColor(
      fillPercent.value,
      [0, 0.15, 0.25, 1],
      ['#EF4444', '#EF4444', '#F59E0B', '#10B981']
    )
  );

  const HEIGHT = 220;
  const WIDTH = 100;

  const fillStyle = useAnimatedStyle(() => {
    const waveAmplitude = 4;
    const waveY = waveOffset.value * waveAmplitude;
    return {
      height: fillPercent.value * HEIGHT + waveY,
      backgroundColor: fillColor.value,
    };
  });

  const displayColor = online ? getFillColor(level) : '#4B5563';

  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <View style={[largeTankStyles.body, { width: WIDTH, height: HEIGHT }]}>
        <View style={largeTankStyles.bg} />
        {/* Tick marks at 25/50/75 */}
        {[25, 50, 75].map((tick) => (
          <View key={tick} style={[largeTankStyles.tick, { bottom: (tick / 100) * HEIGHT - 0.5 }]}>
            <View style={largeTankStyles.tickLine} />
            <Text style={largeTankStyles.tickLabel}>{tick}%</Text>
          </View>
        ))}
        <Animated.View style={[largeTankStyles.fill, { width: WIDTH - 6 }, fillStyle]} />
        <View style={[largeTankStyles.shine, { width: WIDTH * 0.25, height: HEIGHT }]} />
        <View style={[largeTankStyles.border, { width: WIDTH, height: HEIGHT }]} />
      </View>
      <Text style={[largeTankStyles.pct, { color: displayColor }]}>
        {online ? `${level}%` : '--'}
      </Text>
    </View>
  );
}

const largeTankStyles = StyleSheet.create({
  body: {
    borderRadius: 14,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'flex-end',
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#5A5A5A',
  },
  tick: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 5,
  },
  tickLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#30363D',
  },
  tickLabel: {
    fontSize: 9,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#4B5563',
    paddingHorizontal: 4,
    zIndex: 6,
  },
  fill: {
    borderRadius: 10,
    marginHorizontal: 3,
    zIndex: 1,
  },
  shine: {
    position: 'absolute',
    top: 0,
    left: 6,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: 6,
    zIndex: 3,
  },
  border: {
    position: 'absolute',
    top: 0,
    left: 0,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#30363D',
    zIndex: 4,
  },
  pct: {
    fontSize: 18,
    fontFamily: 'IBMPlexMono_700Bold',
    letterSpacing: 1,
  },
});

function LevelHistoryChart({
  points,
  lowAlert,
  highAlert,
}: {
  points: { level: number; timestamp: Date }[];
  lowAlert: number;
  highAlert: number;
}) {
  const CHART_HEIGHT = 140;
  const BAR_COUNT = 10;

  // Take last BAR_COUNT points, most recent on the right
  const displayPoints = points.slice(-BAR_COUNT);

  if (displayPoints.length === 0) {
    return (
      <View style={historyStyles.empty}>
        <Activity size={28} color="#30363D" />
        <Text style={historyStyles.emptyTitle}>No History Yet</Text>
        <Text style={historyStyles.emptySubtitle}>
          Data will appear here once your ESP32 starts sending readings
        </Text>
      </View>
    );
  }

  const getBarColor = (level: number) => {
    if (level <= lowAlert * 0.6) return '#EF4444';
    if (level <= lowAlert) return '#F59E0B';
    if (level >= highAlert) return '#3B82F6';
    return '#10B981';
  };

  const formatTime = (date: Date) => {
    const diff = Math.floor((Date.now() - date.getTime()) / 60000);
    if (diff < 1) return 'now';
    if (diff < 60) return `${diff}m`;
    return `${Math.floor(diff / 60)}h`;
  };

  const lowAlertY = ((100 - lowAlert) / 100) * CHART_HEIGHT;

  return (
    <View style={historyStyles.wrapper}>
      {/* Y-axis labels */}
      <View style={historyStyles.yAxis}>
        {[100, 75, 50, 25, 0].map((v) => (
          <Text key={v} style={historyStyles.yLabel}>{v}%</Text>
        ))}
      </View>

      {/* Chart area */}
      <View style={[historyStyles.chartArea, { height: CHART_HEIGHT }]}>
        {/* Background grid lines */}
        {[0, 25, 50, 75, 100].map((v) => (
          <View
            key={v}
            style={[
              historyStyles.gridLine,
              { top: ((100 - v) / 100) * CHART_HEIGHT },
            ]}
          />
        ))}

        {/* Low alert threshold line */}
        <View
          style={[
            historyStyles.thresholdLine,
            {
              top: lowAlertY,
              borderColor: '#F59E0B',
            },
          ]}
        >
          <View style={[historyStyles.thresholdBadge, { backgroundColor: '#F59E0B22', borderColor: '#F59E0B44' }]}>
            <Text style={[historyStyles.thresholdBadgeText, { color: '#F59E0B' }]}>LOW</Text>
          </View>
        </View>

        {/* Bars */}
        <View style={historyStyles.barsRow}>
          {displayPoints.map((pt, i) => {
            const barH = Math.max(3, (pt.level / 100) * CHART_HEIGHT);
            const color = getBarColor(pt.level);
            const isLatest = i === displayPoints.length - 1;
            return (
              <View key={i} style={historyStyles.barCol}>
                <Text style={[historyStyles.barValue, { color }]}>
                  {pt.level}%
                </Text>
                <View style={historyStyles.barTrack}>
                  <View
                    style={[
                      historyStyles.barFill,
                      {
                        height: barH,
                        backgroundColor: color,
                        opacity: isLatest ? 1 : 0.65,
                        borderWidth: isLatest ? 1 : 0,
                        borderColor: color,
                        shadowColor: isLatest ? color : 'transparent',
                        shadowOffset: { width: 0, height: 0 },
                        shadowOpacity: isLatest ? 0.8 : 0,
                        shadowRadius: 6,
                        elevation: isLatest ? 4 : 0,
                      },
                    ]}
                  />
                </View>
                <Text style={[historyStyles.timeLabel, isLatest && { color: '#FFFFFF', fontFamily: 'IBMPlexMono_700Bold' }]}>
                  {isLatest ? 'now' : formatTime(pt.timestamp)}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const historyStyles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    paddingTop: 8,
    paddingBottom: 4,
    gap: 6,
  },
  yAxis: {
    width: 30,
    justifyContent: 'space-between',
    paddingBottom: 20,
    paddingTop: 16,
  },
  yLabel: {
    fontSize: 8,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#4B5563',
    textAlign: 'right',
  },
  chartArea: {
    flex: 1,
    position: 'relative',
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: '#30363D',
    opacity: 0.5,
  },
  thresholdLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    zIndex: 2,
  },
  thresholdBadge: {
    position: 'absolute',
    right: 0,
    top: -9,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
    borderWidth: 1,
  },
  thresholdBadgeText: {
    fontSize: 7,
    fontFamily: 'IBMPlexMono_700Bold',
    letterSpacing: 0.5,
  },
  barsRow: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    top: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: '100%',
  },
  barValue: {
    fontSize: 7,
    fontFamily: 'IBMPlexMono_700Bold',
    marginBottom: 2,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '100%',
    borderRadius: 4,
    minHeight: 3,
  },
  timeLabel: {
    fontSize: 8,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#4B5563',
    marginTop: 4,
    position: 'absolute',
    bottom: -18,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  emptySubtitle: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
});

function StatBox({
  label,
  value,
  unit,
  color,
}: {
  label: string;
  value: string;
  unit?: string;
  color?: string;
}) {
  return (
    <View style={detailStyles.statBox}>
      <Text style={detailStyles.statBoxLabel}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
        <Text style={[detailStyles.statBoxValue, color ? { color } : null]}>{value}</Text>
        {unit ? <Text style={detailStyles.statBoxUnit}>{unit}</Text> : null}
      </View>
    </View>
  );
}

export default function TankDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();

  const [tank, setTank] = useState<Tank | null>(null);
  const [historyPoints, setHistoryPoints] = useState<{ level: number; timestamp: Date }[]>([]);

  useEffect(() => {
    if (!id || !isFirebaseConfigured()) return;
    const unsub = subscribeHistory(id, (points: { level: number; timestamp: Date }[]) => {
      setHistoryPoints(points);
    });
    return unsub;
  }, [id]);

  useEffect(() => {
    if (!id) return;

    if (!isFirebaseConfigured()) {
      setTank(MOCK_TANKS.find((t) => t.id === id) ?? MOCK_TANKS[0]);
      return;
    }

    const db = getFirebaseDB();
    if (!db) {
      setTank(MOCK_TANKS.find((t) => t.id === id) ?? MOCK_TANKS[0]);
      return;
    }

    const sensorRef = ref(db, 'sensors/' + id);
    onValue(
      sensorRef,
      (snap) => {
        const raw = snap.val();
        if (raw) {
          const ts = raw.timestamp ? new Date(raw.timestamp) : new Date();
          const level = typeof raw.level === 'number' ? Math.round(raw.level) : 0;
          setTank({
            id,
            name: raw.name || id,
            type: raw.type || 'Other',
            level,
            capacity: raw.capacity || 1000,
            sensorId: id,
            lowAlert: raw.lowAlert ?? 20,
            highAlert: raw.highAlert ?? 90,
            lastUpdated: ts,
            signalStrength: typeof raw.signal === 'number' ? raw.signal : 0,
            online: raw.status !== 'offline' && (Date.now() - ts.getTime()) < 60000,
          });
        } else {
          // id not found in Firebase, fall back to mock
          setTank(MOCK_TANKS.find((t) => t.id === id) ?? MOCK_TANKS[0]);
        }
      },
      (err) => {
        console.warn('[TankDetail] Firebase error:', err);
        setTank(MOCK_TANKS.find((t) => t.id === id) ?? MOCK_TANKS[0]);
      }
    );

    return () => {
      off(sensorRef);
    };
  }, [id]);

  if (!tank) {
    return (
      <SafeAreaView style={detailStyles.safeArea} edges={['top']}>
        <View style={detailStyles.header}>
          <Pressable
            testID="back-button"
            onPress={() => router.back()}
            style={({ pressed }) => [detailStyles.backBtn, pressed && { opacity: 0.6 }]}
          >
            <ArrowLeft size={22} color="#F59E0B" />
          </Pressable>
          <View style={{ flex: 1 }} />
          <View style={detailStyles.editBtn} />
        </View>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} testID="loading-indicator">
          <ActivityIndicator size="large" color="#F59E0B" />
        </View>
      </SafeAreaView>
    );
  }

  const status = getTankStatus(tank);
  const statusColor = getStatusColor(status);
  const typeColor = getTankTypeColor(tank.type);
  const signalBars = getSignalBars(tank.signalStrength);
  const volume = formatVolume(tank.level, tank.capacity);
  const relTime = formatRelativeTime(tank.lastUpdated);

  return (
    <SafeAreaView style={detailStyles.safeArea} edges={['top']}>
      {/* Custom header */}
      <View style={detailStyles.header}>
        <Pressable
          testID="back-button"
          onPress={() => router.back()}
          style={({ pressed }) => [detailStyles.backBtn, pressed && { opacity: 0.6 }]}
        >
          <ArrowLeft size={22} color="#F59E0B" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={detailStyles.headerTitle} numberOfLines={1}>{tank.name}</Text>
          <View style={[detailStyles.typeBadge, { backgroundColor: `${typeColor}22`, borderColor: `${typeColor}44` }]}>
            <Text style={[detailStyles.typeBadgeText, { color: '#FFFFFF' }]}>{tank.type.toUpperCase()}</Text>
          </View>
        </View>
        <Pressable
          testID="edit-button"
          onPress={() => router.push({ pathname: '/edit-tank', params: { id: tank.id } })}
          style={({ pressed }) => [detailStyles.editBtn, pressed && { opacity: 0.6 }]}
        >
          <Edit3 size={18} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        style={detailStyles.scroll}
        contentContainerStyle={detailStyles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Main visualization */}
        <LinearGradient colors={['#252525', '#0F1419']} style={detailStyles.vizCard}>
          <LargeTankFill level={tank.level} online={tank.online} />

          {/* Status + signal */}
          <View style={detailStyles.vizMeta}>
            <View style={[detailStyles.statusPill, { backgroundColor: `${statusColor}22`, borderColor: `${statusColor}44` }]}>
              <View style={[detailStyles.statusDot, { backgroundColor: statusColor }]} />
              <Text style={[detailStyles.statusText, { color: statusColor }]}>{status}</Text>
            </View>
            <View style={detailStyles.signalWrap}>
              {tank.online ? (
                <>
                  <View style={detailStyles.signalBars}>
                    {[1, 2, 3, 4].map((b) => (
                      <View key={b} style={[detailStyles.signalBar, { height: 3 + b * 2, backgroundColor: b <= signalBars ? '#10B981' : '#30363D' }]} />
                    ))}
                  </View>
                  <Text style={detailStyles.signalText}>{tank.signalStrength} dBm</Text>
                </>
              ) : (
                <>
                  <WifiOff size={14} color="#E0E0E0" />
                  <Text style={detailStyles.signalText}>Offline</Text>
                </>
              )}
            </View>
          </View>
        </LinearGradient>

        {/* Stats grid */}
        <View style={detailStyles.statsGrid}>
          <StatBox label="LEVEL" value={tank.online ? `${tank.level}` : '--'} unit="%" color={statusColor} />
          <StatBox label="VOLUME" value={tank.online ? volume : '--'} unit="L" />
          <StatBox label="CAPACITY" value={tank.capacity.toLocaleString()} unit="L" />
          <StatBox label="LAST UPDATE" value={relTime} />
        </View>

        {/* Alert thresholds */}
        <View style={detailStyles.sectionHeader}>
          <Activity size={14} color="#FFFFFF" />
          <Text style={detailStyles.sectionTitle}>ALERT THRESHOLDS</Text>
        </View>
        <View style={detailStyles.card}>
          <View style={detailStyles.thresholdRow}>
            <View style={[detailStyles.thresholdDot, { backgroundColor: '#F59E0B' }]} />
            <Text style={detailStyles.thresholdLabel}>Low Alert</Text>
            <Text style={detailStyles.thresholdValue}>{tank.lowAlert}%</Text>
            <Text style={detailStyles.thresholdVolume}>
              ({formatVolume(tank.lowAlert, tank.capacity)} L)
            </Text>
          </View>
          <View style={detailStyles.divider} />
          <View style={detailStyles.thresholdRow}>
            <View style={[detailStyles.thresholdDot, { backgroundColor: '#EF4444' }]} />
            <Text style={detailStyles.thresholdLabel}>Critical</Text>
            <Text style={detailStyles.thresholdValue}>{Math.round(tank.lowAlert * 0.6)}%</Text>
            <Text style={detailStyles.thresholdVolume}>
              ({formatVolume(Math.round(tank.lowAlert * 0.6), tank.capacity)} L)
            </Text>
          </View>
          <View style={detailStyles.divider} />
          <View style={detailStyles.thresholdRow}>
            <View style={[detailStyles.thresholdDot, { backgroundColor: '#3B82F6' }]} />
            <Text style={detailStyles.thresholdLabel}>High Alert</Text>
            <Text style={detailStyles.thresholdValue}>{tank.highAlert}%</Text>
            <Text style={detailStyles.thresholdVolume}>
              ({formatVolume(tank.highAlert, tank.capacity)} L)
            </Text>
          </View>
        </View>

        {/* Sensor info */}
        <View style={detailStyles.sectionHeader}>
          <Thermometer size={14} color="#FFFFFF" />
          <Text style={detailStyles.sectionTitle}>SENSOR</Text>
        </View>
        <View style={detailStyles.card}>
          <View style={detailStyles.sensorRow}>
            <Text style={detailStyles.sensorLabel}>Sensor ID</Text>
            <Text style={detailStyles.sensorValue}>{tank.sensorId}</Text>
          </View>
          <View style={detailStyles.divider} />
          <View style={detailStyles.sensorRow}>
            <Text style={detailStyles.sensorLabel}>Protocol</Text>
            <Text style={detailStyles.sensorValue}>ESP32 / HC-SR04</Text>
          </View>
          <View style={detailStyles.divider} />
          <View style={detailStyles.sensorRow}>
            <Text style={detailStyles.sensorLabel}>Connection</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {tank.online ? (
                <Wifi size={12} color="#10B981" />
              ) : (
                <WifiOff size={12} color="#E0E0E0" />
              )}
              <Text style={[detailStyles.sensorValue, { color: tank.online ? '#10B981' : '#E0E0E0' }]}>
                {tank.online ? `${tank.signalStrength} dBm` : 'Offline'}
              </Text>
            </View>
          </View>
        </View>

        {/* History chart */}
        <View style={detailStyles.sectionHeader}>
          <Activity size={14} color="#FFFFFF" />
          <Text style={detailStyles.sectionTitle}>LEVEL HISTORY</Text>
          <Text style={{ fontSize: 10, fontFamily: 'IBMPlexMono_400Regular', color: '#4B5563', marginLeft: 'auto' }}>
            last {historyPoints.length} readings
          </Text>
        </View>
        <View style={[detailStyles.card, { padding: 12 }]}>
          <LevelHistoryChart
            points={historyPoints}
            lowAlert={tank.lowAlert}
            highAlert={tank.highAlert}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const detailStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#5A5A5A',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#5A5A5A',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: '#30363D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: '#FFFFFF',
  },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    marginTop: 3,
  },
  typeBadgeText: {
    fontSize: 9,
    fontFamily: 'IBMPlexMono_700Bold',
    letterSpacing: 0.8,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: '#30363D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  vizCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#5A5A5A',
    padding: 20,
    alignItems: 'center',
    gap: 16,
    marginBottom: 12,
  },
  vizMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
  },
  signalWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  signalBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  signalBar: {
    width: 4,
    borderRadius: 1,
  },
  signalText: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#E0E0E0',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#252525',
    borderWidth: 1,
    borderColor: '#5A5A5A',
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  statBoxLabel: {
    fontSize: 10,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#FFFFFF',
    letterSpacing: 1.5,
  },
  statBoxValue: {
    fontSize: 20,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#FFFFFF',
  },
  statBoxUnit: {
    fontSize: 12,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#FFFFFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  card: {
    backgroundColor: '#252525',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#5A5A5A',
    marginBottom: 12,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    backgroundColor: '#5A5A5A',
    marginHorizontal: 14,
  },
  thresholdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
  },
  thresholdDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  thresholdLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  thresholdValue: {
    fontSize: 14,
    fontFamily: 'IBMPlexMono_700Bold',
    color: '#FFFFFF',
  },
  thresholdVolume: {
    fontSize: 12,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#E0E0E0',
  },
  sensorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  sensorLabel: {
    fontSize: 13,
    fontFamily: 'Inter_700Bold',
    color: '#FFFFFF',
  },
  sensorValue: {
    fontSize: 13,
    fontFamily: 'IBMPlexMono_400Regular',
    color: '#FFFFFF',
  },
});
