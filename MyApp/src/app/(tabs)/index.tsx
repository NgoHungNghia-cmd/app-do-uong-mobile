import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import DrinkCard, { DrinkItem, DrinkOptionsSelection } from '../../components/DrinkCard';
import OrderCheckoutModal, { DeliveryInfo } from '../../components/OrderCheckoutModal';

const API_URL = 'http://192.168.1.4:5000/api';
const SERVER_BASE_URL = 'http://192.168.1.4:5000';
const CATEGORIES = ['Tất cả', 'Cà phê', 'Trà trái cây', 'Matcha'];
// Đổi đường dẫn cho đúng vị trí thư mục drink-images của bạn
const FALLBACK_BANNER_IMAGE = require('../../components/drink-images/tradaocamsa.png');

function resolveImageUri(raw?: string) {
  if (!raw) return undefined;
  if (raw.startsWith('http') || raw.startsWith('data:') || raw.startsWith('file:')) {
    return raw;
  }
  return `${SERVER_BASE_URL}/uploads/${raw}`;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role?.toString().trim().toLowerCase() === 'admin';

  const [drinks, setDrinks] = useState<DrinkItem[]>([]);
  const [selectedCat, setSelectedCat] = useState('Tất cả');
  const [search, setSearch] = useState('');

  const [pendingOrder, setPendingOrder] = useState<{
    item: DrinkItem;
    qty: number;
    options?: DrinkOptionsSelection;
  } | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);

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
    if (!user) {
      Alert.alert(
        'Cần đăng nhập',
        'Khách chỉ được xem menu. Vui lòng đăng ký hoặc đăng nhập để đặt mua.',
        [
          { text: 'Hủy', style: 'cancel' },
          { text: 'Đăng nhập', onPress: () => router.push('/auth' as any) },
        ]
      );
      return;
    }

    setPendingOrder({ item, qty, options });
  };

  const submitOrderWithDelivery = async (deliveryInfo: DeliveryInfo) => {
    if (!pendingOrder || !user) return;
    const { item, qty, options } = pendingOrder;
    const quantity = Math.max(1, Number(qty) || 1);
    const unitPrice = options?.unitPrice ?? Number(item.price || 0);
    const totalAmount = options?.totalPrice ?? unitPrice * quantity;
    const itemImage = item.image || item.imageUrl || '';

    const optionSummary = options
      ? ` [${options.size}, ${options.sweetness}, ${options.ice}${
          options.toppings.length ? ', topping: ' + options.toppings.join(', ') : ''
        }]`
      : '';

    try {
      setPlacingOrder(true);
      const res = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          status: 'Đang xử lý',
          recipientName: deliveryInfo.recipientName,
          phone: deliveryInfo.phone,
          address: deliveryInfo.address,
          deliveryInfo: {
            recipientName: deliveryInfo.recipientName,
            phone: deliveryInfo.phone,
            address: deliveryInfo.address,
            note: deliveryInfo.note || '',
          },
          items: [
            {
              drinkId: item._id || item.id,
              drinkName: `${item.name}${optionSummary}`,
              image: itemImage,
              quantity,
              price: unitPrice,
              options,
            },
          ],
          totalAmount,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Không thể đặt hàng');

      setPendingOrder(null);
      Alert.alert(
        'Đã ghi nhận đơn hàng',
        `Đơn ${data.orderCode || ''} cho ${deliveryInfo.recipientName} đang xử lý và sẽ giao tới: ${deliveryInfo.address} (${deliveryInfo.phone}).`
      );
    } catch (err: any) {
      Alert.alert('Lỗi đặt hàng', err?.message || 'Có lỗi xảy ra');
    } finally {
      setPlacingOrder(false);
    }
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
            onPress={() => router.push('/(tabs)/orders' as any)}
          >
            <Ionicons name="bag-outline" size={20} color="#173324" />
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

      <OrderCheckoutModal
        visible={Boolean(pendingOrder)}
        drink={pendingOrder?.item || null}
        qty={pendingOrder?.qty || 1}
        options={pendingOrder?.options}
        defaultInfo={{
          recipientName: user?.name || '',
          phone: (user as any)?.phone || '',
          address: user?.address || '',
        }}
        submitting={placingOrder}
        onClose={() => setPendingOrder(null)}
        onConfirmOrder={submitOrderWithDelivery}
      />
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