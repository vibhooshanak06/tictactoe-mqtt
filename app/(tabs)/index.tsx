import 'react-native-get-random-values';
import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Pressable,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { connectMQTT, sendMove, resetGame, setMode } from '../../mqtt';

const { width } = Dimensions.get('window');
const CELL_SIZE = (width - 80) / 3;

const C = {
  bg: '#FDF6EC',
  card: '#FFFFFF',
  border: '#E8DDD0',
  x: '#E05C5C',
  o: '#4A90D9',
  accent: '#F5A623',
  win: '#27AE60',
  draw: '#8E8E93',
  text: '#2C2C2E',
  muted: '#8E8E93',
  shadow: '#C8B89A',
};

function Cell({ value, onPress }: { value: string; onPress: () => void }) {
  const scaleAnim = useRef(new Animated.Value(0.6)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (value) {
      Animated.parallel([
        Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, friction: 6, tension: 140 }),
        Animated.timing(opacityAnim, { toValue: 1, duration: 150, useNativeDriver: true }),
      ]).start();
    } else {
      scaleAnim.setValue(0.6);
      opacityAnim.setValue(0);
    }
  }, [value]);

  const isX = value === 'X';
  const isO = value === 'O';

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.8} style={styles.cellTouch}>
      <View style={[styles.cell, value && { borderColor: isX ? C.x : C.o }]}>
        <Animated.Text
          style={[
            styles.cellText,
            isX && { color: C.x },
            isO && { color: C.o },
            { transform: [{ scale: scaleAnim }], opacity: opacityAnim },
          ]}
        >
          {value}
        </Animated.Text>
      </View>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const [board, setBoard] = useState<string[]>(Array(9).fill(''));
  const [status, setStatus] = useState('Select Mode');
  const [mode, setModeState] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    connectMQTT((topic: string, msg: string) => {
      if (topic.includes('state')) setBoard(msg.split(','));
      if (topic.includes('status')) {
        setStatus(msg);
        if (msg.includes('WINS') || msg === 'DRAW') {
          setTimeout(() => { resetGame(); setStatus('New Game'); }, 4000);
        }
      }
    });
  }, []);

  const chooseMode = (m: string) => {
    setModeState(m);
    setMode(m);
    setStatus(m === 'AI' ? 'You vs AI' : '2 Player Mode');
  };

  const isWin = status.includes('WINS');
  const isDraw = status === 'DRAW';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={C.bg} />

      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }], alignItems: 'center', width: '100%' }}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.tagline}>MQTT LIVE</Text>
          <Text style={styles.title}>Tic Tac Toe</Text>
        </View>

        {/* Status pill */}
        <View style={[
          styles.statusPill,
          isWin && { backgroundColor: C.win },
          isDraw && { backgroundColor: C.draw },
        ]}>
          <Text style={[styles.statusText, (isWin || isDraw) && { color: '#fff' }]}>
            {status}
          </Text>
        </View>

        {/* Mode selector */}
        {!mode && (
          <View style={styles.modeRow}>
            <Pressable
              style={({ pressed }) => [styles.modeCard, { borderColor: C.x }, pressed && styles.pressed]}
              onPress={() => chooseMode('AI')}
            >
              <Text style={styles.modeIcon}>🤖</Text>
              <Text style={[styles.modeTitle, { color: C.x }]}>vs AI</Text>
              <Text style={styles.modeSub}>1 Player</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.modeCard, { borderColor: C.o }, pressed && styles.pressed]}
              onPress={() => chooseMode('MULTI')}
            >
              <Text style={styles.modeIcon}>👥</Text>
              <Text style={[styles.modeTitle, { color: C.o }]}>Local</Text>
              <Text style={styles.modeSub}>2 Players</Text>
            </Pressable>
          </View>
        )}

        {/* Board */}
        <View style={styles.boardCard}>
          <View style={styles.grid}>
            {board.map((cell, i) => (
              <Cell key={i} value={cell} onPress={() => sendMove(i)} />
            ))}
          </View>
        </View>

        {/* Reset */}
        <Pressable
          style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
          onPress={() => { resetGame(); setModeState(null); setStatus('Select Mode'); }}
        >
          <Text style={styles.resetText}>↺  New Game</Text>
        </Pressable>

      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },

  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  tagline: {
    fontSize: 11,
    fontWeight: '700',
    color: C.accent,
    letterSpacing: 4,
    marginBottom: 4,
  },
  title: {
    fontSize: 38,
    fontWeight: '800',
    color: C.text,
    letterSpacing: -1,
  },

  statusPill: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: C.border,
    marginBottom: 20,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
    color: C.muted,
    letterSpacing: 0.5,
  },

  modeRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 24,
  },
  modeCard: {
    width: (width - 74) / 2,
    paddingVertical: 18,
    borderRadius: 18,
    backgroundColor: C.card,
    alignItems: 'center',
    borderWidth: 2,
    shadowColor: C.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  modeIcon: { fontSize: 30, marginBottom: 6 },
  modeTitle: { fontSize: 16, fontWeight: '800' },
  modeSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  pressed: { opacity: 0.65, transform: [{ scale: 0.97 }] },

  boardCard: {
    backgroundColor: C.card,
    borderRadius: 24,
    padding: 12,
    shadowColor: C.shadow,
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    marginBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: CELL_SIZE * 3 + 12,
    gap: 6,
  },
  cellTouch: {
    width: CELL_SIZE,
    height: CELL_SIZE,
  },
  cell: {
    flex: 1,
    borderRadius: 14,
    backgroundColor: C.bg,
    borderWidth: 2,
    borderColor: C.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    fontSize: CELL_SIZE * 0.5,
    fontWeight: '900',
    color: C.text,
  },

  resetBtn: {
    paddingHorizontal: 36,
    paddingVertical: 14,
    borderRadius: 50,
    backgroundColor: C.text,
    shadowColor: C.text,
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5,
  },
  resetText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 1,
  },
});
