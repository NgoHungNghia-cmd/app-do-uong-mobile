// ============================================================================
// 1. IMPORT THƯ VIỆN & COMPONENT PHỤ THUỘC
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import DrinkCard, { DrinkItem, DrinkOptionsSelection } from '../../components/DrinkCard';
// --- HẾT PHẦN 1 ---

// ============================================================================
// 2. CẤU HÌNH API, DANH MỤC MẶC ĐỊNH, HÌNH ẢNH & KHÓA LƯU TRỮ
// ============================================================================
import { API_BASE_URL as API_URL, BASE_URL as SERVER_BASE_URL } from '../../constants/api';
const DEFAULT_CATEGORIES = ['Tất cả', 'Cà phê', 'Trà trái cây', 'Matcha'];
const BANNER_DRINK_IMAGE = require('../../components/drink-images/tradaocamsa.png');
const NEWS_IMAGE_MATCHA = require('../../components/drink-images/matcha.jpg');
const TRENDING_STORAGE_KEY = 'MATMO_CUSTOM_TRENDING_IDS';
const CUSTOM_CATEGORIES_STORAGE_KEY = 'MATMO_CUSTOM_CATEGORIES';

const getDrinkKey = (d: DrinkItem, fallback = '') =>
  String(d._id || d.id || d.name || fallback);

type MatMoDialogState = {
  visible: boolean;
  tag: string;
  title: string;
  message: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  buttons: { text: string; variant?: 'primary' | 'secondary'; onPress?: () => void }[];
};
// --- HẾT PHẦN 2 ---

