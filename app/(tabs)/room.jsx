import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert,
  Dimensions,
  Modal, Pressable,
  SafeAreaView, ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from 'react-native';
import AddItemModal from '../../components/AddItemModal';
import AddUnitModal from '../../components/AddUnitModal';
import DraggableUnit from '../../components/DraggableUnit';
import { storageService } from '../../lib/StorageService';

console.log = (...args) => {
  console.warn(...args);
};

const C = {
  bg:          '#0A0A0F',
  surface:     '#13131A',
  surfaceHigh: '#1A1A28',
  border:      '#1E1E2E',
  accent:      '#4b4b4b',
  success:     '#4ADE80',
  danger:      '#F87171',
  text:        '#E8E8F0',
  textSub:     '#9090B8',
  muted:       '#3A3A5A',
  highlight:   '#F7C86A',
};

const { width, height } = Dimensions.get('window');
const ROOM_W = width - 32;
const ROOM_H = height * 0.65;

function RoomCanvas({ units, highlightedId, onDragEnd, onResize, onUnitPress }) {
  return (
    <ScrollView
      style={styles.canvasScroll}
      contentContainerStyle={{ height: ROOM_H }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.room}>
        <View style={styles.wallTop} />
        <View style={styles.wallLeft} />

        {units.map((unit) => (
          <DraggableUnit
            key={unit.id}
            unit={unit}
            isHighlighted={unit.id === highlightedId}
            roomWidth={ROOM_W}
            roomHeight={ROOM_H}
            onDragEnd={onDragEnd}
            onResize={onResize}
            onPress={onUnitPress}
          />
        ))}

        {units.length === 0 && (
          <View style={styles.emptyRoom}>
            <Ionicons name="home-outline" size={48} color={C.muted} />
            <Text style={styles.emptyRoomText}>This room is empty</Text>
            <Text style={styles.emptyRoomSub}>Tap + Add Unit to get started</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

// ── New Room Modal ────────────────────────────────────────────────────────────
function NewRoomModal({ visible, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const newRoom = await storageService.createRoom(name.trim());
      setName('');
      onCreated?.(newRoom.id);
      onClose();
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.newRoomSheet}>
        <Text style={styles.newRoomTitle}>New Room</Text>
        <TextInput
          style={styles.newRoomInput}
          placeholder="e.g. Bedroom, Garage, Office..."
          placeholderTextColor={C.muted}
          value={name}
          onChangeText={setName}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleCreate}
        />
        <TouchableOpacity
          style={[styles.newRoomBtn, (!name.trim() || saving) && { opacity: 0.5 }]}
          onPress={handleCreate}
          disabled={!name.trim() || saving}
        >
          <Text style={styles.newRoomBtnText}>{saving ? 'Creating...' : 'Create Room'}</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

export default function RoomScreen() {
  const { highlightId } = useLocalSearchParams();

  const [rooms,         setRooms]         = useState([]);
  const [activeRoomId,  setActiveRoomId]  = useState(null);
  const [units,         setUnits]         = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [searchQuery,   setSearchQuery]   = useState('');
  const [highlightedId, setHighlightedId] = useState(highlightId ?? null);
  const [selectedUnit,  setSelectedUnit]  = useState(null);
  const [showAddItem,   setShowAddItem]   = useState(false);
  const [showAddUnit,   setShowAddUnit]   = useState(false);
  const [showNewRoom,   setShowNewRoom]   = useState(false);
  const debounceRef = useRef(null);

  // ── Load all rooms ────────────────────────────────────────────────────
const fetchRooms = useCallback(async () => {
  console.warn('STEP 1: fetchRooms called');
  try {
    const data = await storageService.getRooms();
    console.warn('STEP 2: got rooms', data?.length);
    if (data && data.length > 0) {
      setRooms(data);
      setActiveRoomId((prev) => prev ?? data[0].id);
      console.warn('STEP 3: set active room to', data[0].id);
    } else {
      console.warn('STEP 3b: no rooms, creating one');
      const newRoom = await storageService.createRoom('My Room');
      console.warn('STEP 4: created room', newRoom?.id);
      setRooms([newRoom]);
      setActiveRoomId(newRoom.id);
    }
  } catch (error) {
    console.warn('ERROR in fetchRooms:', error.message);
    Alert.alert('Error loading rooms', error.message);
  }
}, []);

  useEffect(() => { fetchRooms(); }, [fetchRooms]);

  // ── Load units for active room ────────────────────────────────────────
  const fetchUnits = useCallback(async () => {
    if (!activeRoomId) return;
    setLoading(true);
    try {
      const data = await storageService.getUnits(activeRoomId);
      setUnits(data);
    } catch (error) {
      Alert.alert('Error loading units', error.message);
    } finally {
      setLoading(false);
    }
  }, [activeRoomId]);

  useEffect(() => { fetchUnits(); }, [fetchUnits]);

  // ── Handle highlight coming from Search tab ───────────────────────────
  useEffect(() => {
    if (highlightId) {
      setHighlightedId(highlightId);
      setTimeout(() => setHighlightedId(null), 4000);
    }
  }, [highlightId]);

  // ── Search items and highlight their unit ────────────────────────────
  const handleRoomSearch = useCallback(async (text) => {
    setSearchQuery(text);
    if (!text.trim()) { setHighlightedId(null); return; }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await storageService.searchItems(text);
        setHighlightedId(results[0]?.storageUnitId ?? null);
      } catch (error) {
        console.log('Search error:', error.message);
      }
    }, 300);
  }, []);

  // ── Save new drag position to database ───────────────────────────────
  const handleDragEnd = useCallback(async (unitId, x, y) => {
    try {
      await storageService.updateUnitPosition(unitId, x, y);
      setUnits((prev) =>
        prev.map((u) => (u.id === unitId ? { ...u, pos_x: x, pos_y: y } : u))
      );
    } catch (error) {
      Alert.alert('Error saving position', error.message);
    }
  }, []);

  // ── Save resized dimensions to database ──────────────────────────────
  const handleResize = useCallback(async (unitId, width, height, x, y) => {
    try {
      await storageService.updateUnitSize(unitId, width, height, x, y);
      setUnits((prev) =>
        prev.map((u) =>
          u.id === unitId ? { ...u, width, height, pos_x: x, pos_y: y } : u
        )
      );
    } catch (error) {
      Alert.alert('Error saving size', error.message);
    }
  }, []);

  // ── Open item modal when unit is tapped ──────────────────────────────
  const handleUnitPress = useCallback((unit) => {
    setSelectedUnit(unit);
    setShowAddItem(true);
  }, []);

  // ── Delete the active room ────────────────────────────────────────────
  const handleDeleteRoom = () => {
    if (rooms.length === 1) {
      Alert.alert('Cannot Delete', 'You need at least one room.');
      return;
    }
    Alert.alert(
      'Delete Room',
      `Delete "${rooms.find(r => r.id === activeRoomId)?.name}" and all its contents?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            try {
              await storageService.deleteRoom(activeRoomId);
              const remaining = rooms.filter(r => r.id !== activeRoomId);
              setRooms(remaining);
              setActiveRoomId(remaining[0]?.id ?? null);
            } catch (error) {
              Alert.alert('Error deleting room', error.message);
            }
          },
        },
      ]
    );
  };

  const activeRoomName = rooms.find(r => r.id === activeRoomId)?.name ?? 'Room';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>{activeRoomName}</Text>
            <Text style={styles.headerSub}>
              {units.length} {units.length === 1 ? 'unit' : 'units'} placed
            </Text>
          </View>
          <View style={styles.headerButtons}>
            <TouchableOpacity style={styles.iconBtn} onPress={handleDeleteRoom}>
              <Ionicons name="trash-outline" size={18} color={C.danger} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.addBtn} onPress={() => setShowAddUnit(true)}>
              <Ionicons name="add" size={20} color="#fff" />
              <Text style={styles.addBtnText}>Add Unit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Room selector tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.roomTabsScroll}
          contentContainerStyle={styles.roomTabsContent}
        >
          {rooms.map((room) => (
            <TouchableOpacity
              key={room.id}
              style={[styles.roomTab, room.id === activeRoomId && styles.roomTabActive]}
              onPress={() => setActiveRoomId(room.id)}
            >
              <Text style={[styles.roomTabText, room.id === activeRoomId && styles.roomTabTextActive]}>
                {room.name}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.roomTabAdd} onPress={() => setShowNewRoom(true)}>
            <Ionicons name="add" size={16} color={C.accent} />
            <Text style={styles.roomTabAddText}>New Room</Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Search bar */}
        <View style={styles.searchWrap}>
          <Ionicons
            name="search" size={18}
            color={searchQuery ? C.highlight : C.muted}
            style={{ marginLeft: 12 }}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search items to highlight location..."
            placeholderTextColor={C.muted}
            value={searchQuery}
            onChangeText={handleRoomSearch}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>

        {highlightedId && (
          <View style={styles.highlightBanner}>
            <Ionicons name="flashlight" size={14} color={C.highlight} />
            <Text style={styles.highlightText}>Storage unit highlighted below</Text>
            <TouchableOpacity onPress={() => { setHighlightedId(null); setSearchQuery(''); }}>
              <Ionicons name="close" size={16} color={C.highlight} />
            </TouchableOpacity>
          </View>
        )}

        {loading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={C.accent} />
          </View>
        ) : (
          <RoomCanvas
            units={units}
            highlightedId={highlightedId}
            onDragEnd={handleDragEnd}
            onResize={handleResize}
            onUnitPress={handleUnitPress}
          />
        )}

        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <Ionicons name="hand-left-outline" size={13} color={C.muted} />
            <Text style={styles.legendText}>Drag to move</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="resize-outline" size={13} color={C.muted} />
            <Text style={styles.legendText}>Corner to resize</Text>
          </View>
          <View style={styles.legendItem}>
            <Ionicons name="tap-outline" size={13} color={C.muted} />
            <Text style={styles.legendText}>Tap to manage</Text>
          </View>
        </View>
      </View>

      <AddItemModal
        visible={showAddItem}
        unit={selectedUnit}
        onClose={() => setShowAddItem(false)}
        onItemsChanged={fetchUnits}
      />
      <AddUnitModal
        visible={showAddUnit}
        roomId={activeRoomId}
        onClose={() => setShowAddUnit(false)}
        onAdded={fetchUnits}
      />
      <NewRoomModal
        visible={showNewRoom}
        onClose={() => setShowNewRoom(false)}
        onCreated={(id) => {
          fetchRooms();
          setActiveRoomId(id);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 16 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 20, paddingBottom: 10,
  },
  headerTitle: { fontSize: 28, fontWeight: '800', color: C.text, letterSpacing: -0.5 },
  headerSub: { fontSize: 13, color: C.textSub, marginTop: 2 },
  headerButtons: { flexDirection: 'row', alignItems: 'center', gap: 10 },

  iconBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: C.surface,
    borderWidth: 1, borderColor: C.border,
    alignItems: 'center', justifyContent: 'center',
  },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.accent, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 9,
  },
  addBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  roomTabsScroll: { marginBottom: 10, maxHeight: 35 },
  roomTabsContent: { flexDirection: 'row', gap: 8, paddingRight: 8 },
  roomTab: {
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1, borderColor: C.border,
    backgroundColor: C.surface,
  },
  roomTabActive: { backgroundColor: C.accent, borderColor: C.accent },
  roomTabText: { color: C.textSub, fontSize: 12, fontWeight: '600' },
  roomTabTextActive: { color: '#fff' },
  roomTabAdd: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 20, borderWidth: 1, borderColor: C.accent,
    backgroundColor: C.accentSoft,
  },
  roomTabAddText: { color: C.accent, fontSize: 12, fontWeight: '600' },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: 14, borderWidth: 1, borderColor: C.border,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1, height: 46, paddingHorizontal: 10,
    color: C.text, fontSize: 14,
  },

  highlightBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#F7C86A15',
    borderRadius: 10, borderWidth: 1, borderColor: '#F7C86A40',
    paddingHorizontal: 12, paddingVertical: 8, marginBottom: 10,
  },
  highlightText: { flex: 1, color: C.highlight, fontSize: 13, fontWeight: '600' },

  canvasScroll: {
    flex: 1, borderRadius: 16,
    borderWidth: 1, borderColor: C.border,
    marginBottom: 10, overflow: 'hidden',
  },
  room: {
    width: ROOM_W, height: ROOM_H,
    backgroundColor: '#0F0F1A', position: 'relative',
  },
  wallTop: {
    position: 'absolute', top: 0, left: 0, right: 0,
    height: 6, backgroundColor: C.muted, borderRadius: 3,
  },
  wallLeft: {
    position: 'absolute', top: 0, left: 0, bottom: 0,
    width: 6, backgroundColor: C.muted, borderRadius: 3,
  },

  emptyRoom: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, gap: 8,
  },
  emptyRoomText: { color: C.textSub, fontSize: 16, fontWeight: '700' },
  emptyRoomSub:  { color: C.muted, fontSize: 13 },

  loadingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  legend: {
    flexDirection: 'row', justifyContent: 'center',
    gap: 16, paddingBottom: 8,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { color: C.muted, fontSize: 11 },

  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: '#000A' },
  newRoomSheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: C.surface,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderTopWidth: 1, borderColor: C.border,
    padding: 24, paddingBottom: 40,
  },
  newRoomTitle: { fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 16 },
  newRoomInput: {
    backgroundColor: C.surfaceHigh,
    borderRadius: 12, borderWidth: 1, borderColor: C.border,
    height: 48, paddingHorizontal: 14,
    color: C.text, fontSize: 15, marginBottom: 12,
  },
  newRoomBtn: {
    backgroundColor: C.accent, borderRadius: 14,
    height: 50, alignItems: 'center', justifyContent: 'center',
  },
  newRoomBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});