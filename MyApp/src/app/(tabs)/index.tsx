import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import DrinkCard, { DrinkItem, DrinkOptionsSelection } from '../../components/DrinkCard';

import { API_BASE_URL as API_URL, BASE_URL as SERVER_BASE_URL } from '../../constants/api';
const CATEGORIES = ['Tất cả', 'Cà phê', 'Trà trái cây', 'Matcha'];
// Đổi đường dẫn cho đúng vị trí thư mục drink-images của bạn
const FALLBACK_BANNER_IMAGE = require('../../components/drink-images/tradaocamsa.png');

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { totalItems, addToCart } = useCart();
  const isAdmin = user?.role?.toString().trim().toLowerCase() === 'admin';

  const [drinks, setDrinks] = useState<DrinkItem[]>([]);
  const [selectedCat, setSelectedCat] = useState('Tất cả');
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch(`${API_URL}/drinks`)
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data)) setDrinks(data);
      })
      .catch((error) => {
        console.error('Lỗi lấy dữ liệu đồ uống:', error);
      });
  }, []);

  const bannerImageUri = useMemo(() => {
    const matched = drinks.find((d) => {
      const n = (d.name || '').toLowerCase();
      return n.includes('đào') || n.includes('dao');
    });
    const raw = matched?.image || matched?.imageUrl;
    if (!raw) return FALLBACK_BANNER_IMAGE;
    if (raw.startsWith('http') || raw.startsWith('data:') || raw.startsWith('file:')) {
      return { uri: raw };
    }
    return { uri: `${SERVER_BASE_URL}/uploads/${raw}` };
  }, [drinks]);

  const handleOrder = (
    item: DrinkItem,
    qty = 1,
    options?: DrinkOptionsSelection
  ) => {
    const quantity = Math.max(1, Number(qty) || 1);
    const basePrice = Number(item.price || 0);
    const unitPrice = options?.unitPrice ?? basePrice;
    const extraPrice = Math.max(0, unitPrice - basePrice);

    addToCart({
      drinkId: String(item._id || item.id || item.name),
      name: item.name,
      image: item.image || item.imageUrl || '',
      basePrice,
      extraPrice,
      size: options?.size || 'M',
      sweetness: options?.sweetness || 'Vừa',
      ice: options?.ice || 'Đá thường',
      quantity,
    });

    router.push('/cart' as any);
  };

  const featured = useMemo(
    () =>
      drinks
        .filter((d) => {
          const matchCat = selectedCat === 'Tất cả' || d.category === selectedCat;
          const matchQ = (d.name || '').toLowerCase().includes(search.toLowerCase());
          return matchCat && matchQ;
        })
        .slice(0, 4),
    [drinks, selectedCat, search]
  );

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 16, 34) },
        ]}
      >
        <View style={styles.header}>
          <View style={styles.logoRow}>
            <View style={styles.logoIcon}>
              <Ionicons name="cafe-outline" size={20} color="#173324" />
            </View>
            <Text style={styles.logoText}>mát mơ.</Text>
          </View>
          <TouchableOpacity
            style={styles.cartBtn}
            onPress={() => router.push('/cart' as any)}
          >
            <Ionicons name="bag-outline" size={20} color="#173324" />
            {totalItems > 0 ? (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{totalItems}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>

        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#7A827B" />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm món bạn thích..."
            placeholderTextColor="#7A827B"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        <View style={styles.banner}>
          <View style={styles.bannerContent}>
            <View style={styles.bannerTag}>
              <Text style={styles.bannerTagText}>✦ MÓN MỚI MÙA HÈ</Text>
            </View>
            <Text style={styles.bannerTitle}>Đào cam sả{'\n'}Giải nhiệt!</Text>
            <Text style={styles.bannerDesc}>Trà thanh, đào mọng, thơm sả.</Text>

            {isAdmin ? (
              <TouchableOpacity
                style={styles.bannerEditBtn}
                onPress={() => router.push('/(tabs)/menu' as any)}
              >
                <Text style={styles.bannerEditBtnText}>Chỉnh sửa</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.bannerBtn}
                onPress={() => router.push('/(tabs)/menu' as any)}
              >
                <Text style={styles.bannerBtnText}>Thử ngay →</Text>
              </TouchableOpacity>
            )}
          </View>

          <Image
            source={bannerImageUri}
            style={styles.bannerImg}
            resizeMode="cover"
          />
        </View>

        <View style={styles.catRow}>
          {CATEGORIES.map((cat) => {
            const active = selectedCat === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setSelectedCat(cat)}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionSub}>CHỌN MÓN HÔM NAY</Text>
            <Text style={styles.sectionTitle}>Đang được mê</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/(tabs)/menu' as any)}>
            <Text style={styles.seeAll}>Xem tất cả →</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.grid}>
          {featured.map((item, idx) => (
            <DrinkCard
              key={item._id || item.id || String(idx)}
              item={item}
              currentUser={user}
              token={user?.token}
              apiBaseUrl={SERVER_BASE_URL}
              onOrderPress={handleOrder}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F3' },
  scroll: { paddingHorizontal: 18, paddingBottom: 28 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#DDF268',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: { fontSize: 22, fontWeight: '800', color: '#173324' },
  cartBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EAE6DD',
  },
  cartBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#D8F275',
    borderWidth: 1,
    borderColor: '#173324',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#173324',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 46,
    borderWidth: 1,
    borderColor: '#EAE6DD',
    marginBottom: 18,
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#173324' },

  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#DDF268',
    borderRadius: 24,
    paddingVertical: 18,
    paddingLeft: 18,
    paddingRight: 12,
    marginBottom: 18,
    overflow: 'hidden',
  },

  bannerContent: { flex: 1, paddingRight: 10 },
  bannerTag: {
    backgroundColor: '#173324',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 10,
  },
  bannerTagText: { color: '#DDF268', fontSize: 10, fontWeight: '700' },
  bannerTitle: { fontSize: 23, fontWeight: '800', color: '#173324', lineHeight: 29 },
  bannerDesc: { fontSize: 13, color: '#2F4A3B', marginTop: 4, marginBottom: 14 },
  bannerBtn: {
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  bannerBtnText: { fontSize: 13, fontWeight: '700', color: '#173324' },
  bannerEditBtn: {
    backgroundColor: '#173324',
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  bannerEditBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DDF268',
  },

  bannerImg: {
    width: 116,
    height: 148,
    borderRadius: 18,
    backgroundColor: '#DDF268',
  },

  catRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 20,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE6DD',
  },
  catChipActive: { backgroundColor: '#173324', borderColor: '#173324' },
  catText: { fontSize: 13, fontWeight: '600', color: '#173324' },
  catTextActive: { color: '#FFFFFF' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  sectionSub: { fontSize: 10, fontWeight: '700', color: '#7A827B', letterSpacing: 0.5 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#173324', marginTop: 2 },
  seeAll: { fontSize: 13, fontWeight: '600', color: '#4E5D52' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
});