export default function HomeScreen() {
  // ==========================================================================
  // 3. LẤY THÔNG TIN MÀN HÌNH, ROUTER, GIỎ HÀNG & QUYỀN NGƯỜI DÙNG
  // ==========================================================================
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { totalItems, addToCart } = useCart();
  const isAdmin = user?.role?.toString().trim().toLowerCase() === 'admin';
  // --- HẾT PHẦN 3 ---

  // ==========================================================================
  // 4. STATE DANH SÁCH MÓN, DANH MỤC, TÌM KIẾM & LỌC MÓN NỔI BẬT (CHỤP BÁO CÁO)
  // ==========================================================================
  const [drinks, setDrinks] = useState<DrinkItem[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [selectedCat, setSelectedCat] = useState('Tất cả');
  const [search, setSearch] = useState('');
  const [customTrendingKeys, setCustomTrendingKeys] = useState<string[]>([]);

  const sourceTrendingDrinks = useMemo(() => {
    if (customTrendingKeys.length > 0) {
      return drinks.filter((d, idx) =>
        customTrendingKeys.includes(getDrinkKey(d, String(idx)))
      );
    }
    return drinks.slice(0, 4);
  }, [customTrendingKeys, drinks]);

  const categories = useMemo(() => {
    const merged: string[] = [...DEFAULT_CATEGORIES];
    const pushUnique = (raw?: string) => {
      const clean = (raw || '').trim();
      if (!clean || clean === 'Tất cả') return;
      const existed = merged.some((item) => item.toLowerCase() === clean.toLowerCase());
      if (!existed) merged.push(clean);
    };

    customCategories.forEach(pushUnique);
    drinks.forEach((d) => pushUnique(d.category));
    return merged;
  }, [customCategories, drinks]);

  const featured = useMemo(
    () =>
      sourceTrendingDrinks.filter((d) => {
        const matchCat = selectedCat === 'Tất cả' || d.category === selectedCat;
        const matchQ = (d.name || '').toLowerCase().includes(search.toLowerCase());
        return matchCat && matchQ;
      }),
    [sourceTrendingDrinks, selectedCat, search]
  );
  // --- HẾT PHẦN 4 ---

  // ==========================================================================
  // 5. STATE MODAL THÊM DANH MỤC & CHỌN MÓN "ĐANG ĐƯỢC MÊ" (ADMIN)
  // ==========================================================================
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [draftKeys, setDraftKeys] = useState<string[]>([]);
  // --- HẾT PHẦN 5 ---

  // ==========================================================================
  // 6. HỘP THOẠI TÙY CHỈNH MÁT MƠ & THÔNG BÁO NỔI DƯỚI ĐÁY
  // ==========================================================================
  const [dialog, setDialog] = useState<MatMoDialogState>({
    visible: false,
    tag: 'GIỎ HÀNG',
    title: '',
    message: '',
    icon: 'bag-check-outline',
    iconBg: '#DDF268',
    buttons: [],
  });

  const [toastText, setToastText] = useState('');
  const toastAnim = useRef(new Animated.Value(70)).current;
  const lastNotifiedUserRef = useRef<string>('');

  const showBottomToast = (msg: string) => {
    setToastText(msg);
    Animated.timing(toastAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      Animated.timing(toastAnim, {
        toValue: 70,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setToastText(''));
    }, 2600);
  };
  // --- HẾT PHẦN 6 ---

  // ==========================================================================
  // 7. TẢI DỮ LIỆU ĐỒ UỐNG TỪ SERVER & DANH MỤC / MÓN NỔI BẬT TỪ ASYNCSTORAGE
  // ==========================================================================
  useEffect(() => {
    const u = user as any;
    const uKey = String(u?.id || u?._id || u?.email || u?.name || '');
    if (uKey && uKey !== lastNotifiedUserRef.current) {
      lastNotifiedUserRef.current = uKey;
      const displayName = u?.name || u?.email || 'Tài khoản';
      showBottomToast(`${displayName} đã đăng nhập vào Mát Mơ`);
    } else if (!uKey) {
      lastNotifiedUserRef.current = '';
    }
  }, [user]);

  useEffect(() => {
    AsyncStorage.getItem(TRENDING_STORAGE_KEY)
      .then((saved: string | null) => {
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setCustomTrendingKeys(parsed);
        }
      })
      .catch(() => {});

    AsyncStorage.getItem(CUSTOM_CATEGORIES_STORAGE_KEY)
      .then((saved: string | null) => {
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setCustomCategories(parsed.filter((c) => typeof c === 'string' && c.trim()));
          }
        }
      })
      .catch(() => {});

    fetch(`${API_URL}/drinks`)
      .then((response) => response.json())
      .then((data) => {
        if (Array.isArray(data)) setDrinks(data);
      })
      .catch((error) => {
        console.error('Lỗi lấy dữ liệu đồ uống:', error);
      });
  }, []);
  // --- HẾT PHẦN 7 ---

  // ==========================================================================
  // 8. THÊM ĐỒ UỐNG VÀO GIỎ HÀNG
  // ==========================================================================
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

    const buyerName = user?.name || user?.email || 'Khách hàng';
    showBottomToast(`${buyerName} đã thêm ${quantity}x ${item.name} vào giỏ`);

    setDialog({
      visible: true,
      tag: 'GIỎ HÀNG',
      title: 'Đã thêm vào giỏ hàng',
      message: `${quantity}x ${item.name} đã được thêm vào giỏ.`,
      icon: 'bag-outline',
      iconBg: '#DDF268',
      buttons: [
        { text: 'Xem tiếp', variant: 'secondary' },
        { text: 'Mở giỏ hàng', variant: 'primary', onPress: () => router.push('/cart' as any) },
      ],
    });
  };
  // --- HẾT PHẦN 8 ---

  // ==========================================================================
  // 9. XỬ LÝ THÊM DANH MỤC MỚI & CHỌN MÓN "ĐANG ĐƯỢC MÊ" (ADMIN)
  // ==========================================================================
  const handleAddCategory = async () => {
    if (!isAdmin) return;
    const clean = newCatName.trim();
    if (!clean) {
      showBottomToast('Vui lòng nhập tên danh mục');
      return;
    }

    const existing = categories.find((c) => c.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setSelectedCat(existing);
      setNewCatName('');
      setCatModalVisible(false);
      showBottomToast(`Danh mục "${existing}" đã có sẵn`);
      return;
    }

    const updated = [...customCategories, clean];
    setCustomCategories(updated);
    setSelectedCat(clean);
    setNewCatName('');
    setCatModalVisible(false);
    try {
      await AsyncStorage.setItem(CUSTOM_CATEGORIES_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    showBottomToast(`Đã thêm danh mục "${clean}"`);
  };

  const openTrendingPicker = () => {
    if (!isAdmin) return;
    setDraftKeys(customTrendingKeys);
    setPickerVisible(true);
  };

  const toggleDraftKey = (key: string) => {
    if (!isAdmin) return;
    setDraftKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const saveTrendingSelection = async () => {
    if (!isAdmin) return;
    setCustomTrendingKeys(draftKeys);
    setPickerVisible(false);
    try {
      await AsyncStorage.setItem(TRENDING_STORAGE_KEY, JSON.stringify(draftKeys));
    } catch {}
    showBottomToast(
      draftKeys.length > 0
        ? `Đã cập nhật ${draftKeys.length} món lên "Đang được mê"`
        : 'Đã đặt lại danh sách mặc định "Đang được mê"'
    );
  };

  const matchaDrinkFromDb = useMemo(
    () => drinks.find((d) => (d.name || '').toLowerCase().includes('matcha')),
    [drinks]
  );

  const peachTeaDrinkFromDb = useMemo(
    () => drinks.find((d) => (d.name || '').toLowerCase().includes('đào')),
    [drinks]
  );
  // --- HẾT PHẦN 9 ---

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 16, 34) },
        ]}
      >
        {/* ====================================================================
            10. HEADER THƯƠNG HIỆU & NÚT GIỎ HÀNG
           ==================================================================== */}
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
        {/* --- HẾT PHẦN 10 --- */}

        {/* ====================================================================
            11. THANH TÌM KIẾM & BANNER NỔI BẬT
           ==================================================================== */}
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
            source={BANNER_DRINK_IMAGE}
            style={styles.bannerImg}
            resizeMode="cover"
          />
        </View>
        {/* --- HẾT PHẦN 11 --- */}

        {/* ====================================================================
            12. THANH LỌC DANH MỤC & NÚT "+ DANH MỤC" CHO ADMIN
           ==================================================================== */}
        <View style={styles.catRow}>
          {categories.map((cat) => {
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
          {isAdmin ? (
            <TouchableOpacity
              style={styles.addCatChip}
              onPress={() => {
                setNewCatName('');
                setCatModalVisible(true);
              }}
            >
              <Ionicons name="add" size={15} color="#173324" />
              <Text style={styles.addCatText}>Danh mục</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        {/* --- HẾT PHẦN 12 --- */}

        {/* ====================================================================
            13. KHU VỰC "ĐANG ĐƯỢC MÊ" (DANH SÁCH MÓN NỔI BẬT)
           ==================================================================== */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionSub}>CHỌN MÓN HÔM NAY</Text>
            <Text style={styles.sectionTitle}>Đang được mê</Text>
          </View>
          <View style={styles.sectionRightActions}>
            {isAdmin ? (
              <TouchableOpacity style={styles.pickTrendingBtn} onPress={openTrendingPicker}>
                <Ionicons name="checkmark-circle-outline" size={14} color="#173324" />
                <Text style={styles.pickTrendingText}>Chọn món</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity onPress={() => router.push('/(tabs)/menu' as any)}>
              <Text style={styles.seeAll}>Xem tất cả →</Text>
            </TouchableOpacity>
          </View>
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
        {/* --- HẾT PHẦN 13 --- */}

        {/* ====================================================================
            14. KHU VỰC TIN TỨC & ƯU ĐÃI ("CÓ GÌ MỚI Ở MÁT MƠ?")
           ==================================================================== */}
        <View style={styles.newsSection}>
          <Text style={styles.newsKicker}>TIN TỪ MÁT MƠ</Text>
          <Text style={styles.newsHeading}>Có gì mới ở Mát Mơ?</Text>

          <TouchableOpacity
            activeOpacity={0.88}
            style={[styles.newsCard, styles.newsCardPromo]}
            onPress={() => router.push('/(tabs)/menu' as any)}
          >
            <View style={styles.newsTextCol}>
              <View style={[styles.newsBadge, styles.badgePromo]}>
                <Text style={styles.badgePromoText}>GIẢM GIÁ</Text>
              </View>
              <Text style={styles.newsTitle}>Ưu đãi cuối tuần</Text>
              <Text style={styles.newsDesc}>Giảm 10% cho Trà đào cam sả.</Text>
            </View>
            <View style={styles.discountBox}>
              <Text style={styles.discountNum}>−10%</Text>
              <Text style={styles.discountSub}>CUỐI TUẦN</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.88}
            style={[styles.newsCard, styles.newsCardWhite]}
            onPress={() =>
              matchaDrinkFromDb
                ? handleOrder(matchaDrinkFromDb, 1)
                : router.push('/(tabs)/menu' as any)
            }
          >
            <View style={styles.newsTextCol}>
              <View style={[styles.newsBadge, styles.badgeTrending]}>
                <Text style={styles.badgeTrendingText}>ĐANG THỊNH HÀNH</Text>
              </View>
              <Text style={styles.newsTitle}>
                {matchaDrinkFromDb?.name || 'Matcha latte'}
              </Text>
              <Text style={styles.newsDesc}>
                {matchaDrinkFromDb?.subtitle ||
                  'Matcha Nhật đậm vị, hòa cùng sữa tươi.'}
              </Text>
            </View>
            <Image
              source={NEWS_IMAGE_MATCHA}
              style={styles.newsThumb}
              resizeMode="cover"
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.88}
            style={[styles.newsCard, styles.newsCardWarm]}
            onPress={() =>
              peachTeaDrinkFromDb
                ? handleOrder(peachTeaDrinkFromDb, 1)
                : router.push('/(tabs)/menu' as any)
            }
          >
            <View style={styles.newsTextCol}>
              <View style={[styles.newsBadge, styles.badgeNew]}>
                <Text style={styles.badgeNewText}>MÓN MỚI</Text>
              </View>
              <Text style={styles.newsTitle}>
                {peachTeaDrinkFromDb?.name || 'Trà đào cam sả'}
              </Text>
              <Text style={styles.newsDesc}>
                {peachTeaDrinkFromDb?.subtitle || 'Trà thanh, đào mọng, thơm sả.'}
              </Text>
            </View>
            <View style={styles.priceBox}>
              <Text style={styles.priceBoxNum}>
                {Number(peachTeaDrinkFromDb?.price || 45000).toLocaleString('vi-VN')}đ
              </Text>
              <Text style={styles.priceBoxSub}>GIÁ MỖI LY</Text>
            </View>
          </TouchableOpacity>
        </View>
        {/* --- HẾT PHẦN 14 --- */}
      </ScrollView>

      {/* ======================================================================
          15. HỘP THOẠI THÔNG BÁO, TOAST & CÁC MODAL CỦA ADMIN
         ====================================================================== */}
      <Modal visible={dialog.visible} transparent animationType="fade">
        <View style={styles.dialogOverlay}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogTopRow}>
              <View style={[styles.dialogIconBox, { backgroundColor: dialog.iconBg }]}>
                <Ionicons name={dialog.icon} size={20} color="#183526" />
              </View>
              <Text style={styles.dialogTag}>{dialog.tag}</Text>
            </View>

            <Text style={styles.dialogTitle}>{dialog.title}</Text>
            <Text style={styles.dialogMsg}>{dialog.message}</Text>

            <View style={styles.dialogBtnRow}>
              {dialog.buttons.map((btn, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={[
                    styles.dialogBtn,
                    btn.variant === 'secondary' ? styles.dialogBtnSec : styles.dialogBtnPri,
                  ]}
                  onPress={() => {
                    setDialog((prev) => ({ ...prev, visible: false }));
                    btn.onPress?.();
                  }}
                >
                  <Text style={styles.dialogBtnText}>{btn.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {toastText ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.bottomToast, { transform: [{ translateY: toastAnim }] }]}
        >
          <Ionicons name="sparkles-outline" size={16} color="#D8F275" />
          <Text style={styles.bottomToastText} numberOfLines={2}>
            {toastText}
          </Text>
        </Animated.View>
      ) : null}

      {isAdmin ? (
        <Modal
          animationType="fade"
          transparent
          visible={catModalVisible}
          onRequestClose={() => setCatModalVisible(false)}
        >
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerCard}>
              <Text style={styles.pickerTitle}>Thêm danh mục mới</Text>
              <Text style={styles.pickerSub}>
                Dùng chung cho Trang chủ &amp; Thực đơn. Khi lưu món thuộc danh mục này lên MongoDB, danh mục sẽ tự đồng bộ theo món.
              </Text>
              <TextInput
                style={styles.catInput}
                placeholder="VD: Trà sữa, Soda, Nước ép..."
                placeholderTextColor="#7A827B"
                value={newCatName}
                onChangeText={setNewCatName}
              />
              <View style={styles.pickerActions}>
                <TouchableOpacity
                  style={styles.cancelPickerBtn}
                  onPress={() => setCatModalVisible(false)}
                >
                  <Text style={styles.cancelPickerText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.savePickerBtn} onPress={handleAddCategory}>
                  <Text style={styles.savePickerText}>Thêm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}

      {isAdmin ? (
        <Modal
          animationType="slide"
          transparent
          visible={pickerVisible}
          onRequestClose={() => setPickerVisible(false)}
        >
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerCard}>
              <Text style={styles.pickerTitle}>Chọn món từ database lên "Đang được mê"</Text>
              <Text style={styles.pickerSub}>
                {draftKeys.length > 0
                  ? `Đang chọn ${draftKeys.length} món từ thực đơn.`
                  : 'Chưa chọn món riêng — đang hiển thị 4 món đầu trong database.'}
              </Text>

              <ScrollView style={styles.pickerList} showsVerticalScrollIndicator={false}>
                {drinks.map((d, idx) => {
                  const key = getDrinkKey(d, String(idx));
                  const checked = draftKeys.includes(key);
                  return (
                    <TouchableOpacity
                      key={key}
                      style={[styles.pickerRow, checked && styles.pickerRowActive]}
                      onPress={() => toggleDraftKey(key)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pickerDrinkName}>{d.name}</Text>
                        <Text style={styles.pickerDrinkCat}>
                          {d.category || 'Đồ uống'} · {Number(d.price || 0).toLocaleString('vi-VN')}đ
                        </Text>
                      </View>
                      <Ionicons
                        name={checked ? 'checkbox' : 'square-outline'}
                        size={22}
                        color={checked ? '#173324' : '#7A827B'}
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <View style={styles.pickerActions}>
                <TouchableOpacity
                  style={styles.resetBtn}
                  onPress={() => setDraftKeys([])}
                >
                  <Text style={styles.resetBtnText}>Bỏ chọn hết</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.cancelPickerBtn}
                  onPress={() => setPickerVisible(false)}
                >
                  <Text style={styles.cancelPickerText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.savePickerBtn}
                  onPress={saveTrendingSelection}
                >
                  <Text style={styles.savePickerText}>Lưu</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
      {/* --- HẾT PHẦN 15 --- */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F3' },
  scroll: { paddingHorizontal: 18, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#DDF268', justifyContent: 'center', alignItems: 'center' },
  logoText: { fontSize: 22, fontWeight: '800', color: '#173324' },
  cartBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#EAE6DD' },
  cartBadge: { position: 'absolute', top: -5, right: -5, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#D8F275', borderWidth: 1, borderColor: '#173324', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  cartBadgeText: { fontSize: 10, fontWeight: '800', color: '#173324' },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 14, height: 46, borderWidth: 1, borderColor: '#EAE6DD', marginBottom: 18 },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#173324' },

  banner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#DDF268', borderRadius: 24, paddingVertical: 18, paddingLeft: 18, paddingRight: 12, marginBottom: 18, overflow: 'hidden' },
  bannerContent: { flex: 1, paddingRight: 10 },
  bannerTag: { backgroundColor: '#173324', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, marginBottom: 10 },
  bannerTagText: { color: '#DDF268', fontSize: 10, fontWeight: '700' },
  bannerTitle: { fontSize: 23, fontWeight: '800', color: '#173324', lineHeight: 29 },
  bannerDesc: { fontSize: 13, color: '#2F4A3B', marginTop: 4, marginBottom: 14 },
  bannerBtn: { backgroundColor: '#FFFFFF', alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 },
  bannerBtnText: { fontSize: 13, fontWeight: '700', color: '#173324' },
  bannerEditBtn: { backgroundColor: '#173324', alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 },
  bannerEditBtnText: { fontSize: 13, fontWeight: '700', color: '#DDF268' },
  bannerImg: { width: 116, height: 148, borderRadius: 18, backgroundColor: '#DDF268' },

  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 },
  catChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE6DD' },
  catChipActive: { backgroundColor: '#173324', borderColor: '#173324' },
  catText: { fontSize: 13, fontWeight: '600', color: '#173324' },
  catTextActive: { color: '#FFFFFF' },
  addCatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#DDF268',
    borderWidth: 1,
    borderColor: '#173324',
  },
  addCatText: { fontSize: 13, fontWeight: '700', color: '#173324' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 },
  sectionSub: { fontSize: 10, fontWeight: '700', color: '#7A827B', letterSpacing: 0.5 },
  sectionTitle: { fontSize: 20, fontWeight: '800', color: '#173324', marginTop: 2 },
  sectionRightActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pickTrendingBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#D8F275', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  pickTrendingText: { fontSize: 12, fontWeight: '700', color: '#173324' },
  seeAll: { fontSize: 13, fontWeight: '600', color: '#4E5D52' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },

  newsSection: { marginTop: 14 },
  newsKicker: { fontSize: 11, fontWeight: '700', color: '#6A776E', letterSpacing: 0.8 },
  newsHeading: { fontSize: 24, fontWeight: '800', color: '#173324', marginTop: 2, marginBottom: 14 },
  newsCard: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 22, padding: 16, marginBottom: 12, borderWidth: 1 },
  newsCardPromo: { backgroundColor: '#F3F9DF', borderColor: '#E1EDC0' },
  newsCardWhite: { backgroundColor: '#FFFFFF', borderColor: '#EAE6DD' },
  newsCardWarm: { backgroundColor: '#FDF6EC', borderColor: '#F3E5D0' },
  newsTextCol: { flex: 1, paddingRight: 12 },
  newsBadge: { alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 8, marginBottom: 8 },
  badgePromo: { backgroundColor: '#173324' },
  badgePromoText: { color: '#DDF268', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  badgeTrending: { backgroundColor: '#E5F2DC' },
  badgeTrendingText: { color: '#275A2D', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  badgeNew: { backgroundColor: '#F6E3C8' },
  badgeNewText: { color: '#8A5319', fontSize: 10, fontWeight: '800', letterSpacing: 0.4 },
  newsTitle: { fontSize: 17, fontWeight: '800', color: '#173324' },
  newsDesc: { fontSize: 13, color: '#636B65', marginTop: 3, lineHeight: 18 },

  discountBox: { width: 84, height: 84, borderRadius: 18, backgroundColor: '#DDF268', alignItems: 'center', justifyContent: 'center' },
  discountNum: { fontSize: 18, fontWeight: '900', color: '#173324' },
  discountSub: { fontSize: 9, fontWeight: '800', color: '#2F4A3B', marginTop: 2, letterSpacing: 0.4 },

  newsThumb: { width: 84, height: 84, borderRadius: 18, backgroundColor: '#E5F2DC' },

  priceBox: { width: 84, height: 84, borderRadius: 18, backgroundColor: '#F8E5C6', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  priceBoxNum: { fontSize: 15, fontWeight: '900', color: '#8A5319' },
  priceBoxSub: { fontSize: 9, fontWeight: '800', color: '#8A5319', marginTop: 2, letterSpacing: 0.3 },

  dialogOverlay: { flex: 1, backgroundColor: 'rgba(24, 53, 38, 0.36)', justifyContent: 'center', padding: 22 },
  dialogCard: { backgroundColor: '#FBF9F2', borderRadius: 24, padding: 20, borderWidth: 1, borderColor: '#E7E5DA' },
  dialogTopRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  dialogIconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dialogTag: { fontSize: 11, fontWeight: '800', color: '#5E6B62', letterSpacing: 0.8 },
  dialogTitle: { fontSize: 21, fontWeight: '800', color: '#183526', marginBottom: 6 },
  dialogMsg: { fontSize: 14, color: '#5E6B62', lineHeight: 20 },
  dialogBtnRow: { flexDirection: 'row', gap: 10, marginTop: 18 },
  dialogBtn: { flex: 1, paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  dialogBtnPri: { backgroundColor: '#D8F275' },
  dialogBtnSec: { backgroundColor: '#EFECE3' },
  dialogBtnText: { fontSize: 14, fontWeight: '700', color: '#183526' },

  bottomToast: { position: 'absolute', left: 16, right: 16, bottom: 24, backgroundColor: '#183526', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 8 },
  bottomToastText: { flex: 1, color: '#FAF8F3', fontSize: 13, fontWeight: '600' },

  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  pickerCard: { backgroundColor: '#FAF8F3', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '80%' },
  pickerTitle: { fontSize: 18, fontWeight: '800', color: '#173324' },
  pickerSub: { fontSize: 12, color: '#636B65', marginTop: 4, marginBottom: 12 },
  catInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE6DD',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: '#173324',
    marginBottom: 10,
  },
  pickerList: { maxHeight: 340 },
  pickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FFFFFF', padding: 12, borderRadius: 14, borderWidth: 1, borderColor: '#EAE6DD', marginBottom: 8 },
  pickerRowActive: { borderColor: '#173324', backgroundColor: '#F3F9DF' },
  pickerDrinkName: { fontSize: 14, fontWeight: '700', color: '#173324' },
  pickerDrinkCat: { fontSize: 12, color: '#636B65', marginTop: 2 },
  pickerActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  resetBtn: { paddingHorizontal: 12, paddingVertical: 10, borderRadius: 12, backgroundColor: '#EAE6DD' },
  resetBtnText: { fontSize: 12, fontWeight: '700', color: '#173324' },
  cancelPickerBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12 },
  cancelPickerText: { fontSize: 13, fontWeight: '600', color: '#636B65' },
  savePickerBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, backgroundColor: '#173324' },
  savePickerText: { fontSize: 13, fontWeight: '800', color: '#DDF268' },
});