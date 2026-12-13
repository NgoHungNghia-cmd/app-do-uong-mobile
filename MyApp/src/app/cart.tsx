import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  TextInput,
  Modal,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { API_BASE_URL } from '../constants/api';

const SHIPPING_FEE = 15000;
const formatVND = (amount: number) => amount.toLocaleString('vi-VN') + 'đ';

function resolveCartImageSource(rawImg?: string) {
  const candidate = (rawImg || '').trim();
  const normalized = candidate.toLowerCase();

  if (
    normalized.startsWith('http://') ||
    normalized.startsWith('https://') ||
    normalized.startsWith('data:image') ||
    normalized.startsWith('file://')
  ) {
    return { uri: candidate };
  }

  return null;
}

type MatMoDialogState = {
  visible: boolean;
  tag: string;
  title: string;
  message: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  buttons: { text: string; variant?: 'primary' | 'secondary'; onPress?: () => void }[];
};

const logTerminal = (tag: string, message: string, detail?: Record<string, any>) => {
  const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
  if (detail) {
    console.log(`[MÁT MƠ ${time}] [${tag}] ${message}`, detail);
  } else {
    console.log(`[MÁT MƠ ${time}] [${tag}] ${message}`);
  }
};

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

  const [dialog, setDialog] = useState<MatMoDialogState>({
    visible: false,
    tag: 'GIỎ HÀNG',
    title: '',
    message: '',
    icon: 'notifications-outline',
    iconBg: '#DDF268',
    buttons: [],
  });

  const [toastText, setToastText] = useState('');
  const toastAnim = useRef(new Animated.Value(70)).current;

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

  useEffect(() => {
    if (currentUser?.address && !address) {
      setAddress(currentUser.address);
    }
    if (currentUser?.phone && !phone) {
      setPhone(currentUser.phone);
    }
  }, [currentUser]);

  useEffect(() => {
    const u = currentUser as any;
    if (u) {
      const who = u.name || u.email || 'Một tài khoản';
      showBottomToast(`${who} đã đăng nhập vào Mát Mơ`);
    }
  }, [(currentUser as any)?.id || (currentUser as any)?._id || (currentUser as any)?.email]);

  const finalTotal = Math.max(
    0,
    subtotal - discount + (items.length > 0 ? SHIPPING_FEE : 0)
  );

  const handleApplyPromo = () => {
    const code = tempInput.trim().toUpperCase();
    setPromoCode(code);
    if (code === 'MATMO10' || code === 'FREESHIP') {
      setDiscount(15000);
      logTerminal('ƯU ĐÃI', `Áp dụng mã ${code} (-15.000đ)`);
      showBottomToast(`Áp dụng mã ${code}: giảm 15.000đ`);
      setDialog({
        visible: true,
        tag: 'ƯU ĐÃI',
        title: 'Áp dụng thành công',
        message: 'Giảm 15.000đ cho đơn hàng của bạn!',
        icon: 'pricetag-outline',
        iconBg: '#DDF268',
        buttons: [{ text: 'OK', variant: 'primary' }],
      });
    } else if (!code) {
      setDiscount(0);
    } else {
      setDiscount(0);
      logTerminal('ƯU ĐÃI', `Mã ưu đãi không hợp lệ: ${code}`);
      setDialog({
        visible: true,
        tag: 'ƯU ĐÃI',
        title: 'Mã chưa hợp lệ',
        message: 'Thử mã FREESHIP hoặc MATMO10 nhé!',
        icon: 'pricetag-outline',
        iconBg: '#F6E3C8',
        buttons: [{ text: 'OK', variant: 'primary' }],
      });
    }
    setEditModal(null);
  };

  const handlePlaceOrder = async () => {
    if (items.length === 0) return;

    if (!address.trim()) {
      setDialog({
        visible: true,
        tag: 'GIAO HÀNG',
        title: 'Thiếu địa chỉ',
        message: 'Vui lòng nhập địa chỉ giao đến trước khi đặt hàng.',
        icon: 'location-outline',
        iconBg: '#F6E3C8',
        buttons: [{ text: 'OK', variant: 'primary' }],
      });
      return;
    }

    if (!currentUser && !authToken) {
      setDialog({
        visible: true,
        tag: 'TÀI KHOẢN',
        title: 'Chưa đăng nhập',
        message: 'Bạn vui lòng đăng nhập để đặt món nhé!',
        icon: 'person-outline',
        iconBg: '#E5F2DC',
        buttons: [
          { text: 'Để sau', variant: 'secondary' },
          { text: 'Đăng nhập', variant: 'primary', onPress: () => router.push('/auth' as any) },
        ],
      });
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

      const firstItem = formattedItems[0];
      const buyerName = currentUser?.name || currentUser?.email || 'Khách hàng';

      const summaryItems = formattedItems
        .map(
          (it) =>
            `${it.quantity}x ${it.name} [${it.size || 'M'}, ${it.sweetness || 'Vừa'}, ${it.ice || 'Đá thường'}] (${Number(it.price * it.quantity).toLocaleString('vi-VN')}đ)`
        )
        .join(', ');

      logTerminal(
        'ĐẶT HÀNG',
        `${buyerName} vừa đặt: ${summaryItems} | Tổng: ${formatVND(finalTotal)}`,
        {
          phone: phone.trim(),
          address: address.trim(),
          paymentMethod,
        }
      );

      clearCart();

      showBottomToast(
        `${buyerName} vừa mua ${firstItem?.quantity || 1}x ${firstItem?.name || 'đồ uống'}`
      );

      setDialog({
        visible: true,
        tag: 'ĐƠN HÀNG',
        title: 'Đã gửi đơn cho quán',
        message: 'Đơn hàng đang chờ Admin xác nhận và giao tới bạn.',
        icon: 'receipt-outline',
        iconBg: '#DDF268',
        buttons: [
          {
            text: 'Xem đơn hàng',
            variant: 'primary',
            onPress: () => router.replace('/(tabs)/orders' as any),
          },
        ],
      });
    } catch (err: any) {
      logTerminal('ĐẶT HÀNG LỖI', err?.message || 'Không thể tạo đơn hàng');
      setDialog({
        visible: true,
        tag: 'ĐƠN HÀNG',
        title: 'Lỗi đặt hàng',
        message: err?.message || 'Vui lòng thử lại sau.',
        icon: 'alert-circle-outline',
        iconBg: '#F6E3C8',
        buttons: [{ text: 'OK', variant: 'primary' }],
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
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
            const imgSource = resolveCartImageSource(item.image);
            return (
              <View key={item.key} style={styles.itemCard}>
                {imgSource ? (
                  <Image source={imgSource} style={styles.itemImage} />
                ) : (
                  <View style={styles.itemImagePlaceholder}>
                    <Ionicons name="cafe-outline" size={22} color="#183526" />
                  </View>
                )}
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
                    onPress={() => {
                      updateQuantity(item.key, -1);
                      showBottomToast(`Đã cập nhật số lượng ${item.name}`);
                    }}
                  >
                    <Text style={styles.qtyBtnText}>−</Text>
                  </TouchableOpacity>
                  <Text style={styles.qtyValue}>{item.quantity}</Text>
                  <TouchableOpacity
                    style={styles.qtyBtn}
                    onPress={() => {
                      updateQuantity(item.key, 1);
                      showBottomToast(`Đã thêm 1x ${item.name}`);
                    }}
                  >
                    <Text style={styles.qtyBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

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
                    showBottomToast('Đã chọn thanh toán tiền mặt (COD)');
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
                    showBottomToast('Đã chọn chuyển khoản ngân hàng');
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

      <Modal visible={dialog.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F6EE' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 10 },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6E5DC', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#183526' },
  scrollContent: { paddingHorizontal: 18, paddingBottom: 24 },
  subLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: '#6A776E', marginTop: 8 },
  mainTitle: { fontSize: 28, fontWeight: '800', color: '#183526', marginTop: 2 },
  countText: { fontSize: 13, color: '#6A776E', marginTop: 2, marginBottom: 16 },
  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 32, alignItems: 'center', borderWidth: 1, borderColor: '#E6E5DC', marginTop: 12 },
  emptyTitle: { fontSize: 15, fontWeight: '600', color: '#183526', marginTop: 10 },
  goMenuBtn: { marginTop: 16, backgroundColor: '#D8F275', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14 },
  goMenuBtnText: { color: '#183526', fontWeight: '700', fontSize: 14 },
  itemCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#E6E5DC' },
  itemImage: { width: 58, height: 58, borderRadius: 12, backgroundColor: '#E7EEDB' },
  itemImagePlaceholder: { width: 58, height: 58, borderRadius: 12, backgroundColor: '#E7EEDB', alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1, marginLeft: 12, marginRight: 8 },
  itemName: { fontSize: 15, fontWeight: '700', color: '#183526' },
  itemOptions: { fontSize: 12, color: '#6A776E', marginTop: 2 },
  itemPrice: { fontSize: 14, fontWeight: '700', color: '#183526', marginTop: 4 },
  qtyBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F6F6EE', borderRadius: 20, paddingHorizontal: 6, paddingVertical: 4, borderWidth: 1, borderColor: '#E6E5DC' },
  qtyBtn: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
  qtyBtnText: { fontSize: 16, fontWeight: '700', color: '#183526' },
  qtyValue: { fontSize: 13, fontWeight: '700', color: '#183526', marginHorizontal: 6 },
  addressCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 13, marginBottom: 10, borderWidth: 1, borderColor: '#E6E5DC' },
  addressHeaderRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  inlineInput: { backgroundColor: '#F6F6EE', borderWidth: 1, borderColor: '#E6E5DC', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, color: '#183526' },
  optionRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, padding: 13, marginBottom: 10, borderWidth: 1, borderColor: '#E6E5DC' },
  iconCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#F3F4EC', alignItems: 'center', justifyContent: 'center' },
  optionTextWrap: { flex: 1, marginLeft: 12 },
  optionTitle: { fontSize: 14, fontWeight: '700', color: '#183526', marginLeft: 10 },
  optionSub: { fontSize: 12, color: '#6A776E', marginTop: 2 },
  summaryCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginTop: 4, borderWidth: 1, borderColor: '#E6E5DC' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { fontSize: 13, color: '#6A776E' },
  summaryValue: { fontSize: 14, fontWeight: '700', color: '#183526' },
  footer: { backgroundColor: '#F6F6EE', paddingHorizontal: 18, paddingTop: 12, paddingBottom: 20, borderTopWidth: 1, borderTopColor: '#E6E5DC' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  totalLabel: { fontSize: 15, fontWeight: '700', color: '#183526' },
  totalPrice: { fontSize: 22, fontWeight: '800', color: '#183526' },
  orderBtn: { backgroundColor: '#D8F275', borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  orderBtnText: { fontSize: 16, fontWeight: '800', color: '#183526' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(24, 53, 38, 0.36)', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 16, fontWeight: '700', color: '#183526', marginBottom: 10 },
  modalInput: { borderWidth: 1, borderColor: '#D8D8CE', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#183526' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 14 },
  modalCancelBtn: { paddingHorizontal: 16, paddingVertical: 10 },
  modalCancelText: { color: '#6A776E', fontWeight: '600' },
  modalSaveBtn: { backgroundColor: '#D8F275', paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12 },
  modalSaveText: { color: '#183526', fontWeight: '700' },
  payChoice: { padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#E6E5DC' },
  payChoiceActive: { borderColor: '#183526', backgroundColor: '#F3F6EC' },
  payChoiceText: { fontSize: 14, fontWeight: '600', color: '#183526' },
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