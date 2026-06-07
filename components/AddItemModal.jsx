import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text, TextInput, TouchableOpacity,
  View,
} from 'react-native';
import { supabase } from '../lib/supabase';

const C = {
  bg:      '#0A0A0F',
  surface: '#13131A',
  surfaceHigh: '#1A1A28',
  border:  '#1E1E2E',
  accent:  '#4b4b4b',
  success: '#4ADE80',
  danger:  '#F87171',
  text:    '#E8E8F0',
  textSub: '#9090B8',
  muted:   '#3A3A5A',
};

// Mini item pill inside the modal list
function ItemPill({ item, onDelete }) {
  return (
    <View style={styles.pill}>
      <Ionicons name="pricetag-outline" size={12} color={C.accent} />
      <Text style={styles.pillText}>{item.name}</Text>
      <TouchableOpacity onPress={() => onDelete(item.id)} hitSlop={8}>
        <Ionicons name="close" size={14} color={C.muted} />
      </TouchableOpacity>
    </View>
  );
}

export default function AddItemModal({ visible, unit, onClose, onItemsChanged }) {
  const [items, setItems]   = useState([]);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [saving, setSaving]   = useState(false);
  const slideAnim = useRef(new Animated.Value(400)).current;
  const inputRef  = useRef(null);

  useEffect(() => {
    if (visible) {
      fetchItems();
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 80, friction: 12 }).start();
      setTimeout(() => inputRef.current?.focus(), 400);
    } else {
      Animated.timing(slideAnim, { toValue: 400, duration: 200, useNativeDriver: true }).start();
    }
  }, [visible, unit]);

  const fetchItems = async () => {
    if (!unit?.id) return;
    const { data } = await supabase
      .from('items')
      .select('id, name, description')
      .eq('storage_unit_id', unit.id)
      .order('created_at');
    setItems(data ?? []);
  };

  const addItem = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    const { error } = await supabase.from('items').insert({
      storage_unit_id: unit.id,
      name: newName.trim(),
      description: newDesc.trim() || null,
    });
    if (!error) {
      setNewName('');
      setNewDesc('');
      await fetchItems();
      onItemsChanged?.();
    }
    setSaving(false);
  };

  const deleteItem = async (itemId) => {
    await supabase.from('items').delete().eq('id', itemId);
    await fetchItems();
    onItemsChanged?.();
  };

  if (!unit) return null;

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.avoidView}
        pointerEvents="box-none"
      >
        <Animated.View style={[styles.sheet, { transform: [{ translateY: slideAnim }] }]}>
          {/* Handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.sheetHeader}>
            <View>
              <Text style={styles.sheetTitle}>{unit.name}</Text>
              <Text style={styles.sheetSub}>
                {items.length} {items.length === 1 ? 'item' : 'items'} stored here
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={C.text} />
            </TouchableOpacity>
          </View>

          {/* Items list */}
          <ScrollView style={styles.pillsScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.pillsWrap}>
              {items.map((item) => (
                <ItemPill key={item.id} item={item} onDelete={deleteItem} />
              ))}
              {items.length === 0 && (
                <Text style={styles.noItems}>No items yet — add one below</Text>
              )}
            </View>
          </ScrollView>

          {/* Add new item */}
          <View style={styles.addSection}>
            <Text style={styles.addLabel}>Add Item</Text>
            <TextInput
              ref={inputRef}
              style={styles.input}
              placeholder="Item name"
              placeholderTextColor={C.muted}
              value={newName}
              onChangeText={setNewName}
              returnKeyType="next"
            />
            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              placeholder="Description (optional)"
              placeholderTextColor={C.muted}
              value={newDesc}
              onChangeText={setNewDesc}
              returnKeyType="done"
              onSubmitEditing={addItem}
            />
            <TouchableOpacity
              style={[styles.addBtn, saving && styles.addBtnDisabled]}
              onPress={addItem}
              disabled={saving || !newName.trim()}
            >
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.addBtnText}>{saving ? 'Saving...' : 'Add Item'}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000AA',
  },
  avoidView: {
    flex: 1, justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: C.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 20,
    paddingBottom: 36,
    maxHeight: '80%',
  },
  handle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: C.muted,
    alignSelf: 'center',
    marginTop: 12, marginBottom: 20,
  },
  sheetHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 16,
  },
  sheetTitle: { fontSize: 20, fontWeight: '800', color: C.text },
  sheetSub:   { fontSize: 13, color: C.textSub, marginTop: 2 },
  closeBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: C.surfaceHigh,
    alignItems: 'center', justifyContent: 'center',
  },

  pillsScroll: { maxHeight: 120, marginBottom: 16 },
  pillsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pill: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: C.surfaceHigh,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
    borderWidth: 1, borderColor: C.border,
  },
  pillText: { color: C.text, fontSize: 13, fontWeight: '600' },
  noItems: { color: C.muted, fontSize: 13, fontStyle: 'italic' },

  addSection: {},
  addLabel: { color: C.textSub, fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginBottom: 10 },
  input: {
    backgroundColor: C.surfaceHigh,
    borderRadius: 12, borderWidth: 1, borderColor: C.border,
    height: 48, paddingHorizontal: 14,
    color: C.text, fontSize: 15,
  },
  addBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: C.accent,
    borderRadius: 14, height: 50, marginTop: 12,
  },
  addBtnDisabled: { opacity: 0.5 },
  addBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
