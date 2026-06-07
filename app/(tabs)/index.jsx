import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text, TextInput,
  View
} from 'react-native';
import { supabase } from '../../lib/supabase';

// ─── Theme ───────────────────────────────────────────────────────────────────
const C = {
  bg:          '#0A0A0F',
  surface:     '#13131A',
  surfaceHigh: '#1A1A28',
  border:      '#1E1E2E',
  accent:      '#v4b4b4b',
  accentSoft:  '#7C6AF720',
  accentBright:'#636363',
  success:     '#4ADE80',
  text:        '#E8E8F0',
  textSub:     '#9090B8',
  muted:       '#3A3A5A',
  highlight:   '#F7C86A',
};

const UNIT_ICONS = {
  shelf:    'layers',
  drawer:   'file-tray-stacked',
  box:      'cube',
  cabinet:  'server',
  wardrobe: 'shirt',
  desk:     'desktop',
};

// ─── Item Result Card ─────────────────────────────────────────────────────────
function ItemCard({ item, index, onPress }) {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 280, delay: index * 50, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 280, delay: index * 50, useNativeDriver: true }),
    ]).start();
  }, []);

  const unitType = item.storage_units?.type ?? 'box';

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      >
        {/* Unit icon badge */}
        <View style={[styles.cardIcon, { backgroundColor: item.storage_units?.color ?? C.muted }]}>
          <Ionicons
            name={UNIT_ICONS[unitType] ?? 'cube-outline'}
            size={18}
            color={C.text}
          />
        </View>

        {/* Text content */}
        <View style={styles.cardBody}>
          <Text style={styles.cardName}>{item.name}</Text>
          {item.description ? (
            <Text style={styles.cardDesc} numberOfLines={1}>{item.description}</Text>
          ) : null}
          <View style={styles.cardMeta}>
            <Ionicons name="location-outline" size={12} color={C.accent} />
            <Text style={styles.cardLocation}>
              {item.storage_units?.name ?? 'Unassigned'}
              {item.storage_units?.type ? ` · ${item.storage_units.type}` : ''}
            </Text>
          </View>
        </View>

        {/* Arrow */}
        <Ionicons name="chevron-forward" size={16} color={C.muted} />
      </Pressable>
    </Animated.View>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────
function EmptyState({ query }) {
  return (
    <View style={styles.emptyWrap}>
      <Ionicons name="search-circle-outline" size={64} color={C.muted} />
      <Text style={styles.emptyTitle}>
        {query ? `Nothing found for "${query}"` : 'Start typing to search'}
      </Text>
      <Text style={styles.emptySub}>
        {query
          ? 'Try a different name or add the item in the Room tab.'
          : 'Items you store will appear here.'}
      </Text>
    </View>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function SearchScreen() {
  const router = useRouter();
  const [query, setQuery]     = useState('');
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(false);
  const debounceRef           = useRef(null);
  const inputRef              = useRef(null);

  // Debounced search — fires 300ms after user stops typing
  const search = useCallback(async (text) => {
    if (!text.trim()) {
      setItems([]);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase
      .from('items')
      .select(`
        id, name, description, tags,
        storage_units (
          id, name, type, color
        )
      `)
      .ilike('name', `%${text}%`)
      .limit(30);

    if (!error) setItems(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(query), 300);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // Navigate to room with highlighted unit
  const handleItemPress = (item) => {
    if (item.storage_units?.id) {
      router.push({ pathname: '/room', params: { highlightId: item.storage_units.id } });
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Find It</Text>
          <Text style={styles.headerSub}>Search your stored items</Text>
        </View>

        {/* Search bar */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={20} color={query ? C.accent : C.muted} style={styles.searchIcon} />
          <TextInput
            ref={inputRef}
            style={styles.searchInput}
            placeholder="What are you looking for?"
            placeholderTextColor={C.muted}
            value={query}
            onChangeText={setQuery}
            returnKeyType="search"
            autoCorrect={false}
            clearButtonMode="while-editing"
          />
          {loading && (
            <ActivityIndicator size="small" color={C.accent} style={{ marginRight: 12 }} />
          )}
        </View>

        {/* Result count */}
        {query.trim() && !loading && (
          <Text style={styles.resultCount}>
            {items.length} {items.length === 1 ? 'result' : 'results'}
          </Text>
        )}

        {/* Results list */}
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <ItemCard item={item} index={index} onPress={() => handleItemPress(item)} />
          )}
          ListEmptyComponent={<EmptyState query={query} />}
          contentContainerStyle={items.length === 0 ? { flex: 1 } : { paddingBottom: 20 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        />
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  container: { flex: 1, paddingHorizontal: 20 },

  header: { paddingTop: 24, paddingBottom: 20 },
  headerTitle: {
    fontSize: 34, fontWeight: '800', color: C.text,
    letterSpacing: -0.5,
  },
  headerSub: { fontSize: 14, color: C.textSub, marginTop: 2 },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: 16, borderWidth: 1, borderColor: C.border,
    marginBottom: 16,
  },
  searchIcon: { marginLeft: 14 },
  searchInput: {
    flex: 1, height: 52, paddingHorizontal: 12,
    color: C.text, fontSize: 16,
  },

  resultCount: {
    fontSize: 12, color: C.textSub, marginBottom: 12,
    letterSpacing: 0.3,
  },

  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.surface,
    borderRadius: 14, borderWidth: 1, borderColor: C.border,
    padding: 14, marginBottom: 10,
  },
  cardPressed: { opacity: 0.7, transform: [{ scale: 0.98 }] },
  cardIcon: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center',
    marginRight: 14,
  },
  cardBody: { flex: 1 },
  cardName: { fontSize: 16, fontWeight: '700', color: C.text, marginBottom: 2 },
  cardDesc: { fontSize: 13, color: C.textSub, marginBottom: 6 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardLocation: { fontSize: 12, color: C.accent, fontWeight: '500' },

  emptyWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 40, gap: 12,
  },
  emptyTitle: {
    fontSize: 17, fontWeight: '700', color: C.textSub,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 14, color: C.muted,
    textAlign: 'center', lineHeight: 20,
  },
});
