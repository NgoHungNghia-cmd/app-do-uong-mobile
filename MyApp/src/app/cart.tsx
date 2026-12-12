import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL, BASE_URL } from '../constants/api';

const SHIPPING_FEE = 15000;
const FALLBACK_DRINK_IMAGE =
  'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=400';

const formatVND = (amount: number) =>
  amount.toLocaleString('vi-VN') + 'đ';

export default function CartScreen() {
  const router = useRouter();
  const { items, totalItems, subtotal, updateQuantity, clearCart } = useCart();
  const auth = useAuth() as any;

  const currentUser = auth?.user || null;
  const authToken = auth?.token || currentUser?.token || '';

  const [address, setAddress] = useState(currentUser?.address || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'BANK'>('COD');

  const [editModal, setEditModal] = useState<'promo' | 'payment' | null>(null);
  const [tempInput, setTempInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentUser?.address && !address) {
      setAddress(currentUser.address);
    }
    if (currentUser?.phone && !phone) {
      setPhone(currentUser.phone);
    }
  }, [currentUser]);

  const finalTotal = Math.max(
    0,
    subtotal - discount + (items.length > 0 ? SHIPPING_FEE : 0)
  );

  const resolveImageUri = (img?: string) => {
    if (!img || !img.trim()) return FALLBACK_DRINK_IMAGE;
    const trimmed = img.trim();
    if (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('data:image') ||
      trimmed.startsWith('file://')
    ) {
      return trimmed;
    }
    if (trimmed.includes('/')) {
      return `${BASE_URL}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
    }
    return `${BASE_URL}/uploads/${trimmed}`;
  };

  const handleApplyPromo = () => {
    const code = tempInput.trim().toUpperCase();
    setPromoCode(code);
    if (code === 'MATMO10' || code === 'FREESHIP') {
      setDiscount(15000);
      Alert.alert('Áp dụng thành công', 'Giảm 15.000đ cho đơn hàng của bạn!');
    } else if (!code) {
      setDiscount(0);
    } else {
      setDiscount(0);
      Alert.alert('Mã chưa hợp lệ', 'Thử mã FREESHIP hoặc MATMO10 nhé!');
    }
    setEditModal(null);
  };

  const handlePlaceOrder = async () => {
    if (items.length === 0) return;

    if (!address.trim()) {
      Alert.alert('Thiếu địa chỉ', 'Vui lòng nhập địa chỉ giao đến trước khi đặt hàng.');
      return;
    }

    if (!currentUser && !authToken) {
      Alert.alert('Chưa đăng nhập', 'Bạn vui lòng đăng nhập để đặt món nhé!', [
        { text: 'Để sau', style: 'cancel' },
        { text: 'Đăng nhập', onPress: () => router.push('/auth' as any) },
      ]);
      return;
    }

    try {
      setSubmitting(true);

      const formattedItems = items.map((item) => {
        const unitPrice = item.basePrice + (item.extraPrice || 0);
        const optionText = [item.size, item.sweetness, item.ice]
          .filter(Boolean)
          .join(' · ');
        return {
          drinkId: item.drinkId,
          name: item.name,
          drinkName: optionText ? `${item.name} (${optionText})` : item.name,
          image: item.image || '',
          size: item.size,
          sweetness: item.sweetness,
          ice: item.ice,
          quantity: item.quantity,
          price: unitPrice,
        };
      });

      const payload = {
        status: 'Đang xử lý',
        recipientName: currentUser?.name || currentUser?.email || 'Khách hàng',
        phone: phone.trim() || currentUser?.phone || '',
        address: address.trim(),
        paymentMethod,
        promoCode,
        subtotal,
        shippingFee: SHIPPING_FEE,
        discount,
        totalPrice: finalTotal,
        totalAmount: finalTotal,
        items: formattedItems,
      };

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.message || 'Không thể tạo đơn hàng');
      }

      clearCart();
      Alert.alert(
        'Đã gửi đơn cho quán',
        'Đơn hàng đang chờ Admin xác nhận và giao tới bạn.',
        [{ text: 'Xem đơn hàng', onPress: () => router.replace('/(tabs)/orders' as any) }]
      );
    } catch (err: any) {
      Alert.alert('Lỗi đặt hàng', err?.message || 'Vui lòng thử lại sau.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={20} color="#183526" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Giỏ hàng</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.subLabel}>SẴN SÀNG ĐẶT MÓN</Text>
        <Text style={styles.mainTitle}>Giỏ của bạn</Text>
        <Text style={styles.countText}>
          {totalItems > 0
            ? `${totalItems} món đang chờ bạn đặt.`
            : 'Giỏ hàng của bạn đang trống.'}
        </Text>

        {/* Danh sách món */}
        {items.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="cafe-outline" size={40} color="#7A867E" />
            <Text style={styles.emptyTitle}>Chưa có ly nào trong giỏ</Text>
            <TouchableOpacity
              style={styles.goMenuBtn}
              onPress={() => router.replace('/(tabs)/menu' as any)}
            >
              <Text style={styles.goMenuBtnText}>Khám phá thực đơn</Text>
            </TouchableOpacity>
          </View>
        ) : (
          items.map((item) => {
            const unitPrice = item.basePrice + (item.extraPrice || 0);
            const cleanSize = (item.size || '').replace(/^Size\s+/i, '');
            return (
              <View key={item.key} style={styles.itemCard}>
                <Image
                  source={{ uri: resolveImageUri(item.image) }}
                  style={styles.itemImage}
                />
                <View style={styles.itemInfo}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <Text style={styles.itemOptions} numberOfLines={1}>
                    {[cleanSize ? `Size ${cleanSize}` : '', item.sweetness, item.ice]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                  <Text style={styles.itemPrice}>
                    {formatVND(unitPrice * item.quantity)}
                  </Text>
                </View>

                <View style={styles.qtyBox}>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(item.key, -1)}
                  >
                    <Text style={styles.qtyBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyValue}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => updateQuantity(item.key, 1)}
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        {/* Khối Giao đến (tự nhập địa chỉ & SĐT) + Mã ưu đãi + Thanh toán */}
        {items.length > 0 && (
          <>
            <View style={styles.addressCard}>
              <View style={styles.addressHeaderRow}>
                <View style={styles.iconCircle}>
                  <Ionicons name="location-outline" size={18} color="#183526" />
                </View>
                <Text style={styles.optionTitle}>Giao đến</Text>
              </View>

              <TextInput
                style={styles.inlineInput}
                value={address}
                onChangeText={setAddress}
                placeholder="Nhập địa chỉ giao hàng (VD: 123 Lê Lợi, Q.1)..."
                placeholderTextColor="#8B958E"
              />

              <TextInput
                style={[styles.inlineInput, { marginTop: 8 }]}
                value={phone}
                onChangeText={setPhone}
                placeholder="Số điện thoại nhận hàng..."
                placeholderTextColor="#8B958E"
                keyboardType="phone-pad"
              />
            </View>

            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => {
                setTempInput(promoCode);
                setEditModal('promo');
              }}
            >
              <View style={styles.iconCircle}>
                <Ionicons name="pricetag-outline" size={18} color="#183526" />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionTitle}>Mã ưu đãi</Text>
                <Text style={styles.optionSub}>
                  {promoCode ? `${promoCode} (-${formatVND(discount)})` : 'Nhập mã của bạn'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#7A867E" />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.optionRow}
              onPress={() => setEditModal('payment')}
            >
              <View style={styles.iconCircle}>
                <Ionicons name="card-outline" size={18} color="#183526" />
              </View>
              <View style={styles.optionTextWrap}>
                <Text style={styles.optionTitle}>Thanh toán</Text>
                <Text style={styles.optionSub}>
                  {paymentMethod === 'COD'
                    ? 'Tiền mặt khi nhận hàng'
                    : 'Chuyển khoản ngân hàng'}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#7A867E" />
            </TouchableOpacity>

            {/* Khối Tạm tính & Phí giao hàng */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Tạm tính</Text>
                <Text style={styles.summaryValue}>{formatVND(subtotal)}</Text>
              </View>
              <View style={[styles.summaryRow, { marginTop: 8 }]}>
                <Text style={styles.summaryLabel}>Phí giao hàng</Text>
                <Text style={styles.summaryValue}>{formatVND(SHIPPING_FEE)}</Text>
              </View>
              {discount > 0 && (
                <View style={[styles.summaryRow, { marginTop: 8 }]}>
                  <Text style={styles.summaryLabel}>Ưu đãi</Text>
                  <Text style={[styles.summaryValue, { color: '#2B6E44' }]}>
                    −{formatVND(discount)}
                  </Text>
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      {/* Thanh tổng tiền & nút Đặt hàng dưới cùng */}
      {items.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Tổng thanh toán</Text>
            <Text style={styles.totalPrice}>{formatVND(finalTotal)}</Text>
          </View>
          <TouchableOpacity
            style={[styles.orderBtn, submitting && { opacity: 0.6 }]}
            onPress={handlePlaceOrder}
            disabled={submitting}
          >
            <Text style={styles.orderBtnText}>
              {submitting ? 'Đang gửi đơn...' : 'Đặt hàng  →'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Modal mã ưu đãi / phương thức thanh toán */}
      <Modal visible={editModal !== null} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>
              {editModal === 'promo' ? 'Nhập mã ưu đãi' : 'Phương thức thanh toán'}
            </Text>

            {editModal === 'payment' ? (
              <View style={{ gap: 10, marginVertical: 12 }}>
                <TouchableOpacity
                  style={[
                    styles.payChoice,
                    paymentMethod === 'COD' && styles.payChoiceActive,
                  ]}
                  onPress={() => {
                    setPaymentMethod('COD');
                    setEditModal(null);
                  }}
                >
                  <Text style={styles.payChoiceText}>Tiền mặt khi nhận hàng (COD)</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.payChoice,
                    paymentMethod === 'BANK' && styles.payChoiceActive,
                  ]}
                  onPress={() => {
                    setPaymentMethod('BANK');
                    setEditModal(null);
                  }}
                >
                  <Text style={styles.payChoiceText}>Chuyển khoản ngân hàng</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <TextInput
                  style={styles.modalInput}
                  value={tempInput}
                  onChangeText={setTempInput}
                  placeholder="Ví dụ: FREESHIP hoặc MATMO10"
                  autoFocus
                />
                <View style={styles.modalActions}>
                  <TouchableOpacity
                    style={styles.modalCancelBtn}
                    onPress={() => setEditModal(null)}
                  >
                    <Text style={styles.modalCancelText}>Hủy</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.modalSaveBtn} onPress={handleApplyPromo}>
                    <Text style={styles.modalSaveText}>Xác nhận</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F6EE' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E6E5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#183526' },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 24 },
  subLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#6A776E',
    marginTop: 8,
  },
  mainTitle: { fontSize: 28, fontWeight: '800', color: '#183526', marginTop: 2 },
  countText: { fontSize: 13, color: '#6A776E', marginTop: 2, marginBottom: 16 },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E6E5DC',
    marginTop: 12,
  },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#183526', marginTop: 10 },
  goMenuBtn: {
    marginTop: 16,
    backgroundColor: '#D8F275',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 14,
  },
  goMenuBtnText: { color: '#183526', fontWeight: '700', fontSize: 14 },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E6E5DC',
  },
  itemImage: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: '#ECECE2',
  },
  itemInfo: { flex: 1, marginLeft: 12, marginRight: 8 },
  itemName: { fontSize: 15, fontWeight: '700', color: '#183526' },
  itemOptions: { fontSize: 12, color: '#6A776E', marginTop: 2 },
  itemPrice: { fontSize: 14, fontWeight: '700', color: '#183526', marginTop: 4 },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6F6EE',
    borderRadius: 20,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#E6E5DC',
  },
  qtyBtn: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: '#183526' },
  qtyValue: { fontSize: 13, fontWeight: '700', color: '#183526', marginHorizontal: 6 },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E6E5DC',
  },
  addressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  inlineInput: {
    backgroundColor: '#F6F6EE',
    borderWidth: 1,
    borderColor: '#E6E5DC',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#183526',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E6E5DC',
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F4EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTextWrap: { flex: 1, marginLeft: 12 },
  optionTitle: { fontSize: 14, fontWeight: '700', color: '#183526', marginLeft: 10 },
  optionSub: { fontSize: 12, color: '#6A776E', marginTop: 2 },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#E6E5DC',
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 13, color: '#6A776E' },
  summaryValue: { fontSize: 14, fontWeight: '700', color: '#183526' },
  footer: {
    backgroundColor: '#F6F6EE',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#E6E5DC',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: '#183526' },
  totalPrice: { fontSize: 22, fontWeight: '800', color: '#183526' },
  orderBtn: {
    backgroundColor: '#D8F275',
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: 'center',
  },
  orderBtnText: { fontSize: 16, fontWeight: '800', color: '#183526' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#183526',
    marginBottom: 10,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D8D8CE',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#183526',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 14,
  },
  modalCancelBtn: { paddingHorizontal: 16, paddingVertical: 10 },
  modalCancelText: { color: '#6A776E', fontWeight: '600' },
  modalSaveBtn: {
    backgroundColor: '#D8F275',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  modalSaveText: { color: '#183526', fontWeight: '700' },
  payChoice: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6E5DC',
  },
  payChoiceActive: { borderColor: '#183526', backgroundColor: '#F3F6EC' },
  payChoiceText: { fontSize: 14, fontWeight: '600', color: '#183526' },
});