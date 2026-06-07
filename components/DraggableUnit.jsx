import { Ionicons } from '@expo/vector-icons';
import { useRef } from 'react';
import { Animated, PanResponder, StyleSheet, Text, View } from 'react-native';

const UNIT_ICONS = {
  shelf:    'layers',
  drawer:   'file-tray-stacked',
  box:      'cube',
  cabinet:  'server',
  wardrobe: 'shirt',
  desk:     'desktop',
};

const C = {
  text:      '#E8E8F0',
  accent:    '#4b4b4b ',
  highlight: '#F7C86A',
  muted:     '#3A3A5A',
};

const MIN_SIZE = 60;

export default function DraggableUnit({
  unit, isHighlighted, isSelected,
  roomWidth, roomHeight,
  onDragEnd, onResize, onPress,
}) {
  const pan = useRef(new Animated.ValueXY({ x: unit.pos_x, y: unit.pos_y })).current;
  const startPos = useRef({ x: unit.pos_x, y: unit.pos_y });

  const size = useRef({ width: unit.width, height: unit.height });
  const animSize = useRef({
    width: new Animated.Value(unit.width),
    height: new Animated.Value(unit.height),
  }).current;

  const pulseAnim = useRef(new Animated.Value(1)).current;

  if (isHighlighted) {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.04, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 600, useNativeDriver: true }),
      ])
    ).start();
  }

  const dragResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        pan.setOffset({ x: startPos.current.x, y: startPos.current.y });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, gestureState) => {
        pan.flattenOffset();
        const newX = Math.max(0, Math.min(
          startPos.current.x + gestureState.dx,
          roomWidth - size.current.width
        ));
        const newY = Math.max(0, Math.min(
          startPos.current.y + gestureState.dy,
          roomHeight - size.current.height
        ));
        startPos.current = { x: newX, y: newY };
        pan.setValue({ x: newX, y: newY });

        if (Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5) {
          onDragEnd?.(unit.id, Math.round(newX), Math.round(newY));
        } else {
          onPress?.(unit);
        }
      },
    })
  ).current;

  const resizeStart = useRef({ width: unit.width, height: unit.height });

  const resizeResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        resizeStart.current = { ...size.current };
      },
      onPanResponderMove: (_, gestureState) => {
        const newW = Math.max(MIN_SIZE, Math.min(
          resizeStart.current.width + gestureState.dx,
          roomWidth - startPos.current.x
        ));
        const newH = Math.max(MIN_SIZE, Math.min(
          resizeStart.current.height + gestureState.dy,
          roomHeight - startPos.current.y
        ));
        size.current = { width: newW, height: newH };
        animSize.width.setValue(newW);
        animSize.height.setValue(newH);
      },
      onPanResponderRelease: () => {
        onResize?.(unit.id, Math.round(size.current.width), Math.round(size.current.height));
      },
    })
  ).current;

  return (
    <Animated.View
      {...dragResponder.panHandlers}
      style={[
        styles.unit,
        {
          left: pan.x,
          top: pan.y,
          width: animSize.width,
          height: animSize.height,
          backgroundColor: unit.color,
          borderColor: isHighlighted ? C.highlight : isSelected ? C.accent : 'transparent',
          borderWidth: isHighlighted || isSelected ? 2 : 1,
          transform: isHighlighted ? [{ scale: pulseAnim }] : [],
        },
      ]}
    >
      {isHighlighted && <View style={styles.highlightOverlay} />}

      <Ionicons
        name={UNIT_ICONS[unit.type] ?? 'cube-outline'}
        size={22}
        color={isHighlighted ? C.highlight : C.text}
      />
      <Text style={[styles.unitName, isHighlighted && { color: C.highlight }]} numberOfLines={2}>
        {unit.name}
      </Text>

      {(unit._itemCount ?? 0) > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{unit._itemCount}</Text>
        </View>
      )}

      <Animated.View {...resizeResponder.panHandlers} style={styles.resizeHandle}>
        <Ionicons name="resize-outline" size={12} color={C.muted} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  unit: {
    position: 'absolute',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  unitName: { color: C.text, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  highlightOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#F7C86A15',
    borderRadius: 10,
  },
  badge: {
    position: 'absolute', top: -6, right: -6,
    minWidth: 20, height: 20, backgroundColor: C.accent,
    borderRadius: 10, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 5, borderWidth: 2, borderColor: '#0A0A0F',
  },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  resizeHandle: {
    position: 'absolute', bottom: 4, right: 4,
    width: 20, height: 20,
    alignItems: 'center', justifyContent: 'center',
    opacity: 0.6,
  },
});