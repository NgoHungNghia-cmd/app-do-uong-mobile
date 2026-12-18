// ============================================================================
// 1. IMPORT THƯ VIỆN & COMPONENT PHỤ THUỘC
// ============================================================================
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, Image, Modal, Animated } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { DrinkItem } from '../../components/DrinkCard';
import { ORDER_IMAGE_MAP } from './orders';
// --- HẾT PHẦN 1 ---

// ============================================================================
// 2. CẤU HÌNH API, HÌNH ẢNH & DỮ LIỆU ĐÁNH GIÁ
// ============================================================================
import { API_BASE_URL as API_URL } from '../../constants/api';
const BANNER_DRINK_IMAGE = require('../../components/drink-images/tradaocamsa.png');
const NEWS_IMAGE_MATCHA = require('../../components/drink-images/matcha.jpg');
const TICKER_DRINKS_KEY = 'MATMO_REVIEW_TICKER_DRINK_IDS';

type ReviewHighlight = { _id?: string; drinkId?: string; drinkName: string; rating: number; comment: string; userName?: string; drinkImage?: string };
type MatMoDialogState = { visible: boolean; tag: string; title: string; message: string; icon: keyof typeof Ionicons.glyphMap; iconBg: string; buttons: { text: string; variant?: 'primary' | 'secondary'; onPress?: () => void }[] };

const getDrinkKey = (d: DrinkItem, fallback = '') => String(d._id || d.id || d.name || fallback);

function resolveThumb(rawVal?: string, drinkName?: string) {
  const raw = (rawVal || '').trim(), lower = raw.toLowerCase();
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('data:image') || lower.startsWith('file://')) return { uri: raw };
  if (raw && ORDER_IMAGE_MAP[raw]) return ORDER_IMAGE_MAP[raw];
  if (lower && ORDER_IMAGE_MAP[lower]) return ORDER_IMAGE_MAP[lower];
  if (lower && ORDER_IMAGE_MAP[`${lower}.jpg`]) return ORDER_IMAGE_MAP[`${lower}.jpg`];

  const name = (drinkName || '').toLowerCase();
  if (name.includes('matcha') && ORDER_IMAGE_MAP['matcha.jpg']) return ORDER_IMAGE_MAP['matcha.jpg'];
  if (name.includes('bạc xỉu') && ORDER_IMAGE_MAP['bacxiu.jpg']) return ORDER_IMAGE_MAP['bacxiu.jpg'];
  if ((name.includes('cà phê') || name.includes('cafe')) && ORDER_IMAGE_MAP['cafe.jpg']) return ORDER_IMAGE_MAP['cafe.jpg'];
  if ((name.includes('đào') || name.includes('trà')) && ORDER_IMAGE_MAP['tradao.jpg']) return ORDER_IMAGE_MAP['tradao.jpg'];
  return NEWS_IMAGE_MATCHA;
}

