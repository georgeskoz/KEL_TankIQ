import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import { getDatabase, ref, onValue, off, Database } from 'firebase/database';
import { Tank, TankAlert, TankType, TankStatus } from './tankData';

// Firebase config from EXPO_PUBLIC_* env vars
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.EXPO_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export function isFirebaseConfigured(): boolean {
  return !!(
    firebaseConfig.apiKey &&
    firebaseConfig.databaseURL &&
    firebaseConfig.projectId &&
    firebaseConfig.apiKey !== 'undefined'
  );
}

let app: FirebaseApp | null = null;
let db: Database | null = null;

export function getFirebaseDB(): Database | null {
  if (!isFirebaseConfigured()) return null;
  if (db) return db;
  try {
    if (getApps().length === 0) {
      app = initializeApp(firebaseConfig as any);
    } else {
      app = getApps()[0];
    }
    db = getDatabase(app);
    return db;
  } catch (e) {
    console.warn('[Firebase] Init failed:', e);
    return null;
  }
}

// Convert raw Firebase sensor data to Tank type
function parseSensor(id: string, raw: any): Tank {
  const type = (raw.type as TankType) || 'Other';
  const level = typeof raw.level === 'number' ? Math.round(raw.level) : 0;
  const signal = typeof raw.signal === 'number' ? raw.signal : 0;
  const ts = raw.timestamp ? new Date(raw.timestamp) : new Date();
  const isOnline = raw.status !== 'offline' && (Date.now() - ts.getTime()) < 60000;

  return {
    id,
    name: raw.name || id,
    type,
    level,
    capacity: raw.capacity || 1000,
    sensorId: id,
    lowAlert: 20,
    highAlert: 90,
    lastUpdated: ts,
    signalStrength: signal,
    online: isOnline,
  };
}

// Convert raw Firebase alert data to TankAlert type
function parseAlert(id: string, raw: any): TankAlert {
  const severity = raw.severity as 'critical' | 'low' | 'high' | 'offline';
  let type: TankAlert['type'] = severity || 'low';

  return {
    id,
    tankId: raw.tankId || '',
    tankName: raw.tankName || raw.tankId || '',
    type,
    level: typeof raw.level === 'number' ? raw.level : 0,
    timestamp: raw.timestamp ? new Date(raw.timestamp) : new Date(),
    message: raw.message || `${raw.tankName}: ${severity} alert`,
  };
}

// Subscribe to all sensors
export function subscribeSensors(
  onData: (tanks: Tank[]) => void,
  onConnected: (connected: boolean) => void
): () => void {
  const database = getFirebaseDB();
  if (!database) {
    onConnected(false);
    return () => {};
  }

  const sensorsRef = ref(database, 'sensors');
  const connectedRef = ref(database, '.info/connected');

  const connectedUnsubscribe = onValue(connectedRef, (snap) => {
    onConnected(snap.val() === true);
  });

  const dataUnsubscribe = onValue(sensorsRef, (snap) => {
    const val = snap.val();
    if (!val) {
      onData([]);
      return;
    }
    const tanks = Object.entries(val).map(([id, raw]) => parseSensor(id, raw));
    onData(tanks);
  }, (err) => {
    console.warn('[Firebase] Sensors error:', err);
    onConnected(false);
  });

  return () => {
    off(sensorsRef);
    off(connectedRef);
  };
}

// Subscribe to alerts (latest 20)
export function subscribeAlerts(
  onData: (alerts: TankAlert[]) => void
): () => void {
  const database = getFirebaseDB();
  if (!database) return () => {};

  const alertsRef = ref(database, 'alerts');

  onValue(alertsRef, (snap) => {
    const val = snap.val();
    if (!val) {
      onData([]);
      return;
    }
    const alerts = Object.entries(val)
      .map(([id, raw]) => parseAlert(id, raw))
      .filter((a) => !['restored'].includes(a.type))
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, 20);
    onData(alerts);
  });

  return () => {
    off(alertsRef);
  };
}

// Subscribe to a single sensor's history (last 8 hours)
export function subscribeHistory(
  tankId: string,
  onData: (points: { level: number; timestamp: Date }[]) => void
): () => void {
  const database = getFirebaseDB();
  if (!database) return () => {};

  const histRef = ref(database, `history/${tankId}`);
  const cutoff = Date.now() - 8 * 60 * 60 * 1000;

  onValue(histRef, (snap) => {
    const val = snap.val();
    if (!val) {
      onData([]);
      return;
    }
    const points = Object.values(val as Record<string, any>)
      .filter((p: any) => p.timestamp && p.timestamp > cutoff)
      .map((p: any) => ({ level: p.level, timestamp: new Date(p.timestamp) }))
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    onData(points);
  });

  return () => {
    off(histRef);
  };
}
