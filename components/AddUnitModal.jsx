import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Modal,
  Pressable, ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

const C = {
  bg:          '#0A0A0F',
  surface:     '#13131A',
  surfaceHigh: '#1A1A28',
  border:      '#1E1E2E',
  accent:      '#4b4b4b',
  text:        '#E8E8F0',
  textSub:     '#9090B8',
  muted:       '#3A3A5A',
};

const UNIT_TYPES = [
  { type: 'shelf',    icon: 'layers',              label: 'Shelf',    w: 140, h: 60 },
  { type: 'drawer',   icon: 'file-tray-stacked',   label: 'Drawer',   w: 100, h: 80 },
  { type: 'box',      icon: 'cube',                label: 'Box',      w: 80,  h: 80 },
  { type: 'cabinet',  icon: 'server',              label: 'Cabinet',  w: 100, h: 120 },
  { type: 'wardrobe', icon: 'shirt',               label: 'Wardrobe', w: 120, h: 140 },
  { type: 'desk',     icon: 'desktop',             label: 'Desk',     w: 150, h: 90 },
];

const COLORS = [
  '#2A2A3E', '#1E3A2F', '#3A1E2A', '#1E2A3A',
  '#3A2A1E', '#2A1E3A', '#1E3A3A', '#3A3A1E',
];

export default function AddUnitModal({ visible, roomId, onClose, onAdded }) {
  const [name,     setName]     = useState('');
  const [selType,  setSelType]  = useState(UNIT_TYPES[0]);
  const [selColor, setSelColor] = useState(COLORS[0]);
  const [saving,   setSaving]   = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setSaving(true);
    const { error } = await supabase.from('storage_units').insert({
      room_id:  roomId,
      name:     name.trim(),
      type:     selType.type,
      pos_x:    20,
      pos_y:    20,
      width:    selType.w,
      height:   selType.h,
      color:    selColor,
    });
    if (!error) {
      setName('');
      onAdded?.();
      onClose();
    }
    setSaving(false);
  };

  return (
    <Modal transparent visible={visible} animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <Text style={styles.title}>Add Storage Unit</Text>

        {/* Name input */}
        <Text style={styles.label}>Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Bedroom Shelf"
          placeholderTextColor={C.muted}
          value={name}
          onChangeText={setName}
        />

        {/* Type picker */}
        <Text style={styles.label}>Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
          <View style={styles.typeRow}>
            {UNIT_TYPES.map((t) => (
              <TouchableOpacity
                key={t.type}
                onPress={() => setSelType(t)}
                style={[styles.typeBtn, selType.type === t.type && styles.typeBtnActive]}
              >
                <Ionicons
                  name={t.icon}
                  size={22}
                  color={selType.type === t.type ? C.accent : C.muted}
                />
                <Text style={[styles.typeLabel, selType.type === t.type && styles.typeLabelActive]}>
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Color picker */}
        <Text style={styles.label}>Color</Text>
        <View style={styles.colorRow}>
          {COLORS.map((col) => (
            <TouchableOpacity
              key={col}
              onPress={() => setSelColor(col)}
              style={[
                styles.colorSwatch,
                { backgroundColor: col },
                selColor === col && styles.colorSwatchActive,
              ]}
            >
              {selColor === col && <Ionicons name="checkmark" size={14} color="#fff" />}
            </TouchableOpacity>
          ))}
        </View>

        {/* Confirm */}
        <TouchableOpacity
          style={[styles.addBtn, (saving || !name.trim()) && styles.addBtnDisabled]}
          onPress={handleAdd}
          disabled={saving || !name.trim()}
        >
          <Text style={styles.addBtnText}>{saving ? 'Adding...' : 'Add to Room'}</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: '#000A' },
  sheet: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: C.surface,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    borderTopWidth: 1, borderColor: C.border,
    padding: 20, paddingBottom: 40,
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: C.muted, alignSelf: 'center', marginBottom: 20,
  },
  title: { fontSize: 20, fontWeight: '800', color: C.text, marginBottom: 16 },
  label: { fontSize: 12, color: C.textSub, fontWeight: '600', letterSpacing: 0.5, marginBottom: 8 },
  input: {
    backgroundColor: C.surfaceHigh,
    borderRadius: 12, borderWidth: 1, borderColor: C.border,
    height: 48, paddingHorizontal: 14,
    color: C.text, fontSize: 15, marginBottom: 16,
  },
  typeRow: { flexDirection: 'row', gap: 10 },
  typeBtn: {
    alignItems: 'center', gap: 6,
    paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 14, borderWidth: 1, borderColor: C.border,
    backgroundColor: C.surfaceHigh,
  },
  typeBtnActive: { borderColor: C.accent, backgroundColor: '#7C6AF715' },
  typeLabel: { fontSize: 11, color: C.muted, fontWeight: '600' },
  typeLabelActive: { color: C.accent },

  colorRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  colorSwatch: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
  },
  colorSwatchActive: {
    borderWidth: 2, borderColor: C.accent,
  },

  addBtn: {
    backgroundColor: C.accent, borderRadius: 14,
    height: 52, alignItems: 'center', justifyContent: 'center',
  },
  addBtnDisabled: { opacity: 0.5 },
  addBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