function renderStars(rating: number) {
  const safe = Math.max(1, Math.min(5, Number(rating) || 5));
  return `${'★'.repeat(safe)}${'☆'.repeat(5 - safe)}`;
}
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
  // 4. STATE DANH SÁCH MÓN, TÌM KIẾM TRÊN ĐẦU & DẢI ĐÁNH GIÁ TỰ CHẠY
  // ==========================================================================
  const [drinks, setDrinks] = useState<DrinkItem[]>([]);
  const [search, setSearch] = useState('');
  const [allReviews, setAllReviews] = useState<ReviewHighlight[]>([]);
  const [selectedDrinkIds, setSelectedDrinkIds] = useState<string[]>([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [draftDrinkIds, setDraftDrinkIds] = useState<string[]>([]);
  const [activeReviewIdx, setActiveReviewIdx] = useState(0);
  const [selectedReview, setSelectedReview] = useState<ReviewHighlight | null>(null);

  const searchResults = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return [];
    return drinks.filter((d) => (d.name || '').toLowerCase().includes(q)).slice(0, 6);
  }, [drinks, search]);

  const reviews = useMemo(() => {
    if (allReviews.length === 0) return [];
    if (selectedDrinkIds.length === 0) return allReviews;
    const matched = allReviews.filter((r) => r.drinkId && selectedDrinkIds.includes(String(r.drinkId)));
    return matched.length > 0 ? matched : allReviews;
  }, [allReviews, selectedDrinkIds]);

  const currentReview = reviews[activeReviewIdx] || reviews[0];
  // --- HẾT PHẦN 4 ---

  // ==========================================================================
  // 5. HỘP THOẠI TÙY CHỈNH MÁT MƠ & TOAST
  // ==========================================================================
  const [dialog, setDialog] = useState<MatMoDialogState>({ visible: false, tag: 'GIỎ HÀNG', title: '', message: '', icon: 'bag-check-outline', iconBg: '#DDF268', buttons: [] });
  const [toastText, setToastText] = useState('');
  const toastAnim = useRef(new Animated.Value(70)).current;
  const lastNotifiedUserRef = useRef<string>('');

  const showBottomToast = (msg: string) => {
    setToastText(msg);
    Animated.timing(toastAnim, { toValue: 0, duration: 200, useNativeDriver: true }).start();
    setTimeout(() => Animated.timing(toastAnim, { toValue: 70, duration: 200, useNativeDriver: true }).start(() => setToastText('')), 2600);
  };
  // --- HẾT PHẦN 5 ---

  // ==========================================================================
  // 6. TẢI ĐỒ UỐNG, CẤU HÌNH ADMIN & ĐÁNH GIÁ TỪ MONGODB
  // ==========================================================================
  useEffect(() => {
    const u = user as any;
    const uKey = String(u?.id || u?._id || u?.email || u?.name || '');
    if (uKey && uKey !== lastNotifiedUserRef.current) {
      lastNotifiedUserRef.current = uKey;
      showBottomToast(`${u?.name || u?.email || 'Tài khoản'} đã đăng nhập vào Mát Mơ`);
    } else if (!uKey) lastNotifiedUserRef.current = '';
  }, [user]);

  useEffect(() => {
    AsyncStorage.getItem(TICKER_DRINKS_KEY)
      .then((saved) => {
        if (!saved) return;
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setSelectedDrinkIds(parsed.map(String));
      })
      .catch(() => {});

    fetch(`${API_URL}/drinks`).then((res) => res.json()).then((data) => { if (Array.isArray(data)) setDrinks(data); }).catch((error) => console.error('Lỗi lấy dữ liệu đồ uống:', error));
    fetch(`${API_URL}/reviews`).then((res) => res.json()).then((data) => {
      const list = Array.isArray(data) ? data : Array.isArray(data?.reviews) ? data.reviews : [];
      if (list.length > 0) {
        setAllReviews(list.map((r: any) => ({ _id: String(r._id || r.id || Math.random()), drinkId: r.drinkId ? String(r.drinkId) : undefined, drinkName: r.drinkName || r.drink?.name || 'Đồ uống Mát Mơ', rating: Number(r.rating || 5), comment: r.comment || '', userName: r.userName || r.user?.name || 'Khách hàng', drinkImage: r.drinkImage || r.image || '' })));
        setActiveReviewIdx(0);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => { setActiveReviewIdx(0); }, [selectedDrinkIds]);

  useEffect(() => {
    if (reviews.length <= 1) return;
    const timer = setInterval(() => setActiveReviewIdx((prev) => (prev + 1) % reviews.length), 3500);
    return () => clearInterval(timer);
  }, [reviews.length]);
  // --- HẾT PHẦN 6 ---

  // ==========================================================================
  // 7. ĐIỀU HƯỚNG, ĐẶT HÀNG NHANH & CHỌN MÓN HIỂN THỊ (ADMIN)
  // ==========================================================================
  const goToMenuDrink = (drink?: DrinkItem, openDetail = false) => {
    setSearch('');
    if (!drink) return router.push('/(tabs)/menu' as any);
    router.push({ pathname: '/(tabs)/menu' as any, params: { drinkId: String(drink._id || drink.id || ''), q: drink.name || '', ...(openDetail ? { openDetail: '1' } : {}) } });
  };

  const handleQuickOrder = (item: DrinkItem) => {
    const basePrice = Number(item.price || 0);
    addToCart({ drinkId: String(item._id || item.id || item.name), name: item.name, image: item.image || item.imageUrl || '', basePrice, extraPrice: 0, size: 'M', sweetness: 'Vừa', ice: 'Đá thường', quantity: 1 });
    showBottomToast(`${user?.name || user?.email || 'Khách hàng'} đã thêm 1x ${item.name} vào giỏ`);
    setDialog({ visible: true, tag: 'GIỎ HÀNG', title: 'Đã thêm vào giỏ hàng', message: `1x ${item.name} đã được thêm vào giỏ.`, icon: 'bag-outline', iconBg: '#DDF268', buttons: [{ text: 'Xem tiếp', variant: 'secondary' }, { text: 'Mở giỏ hàng', variant: 'primary', onPress: () => router.push('/cart' as any) }] });
  };

  const toggleDraftDrink = (id: string) => setDraftDrinkIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const saveTickerDrinks = async () => {
    setSelectedDrinkIds(draftDrinkIds);
    setPickerVisible(false);
    try { await AsyncStorage.setItem(TICKER_DRINKS_KEY, JSON.stringify(draftDrinkIds)); } catch {}
    showBottomToast(draftDrinkIds.length > 0 ? `Đã chọn ${draftDrinkIds.length} món cho dải đánh giá` : 'Đang hiển thị tất cả đánh giá từ MongoDB');
  };

  const matchaDrinkFromDb = useMemo(() => drinks.find((d) => (d.name || '').toLowerCase().includes('matcha')), [drinks]);
  const peachTeaDrinkFromDb = useMemo(() => drinks.find((d) => (d.name || '').toLowerCase().includes('đào')), [drinks]);
  // --- HẾT PHẦN 7 ---

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.scroll, { paddingTop: Math.max(insets.top + 14, 30) }]}>
        {/* 8. HEADER */}
        <View style={styles.header}>
          <View style={styles.logoRow}><View style={styles.logoIcon}><Ionicons name="cafe-outline" size={20} color="#173324" /></View><Text style={styles.logoText}>mát mơ.</Text></View>
          <TouchableOpacity style={styles.cartBtn} onPress={() => router.push('/cart' as any)}>
            <Ionicons name="bag-outline" size={20} color="#173324" />
            {totalItems > 0 ? <View style={styles.cartBadge}><Text style={styles.cartBadgeText}>{totalItems}</Text></View> : null}
          </TouchableOpacity>
        </View>

        {/* 9. TÌM KIẾM ĐẦU TRANG */}
        <View style={styles.searchWrap}>
          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color="#7A827B" />
            <TextInput style={styles.searchInput} placeholder="Tìm món bạn thích..." placeholderTextColor="#7A827B" value={search} onChangeText={setSearch} />
            {search.trim() ? <TouchableOpacity onPress={() => setSearch('')}><Ionicons name="close-circle" size={18} color="#9AA39B" /></TouchableOpacity> : null}
          </View>
          {search.trim().length > 0 ? (
            <View style={styles.searchDropdown}>
              {searchResults.length > 0 ? searchResults.map((drink, idx) => (
                <TouchableOpacity key={drink._id || drink.id || String(idx)} style={[styles.searchResultRow, idx < searchResults.length - 1 && styles.searchResultBorder]} onPress={() => goToMenuDrink(drink, true)}>
                  <Image source={resolveThumb(drink.image || drink.imageUrl, drink.name)} style={styles.searchResultThumb} resizeMode="cover" />
                  <View style={{ flex: 1 }}><Text style={styles.searchResultName} numberOfLines={1}>{drink.name}</Text><Text style={styles.searchResultPrice}>{Number(drink.price || 0).toLocaleString('vi-VN')}đ</Text></View>
                  <Ionicons name="chevron-forward" size={18} color="#7A827B" />
                </TouchableOpacity>
              )) : <Text style={styles.searchEmptyText}>Không tìm thấy món "{search.trim()}"</Text>}
            </View>
          ) : null}
        </View>

        {/* 10. HERO */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}><View style={styles.heroPill}><Text style={styles.heroPillText}>✦ MÁT MƠ MÙA HÈ</Text></View><Text style={styles.heroSeasonLabel}>MÓN THEO MÙA</Text></View>
          <View style={styles.heroBodyRow}>
            <View style={styles.heroTextCol}><Text style={styles.heroTitle}>Chạm vị{'\n'}mùa hè.</Text><Text style={styles.heroSubtitle}>Trà đào cam sả</Text><Text style={styles.heroDesc}>Trà thanh, đào mọng, thơm sả.</Text></View>
            <View style={styles.heroImageFrame}><Image source={BANNER_DRINK_IMAGE} style={styles.heroImg} resizeMode="cover" /></View>
          </View>
          <TouchableOpacity activeOpacity={0.9} style={styles.heroCtaBtn} onPress={() => router.push('/(tabs)/menu' as any)}>
            <Text style={styles.heroCtaText}>{isAdmin ? 'Quản lý thực đơn' : 'Khám phá thực đơn'}</Text>
            <Ionicons name="arrow-forward" size={18} color="#133223" />
          </TouchableOpacity>
        </View>

        {/* 11. BANNER -10% */}
        <TouchableOpacity activeOpacity={0.88} style={styles.promoStrip} onPress={() => goToMenuDrink(peachTeaDrinkFromDb, true)}>
          <View style={styles.promoDiscountBadge}><Text style={styles.promoDiscountText}>−10%</Text></View>
          <View style={styles.promoCopy}><Text style={styles.promoKicker}>ƯU ĐÃI CUỐI TUẦN</Text><Text style={styles.promoTitle}>Giảm 10% cho Trà đào cam sả</Text></View>
        </TouchableOpacity>

        {/* 12. DẢI ĐÁNH GIÁ TỰ CHẠY (ADMIN CHỌN MÓN + BẤM MỞ CHI TIẾT) */}
        {currentReview ? (
          <TouchableOpacity activeOpacity={0.9} style={styles.reviewTickerCard} onPress={() => setSelectedReview(currentReview)}>
            <View style={styles.reviewTickerHeader}>
              <View style={styles.reviewTickerBadge}><Ionicons name="chatbubble-ellipses" size={12} color="#173324" /><Text style={styles.reviewTickerBadgeText}>ĐÁNH GIÁ NỔI BẬT</Text></View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {isAdmin ? (
                  <TouchableOpacity style={styles.adminPickBtn} onPress={() => { setDraftDrinkIds(selectedDrinkIds); setPickerVisible(true); }}>
                    <Ionicons name="options-outline" size={12} color="#173324" />
                    <Text style={styles.adminPickText}>Chọn món</Text>
                  </TouchableOpacity>
                ) : null}
                <Text style={styles.reviewDots}>{activeReviewIdx + 1}/{reviews.length}</Text>
                <Ionicons name="expand-outline" size={14} color="#636B65" />
              </View>
            </View>
            <View style={styles.reviewBodyRow}>
              <Image source={resolveThumb(currentReview.drinkImage, currentReview.drinkName)} style={styles.reviewDrinkThumb} resizeMode="cover" />
              <View style={styles.reviewTextCol}>
                <Text style={styles.reviewDrinkName} numberOfLines={1}>{currentReview.drinkName}</Text>
                <View style={styles.reviewStarRow}><Text style={styles.reviewStars}>{renderStars(currentReview.rating)}</Text><Text style={styles.reviewUserName}>· {currentReview.userName || 'Khách hàng'}</Text></View>
                <Text style={styles.reviewComment} numberOfLines={2}>"{currentReview.comment}"</Text>
              </View>
            </View>
          </TouchableOpacity>
        ) : null}

        {/* 13. CÓ GÌ MỚI Ở MÁT MƠ? (THÔNG BÁO NOEL & MÓN MỚI) */}
        <View style={styles.newsSection}>
          <View style={styles.newsHeaderRow}>
            <View><Text style={styles.newsKicker}>MÙA LỄ HỘI 2026</Text><Text style={styles.newsHeading}>Sắp đến Noel có gì mới?</Text></View>
            <View style={styles.newsSparkleBtn}><Ionicons name="snow-outline" size={18} color="#B42318" /></View>
          </View>
          <View style={styles.digestListCard}>
            <TouchableOpacity activeOpacity={0.85} style={styles.digestRow} onPress={() => router.push('/(tabs)/menu' as any)}>
              <View style={styles.digestNoelBox}><Text style={styles.digestNoelText}>-20%</Text></View>
              <View style={styles.digestInfo}><Text style={styles.digestTagNoel}>ƯU ĐÃI GIÁNG SINH</Text><Text style={styles.digestTitle}>Giảm 20% mừng Noel</Text><Text style={styles.digestSub} numberOfLines={1}>Áp dụng hóa đơn từ 2 ly · 20/12 – 26/12</Text></View>
            </TouchableOpacity>
            <View style={styles.digestDivider} />
            <TouchableOpacity activeOpacity={0.85} style={styles.digestRow} onPress={() => matchaDrinkFromDb ? handleQuickOrder(matchaDrinkFromDb) : router.push('/(tabs)/menu' as any)}>
              <Image source={NEWS_IMAGE_MATCHA} style={styles.digestThumb} resizeMode="cover" />
              <View style={styles.digestInfo}><Text style={styles.digestTagTrending}>MÓN MỚI MÙA ĐÔNG</Text><Text style={styles.digestTitle}>{matchaDrinkFromDb?.name || 'Matcha Kem Tuyết Noel'}</Text><Text style={styles.digestSub} numberOfLines={1}>{matchaDrinkFromDb?.subtitle || 'Matcha Nhật · Kem cheese béo mịn · Đón đông'}</Text></View>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* 14. MODAL CHỌN MÓN (ADMIN), CHI TIẾT BÌNH LUẬN, DIALOG & TOAST */}
      {isAdmin ? (
        <Modal visible={pickerVisible} transparent animationType="slide" onRequestClose={() => setPickerVisible(false)}>
          <View style={styles.pickerOverlay}>
            <View style={styles.pickerCard}>
              <Text style={styles.pickerTitle}>Chọn món hiển thị ở dải đánh giá</Text>
              <Text style={styles.pickerSub}>{draftDrinkIds.length > 0 ? `Đang chọn ${draftDrinkIds.length} món.` : 'Chưa chọn — đang chạy tất cả bình luận từ MongoDB.'}</Text>
              <ScrollView style={styles.pickerList} showsVerticalScrollIndicator={false}>
                {drinks.map((d, idx) => {
                  const id = String(d._id || d.id || getDrinkKey(d, String(idx)));
                  const checked = draftDrinkIds.includes(id);
                  return (
                    <TouchableOpacity key={id} style={[styles.pickerRow, checked && styles.pickerRowActive]} onPress={() => toggleDraftDrink(id)}>
                      <View style={{ flex: 1 }}><Text style={styles.pickerDrinkName}>{d.name}</Text><Text style={styles.pickerDrinkCat}>{d.category || 'Đồ uống'} · {Number(d.price || 0).toLocaleString('vi-VN')}đ</Text></View>
                      <Ionicons name={checked ? 'checkbox' : 'square-outline'} size={22} color={checked ? '#173324' : '#7A827B'} />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <View style={styles.pickerActions}>
                <TouchableOpacity style={styles.resetBtn} onPress={() => setDraftDrinkIds([])}><Text style={styles.resetBtnText}>Bỏ chọn hết</Text></TouchableOpacity>
                <TouchableOpacity style={styles.cancelPickerBtn} onPress={() => setPickerVisible(false)}><Text style={styles.cancelPickerText}>Hủy</Text></TouchableOpacity>
                <TouchableOpacity style={styles.savePickerBtn} onPress={saveTickerDrinks}><Text style={styles.savePickerText}>Lưu</Text></TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}

      <Modal visible={Boolean(selectedReview)} transparent animationType="fade" onRequestClose={() => setSelectedReview(null)}>
        <View style={styles.dialogOverlay}>
          <View style={styles.reviewModalCard}>
            {selectedReview ? (
              <>
                <Image source={resolveThumb(selectedReview.drinkImage, selectedReview.drinkName)} style={styles.reviewModalImage} resizeMode="cover" />
                <Text style={styles.reviewModalDrink}>{selectedReview.drinkName}</Text>
                <View style={styles.reviewStarRow}><Text style={styles.reviewStars}>{renderStars(selectedReview.rating)}</Text><Text style={styles.reviewUserName}>· {selectedReview.userName || 'Khách hàng'}</Text></View>
                <Text style={styles.reviewModalComment}>"{selectedReview.comment}"</Text>
                <View style={styles.dialogBtnRow}>
                  <TouchableOpacity style={[styles.dialogBtn, styles.dialogBtnSec]} onPress={() => setSelectedReview(null)}><Text style={styles.dialogBtnText}>Đóng</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.dialogBtn, styles.dialogBtnPri, styles.reviewMenuBtn]} onPress={() => {
                    const matched = drinks.find((d) => (selectedReview.drinkId && String(d._id || d.id) === String(selectedReview.drinkId)) || (d.name || '').toLowerCase() === (selectedReview.drinkName || '').toLowerCase());
                    setSelectedReview(null);
                    goToMenuDrink(matched || ({ name: selectedReview.drinkName } as DrinkItem), true);
                  }}><Text style={styles.dialogBtnText} numberOfLines={1} adjustsFontSizeToFit>Xem món bên thực đơn</Text></TouchableOpacity>
                </View>
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      <Modal visible={dialog.visible} transparent animationType="fade">
        <View style={styles.dialogOverlay}>
          <View style={styles.dialogCard}>
            <View style={styles.dialogTopRow}><View style={[styles.dialogIconBox, { backgroundColor: dialog.iconBg }]}><Ionicons name={dialog.icon} size={20} color="#183526" /></View><Text style={styles.dialogTag}>{dialog.tag}</Text></View>
            <Text style={styles.dialogTitle}>{dialog.title}</Text>
            <Text style={styles.dialogMsg}>{dialog.message}</Text>
            <View style={styles.dialogBtnRow}>
              {dialog.buttons.map((btn, idx) => (
                <TouchableOpacity key={idx} style={[styles.dialogBtn, btn.variant === 'secondary' ? styles.dialogBtnSec : styles.dialogBtnPri]} onPress={() => { setDialog((prev) => ({ ...prev, visible: false })); btn.onPress?.(); }}>
                  <Text style={styles.dialogBtnText}>{btn.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {toastText ? (
        <Animated.View pointerEvents="none" style={[styles.bottomToast, { transform: [{ translateY: toastAnim }] }]}>
          <Ionicons name="sparkles-outline" size={16} color="#D8F275" />
          <Text style={styles.bottomToastText} numberOfLines={2}>{toastText}</Text>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F3' },
  scroll: { paddingHorizontal: 18, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  logoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: '#DDF268', justifyContent: 'center', alignItems: 'center' },
  logoText: { fontSize: 22, fontWeight: '800', color: '#173324' },
  cartBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#EAE6DD' },
  cartBadge: { position: 'absolute', top: -5, right: -5, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#D8F275', borderWidth: 1, borderColor: '#173324', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  cartBadgeText: { fontSize: 10, fontWeight: '800', color: '#173324' },

  searchWrap: { marginBottom: 14, zIndex: 20 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 14, height: 46, borderWidth: 1, borderColor: '#EAE6DD' },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#173324' },
  searchDropdown: { marginTop: 6, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#EAE6DD', overflow: 'hidden' },
  searchResultRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 10 },
  searchResultBorder: { borderBottomWidth: 1, borderBottomColor: '#F1EFE8' },
  searchResultThumb: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#E5F2DC' },
  searchResultName: { fontSize: 14, fontWeight: '700', color: '#173324' },
  searchResultPrice: { fontSize: 12, color: '#5E6B62', marginTop: 2 },
  searchEmptyText: { padding: 14, fontSize: 13, color: '#636B65', textAlign: 'center' },

  heroCard: { backgroundColor: '#133223', borderRadius: 26, padding: 18, marginBottom: 14 },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  heroPill: { backgroundColor: '#1E4633', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  heroPillText: { color: '#DDF268', fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  heroSeasonLabel: { color: '#A9C2B3', fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  heroBodyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 },
  heroTextCol: { flex: 1 },
  heroTitle: { fontSize: 34, fontWeight: '900', color: '#FFFFFF', lineHeight: 38, marginBottom: 8 },
  heroSubtitle: { fontSize: 15, fontWeight: '700', color: '#DDF268', marginBottom: 3 },
  heroDesc: { fontSize: 13, color: '#CBE0D3', lineHeight: 18 },
  heroImageFrame: { width: 128, height: 164, borderRadius: 22, backgroundColor: '#DDF268', overflow: 'hidden' },
  heroImg: { width: '100%', height: '100%' },
  heroCtaBtn: { backgroundColor: '#DDF268', borderRadius: 16, paddingVertical: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroCtaText: { fontSize: 15, fontWeight: '800', color: '#133223' },

  promoStrip: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#F1F6DF', borderRadius: 22, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: '#E1ECC0' },
  promoDiscountBadge: { width: 68, height: 62, borderRadius: 16, backgroundColor: '#DDF268', alignItems: 'center', justifyContent: 'center' },
  promoDiscountText: { fontSize: 19, fontWeight: '900', color: '#173324' },
  promoCopy: { flex: 1 },
  promoKicker: { fontSize: 10, fontWeight: '800', color: '#5F6F64', letterSpacing: 0.7, marginBottom: 2 },
  promoTitle: { fontSize: 16, fontWeight: '800', color: '#173324', lineHeight: 21 },

  reviewTickerCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 14, marginBottom: 18, borderWidth: 1, borderColor: '#E7E4DA' },
  reviewTickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  reviewTickerBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#E9F4C9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  reviewTickerBadgeText: { fontSize: 10, fontWeight: '800', color: '#173324', letterSpacing: 0.5 },
  adminPickBtn: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#DDF268', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  adminPickText: { fontSize: 10, fontWeight: '800', color: '#173324' },
  reviewDots: { fontSize: 11, fontWeight: '700', color: '#7A827B' },
  reviewBodyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  reviewDrinkThumb: { width: 68, height: 68, borderRadius: 16, backgroundColor: '#E5F2DC' },
  reviewTextCol: { flex: 1 },
  reviewDrinkName: { fontSize: 17, fontWeight: '900', color: '#173324' },
  reviewStarRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2, marginBottom: 3 },
  reviewStars: { fontSize: 13, color: '#E5A000', letterSpacing: 0.5 },
  reviewUserName: { fontSize: 12, fontWeight: '600', color: '#636B65' },
  reviewComment: { fontSize: 13, color: '#2F3A33', lineHeight: 18 },
  reviewModalCard: { backgroundColor: '#FBF9F2', borderRadius: 24, padding: 18, borderWidth: 1, borderColor: '#E7E5DA' },
  reviewModalImage: { width: '100%', height: 190, borderRadius: 18, backgroundColor: '#E5F2DC', marginBottom: 14 },
  reviewModalDrink: { fontSize: 20, fontWeight: '900', color: '#173324' },
  reviewModalComment: { fontSize: 14, color: '#2F3A33', lineHeight: 21, marginTop: 10 },
  reviewMenuBtn: { flex: 1.75, paddingHorizontal: 10 },

  pickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  pickerCard: { backgroundColor: '#FAF8F3', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '80%' },
  pickerTitle: { fontSize: 18, fontWeight: '800', color: '#173324' },
  pickerSub: { fontSize: 12, color: '#636B65', marginTop: 4, marginBottom: 12 },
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

  newsSection: { marginBottom: 10 },
  newsHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  newsKicker: { fontSize: 11, fontWeight: '700', color: '#B42318', letterSpacing: 0.8 },
  newsHeading: { fontSize: 24, fontWeight: '800', color: '#173324', marginTop: 2 },
  newsSparkleBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FEE4E2', alignItems: 'center', justifyContent: 'center' },
  digestListCard: { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#EAE6DD', overflow: 'hidden' },
  digestRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14 },
  digestDivider: { height: 1, backgroundColor: '#EFECE4', marginHorizontal: 14 },
  digestThumb: { width: 62, height: 62, borderRadius: 14, backgroundColor: '#E5F2DC' },
  digestNoelBox: { width: 62, height: 62, borderRadius: 14, backgroundColor: '#B42318', alignItems: 'center', justifyContent: 'center' },
  digestNoelText: { fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  digestInfo: { flex: 1 },
  digestTagNoel: { fontSize: 10, fontWeight: '800', color: '#B42318', letterSpacing: 0.6, marginBottom: 2 },
  digestTagTrending: { fontSize: 10, fontWeight: '800', color: '#275A2D', letterSpacing: 0.6, marginBottom: 2 },
  digestTitle: { fontSize: 17, fontWeight: '800', color: '#173324' },
  digestSub: { fontSize: 13, color: '#636B65', marginTop: 2 },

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
});