import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DrinkReviews from './DrinkReviews';
import { ORDER_IMAGE_MAP } from '../app/(tabs)/orders';
import { BASE_URL } from '../constants/api';
// // ==========================================================================

// // ==========================================================================
// // 2. CÁC TÙY CHỌN ĐỒ UỐNG (SIZE, ĐỘ NGỌT, ĐÁ, TOPPING)
// // ==========================================================================
const SIZE_OPTIONS = [
  { label: 'Size S', extraPrice: 0 },
  { label: 'Size M', extraPrice: 5000 },
  { label: 'Size L', extraPrice: 10000 },
];

const SWEETNESS_OPTIONS = ['100% ngọt', '70% ngọt', '50% ngọt', 'Ít ngọt'];

const ICE_OPTIONS = ['Nhiều đá', 'Bình thường', 'Ít đá', 'Không đá'];

const TOPPING_OPTIONS = [
  { label: 'Trân châu đen', price: 7000 },
  { label: 'Trân châu trắng', price: 7000 },
  { label: 'Kem cheese', price: 10000 },
  { label: 'Thạch đào / trái cây', price: 8000 },
  { label: 'Pudding trứng', price: 8000 },
];
// // ==========================================================================

// // ==========================================================================
// // 3. KIỂU DỮ LIỆU (TYPESCRIPT INTERFACES)
// // ==========================================================================
export interface DrinkOptionsSelection {
  size: string;
  sweetness: string;
  ice: string;
  toppings: string[];
  unitPrice: number;
  totalPrice: number;
}

export interface DrinkItem {
  _id?: string;
  id?: string;
  name: string;
  subtitle?: string;
  description?: string;
  badge?: string;
  price: number;
  category?: string;
  image?: string;
  imageUrl?: string;
  gallery?: string[];
}

export interface DrinkCardProps {
  item?: DrinkItem;
  drink?: DrinkItem;
  isAdmin?: boolean;
  currentUser?: {
    _id?: string;
    id?: string;
    name?: string;
    email?: string;
    role?: string;
    token?: string;
  } | null;
  token?: string | null;
  apiBaseUrl?: string;
  onOrderPress?: (drink: DrinkItem, qty?: number, options?: DrinkOptionsSelection) => void;
  onAddToCart?: (drink: DrinkItem, qty: number, options?: DrinkOptionsSelection) => void;
  onEdit?: (drink: DrinkItem) => void;
  onDelete?: (drink: DrinkItem) => void;
}
// // ==========================================================================

// // ==========================================================================
// // 4. HÀM LẤY ẢNH CHỈ TỪ MAP BÊN ORDERS (HOẶC URI TRỰC TIẾP)
// // ==========================================================================
function resolveImageFromOrderMap(rawVal?: string) {
  const raw = (rawVal || '').trim();
  if (!raw) return { source: null, isUri: false };

  const lower = raw.toLowerCase();
  if (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('data:image') ||
    lower.startsWith('file://')
  ) {
    return { source: { uri: raw }, isUri: true };
  }

  if (ORDER_IMAGE_MAP[raw]) {
    return { source: ORDER_IMAGE_MAP[raw], isUri: false };
  }
  if (ORDER_IMAGE_MAP[lower]) {
    return { source: ORDER_IMAGE_MAP[lower], isUri: false };
  }

  const withJpg = `${lower}.jpg`;
  if (ORDER_IMAGE_MAP[withJpg]) {
    return { source: ORDER_IMAGE_MAP[withJpg], isUri: false };
  }

  return { source: null, isUri: false };
}

function resolveDrinkImage(drink?: DrinkItem) {
  if (!drink) return { source: null, isUri: false };

  const direct = resolveImageFromOrderMap(drink.image || drink.imageUrl);
  if (direct.source) return direct;

  const name = (drink.name || '').toLowerCase();
  if (name.includes('matcha') && ORDER_IMAGE_MAP['matcha.jpg']) {
    return { source: ORDER_IMAGE_MAP['matcha.jpg'], isUri: false };
  }
  if (name.includes('bạc xỉu') && ORDER_IMAGE_MAP['bacxiu.jpg']) {
    return { source: ORDER_IMAGE_MAP['bacxiu.jpg'], isUri: false };
  }
  if ((name.includes('cà phê') || name.includes('cafe')) && ORDER_IMAGE_MAP['cafe.jpg']) {
    return { source: ORDER_IMAGE_MAP['cafe.jpg'], isUri: false };
  }
  if ((name.includes('đào') || name.includes('trà')) && ORDER_IMAGE_MAP['tradao.jpg']) {
    return { source: ORDER_IMAGE_MAP['tradao.jpg'], isUri: false };
  }

  return { source: null, isUri: false };
}
// // ==========================================================================

export default function DrinkCard({
  item,
  drink,
  isAdmin: isAdminProp,
  currentUser,
  token,
  apiBaseUrl = BASE_URL,
  onOrderPress,
  onAddToCart,
  onEdit,
  onDelete,
}: DrinkCardProps) {
  // // ========================================================================
  // // 5. STATE THẺ MÓN, MODAL CHI TIẾT & TÙY CHỌN ĐẶT HÀNG
  // // ========================================================================
  const insets = useSafeAreaInsets();
  const activeDrink = drink || item;
  if (!activeDrink) return null;

  const initialImg = resolveDrinkImage(activeDrink);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>(initialImg.source);
  const [activeSubPhotoLabel, setActiveSubPhotoLabel] = useState<string>('Ảnh chính của món');

  const [qtyText, setQtyText] = useState('1');
  const [selectedSize, setSelectedSize] = useState(SIZE_OPTIONS[0].label);
  const [selectedSweetness, setSelectedSweetness] = useState('100% ngọt');
  const [selectedIce, setSelectedIce] = useState('Bình thường');
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  // // ========================================================================

  // // ========================================================================
  // // 6. DANH SÁCH ẢNH PHỤ RIÊNG CỦA MÓN (LẤY TỪ GALLERY & MAP BÊN ORDERS)
  // // ========================================================================
  const subPhotos = useMemo(() => {
    const list: { key: string; label: string; source: any }[] = [];
    const seen = new Set<string>();

    const pushPhoto = (rawKey: string, label: string, src: any) => {
      if (!src) return;
      if (seen.has(rawKey)) return;
      seen.add(rawKey);
      list.push({ key: rawKey, label, source: src });
    };

    if (initialImg.source) {
      pushPhoto(
        activeDrink.image || activeDrink.imageUrl || 'main',
        'Ảnh chính của món',
        initialImg.source
      );
    }

    if (Array.isArray(activeDrink.gallery)) {
      activeDrink.gallery.forEach((g, i) => {
        const res = resolveImageFromOrderMap(g);
        if (res.source) {
          pushPhoto(g, `Ảnh phụ ${i + 1}`, res.source);
        }
      });
    }

    return list;
  }, [activeDrink, initialImg.source]);

  useEffect(() => {
    setSelectedImage(resolveDrinkImage(activeDrink).source);
    setActiveSubPhotoLabel('Ảnh chính của món');
  }, [activeDrink]);
  // // ========================================================================

  // // ========================================================================
  // // 7. QUYỀN ADMIN, TÍNH GIÁ & CÁC HÀM XỬ LÝ ĐẶT MÓN / XÓA MÓN
  // // ========================================================================
  const isAdmin = typeof isAdminProp === 'boolean' ? isAdminProp : currentUser?.role === 'admin';
  const showAdminActions = Boolean(isAdmin && onEdit && onDelete);
  const authToken = token || currentUser?.token || null;

  const formatPrice = (price: number) => `${Number(price || 0).toLocaleString('vi-VN')}đ`;
  const subText = activeDrink.subtitle || activeDrink.description || activeDrink.category || '';

  const sizeExtra = SIZE_OPTIONS.find((s) => s.label === selectedSize)?.extraPrice || 0;
  const toppingsExtra = selectedToppings.reduce((sum, tLabel) => {
    const found = TOPPING_OPTIONS.find((t) => t.label === tLabel);
    return sum + (found ? found.price : 0);
  }, 0);
  const unitPrice = Number(activeDrink.price || 0) + sizeExtra + toppingsExtra;

  const openDetail = () => {
    setSelectedImage(resolveDrinkImage(activeDrink).source);
    setActiveSubPhotoLabel('Ảnh chính của món');
    setQtyText('1');
    setSelectedSize(SIZE_OPTIONS[0].label);
    setSelectedSweetness('100% ngọt');
    setSelectedIce('Bình thường');
    setSelectedToppings([]);
    setModalVisible(true);
  };

  const getQty = () => {
    const parsed = parseInt(qtyText.replace(/[^0-9]/g, ''), 10);
    return !parsed || parsed < 1 ? 1 : parsed;
  };

  const changeQty = (delta: number) => {
    const next = getQty() + delta;
    setQtyText(String(next < 1 ? 1 : next));
  };

  const toggleTopping = (label: string) => {
    setSelectedToppings((prev) =>
      prev.includes(label) ? prev.filter((itemLabel) => itemLabel !== label) : [...prev, label]
    );
  };

  const buildOptionsPayload = (qty: number): DrinkOptionsSelection => ({
    size: selectedSize,
    sweetness: selectedSweetness,
    ice: selectedIce,
    toppings: selectedToppings,
    unitPrice,
    totalPrice: unitPrice * qty,
  });

  const triggerOrder = (qty: number, options?: DrinkOptionsSelection) => {
    const customDrink: DrinkItem = {
      ...activeDrink,
      price: options ? options.unitPrice : activeDrink.price,
    };
    if (onOrderPress) {
      onOrderPress(customDrink, qty, options);
    } else {
      onAddToCart?.(customDrink, qty, options);
    }
  };

  const handleModalAdd = () => {
    const qty = getQty();
    const opts = buildOptionsPayload(qty);
    triggerOrder(qty, opts);
    setModalVisible(false);
  };

  const handleConfirmDelete = () => {
    Alert.alert('Xác nhận xóa', `Bạn có chắc muốn xóa "${activeDrink.name}" không?`, [
      { text: 'Hủy', style: 'cancel' },
      {
        text: 'Xóa',
        style: 'destructive',
        onPress: () => onDelete?.(activeDrink),
      },
    ]);
  };

  const showAddAction = Boolean(onOrderPress || onAddToCart);
  const currentQty = getQty();
  const totalCalculated = unitPrice * currentQty;
  // // ========================================================================

  return (
    <>
      {/* // ==================================================================
          // 8. THẺ MÓN TRÊN LƯỚI THỰC ĐƠN
          // ================================================================== */}
      <TouchableOpacity style={styles.card} activeOpacity={0.85} onPress={openDetail}>
        <View style={styles.imageBox}>
          {initialImg.source ? (
            <Image source={initialImg.source} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={styles.placeholderImage}>
              <Text style={styles.placeholderText}>Mát Mơ</Text>
            </View>
          )}
          {activeDrink.badge ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{activeDrink.badge}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Text style={styles.name} numberOfLines={1}>
            {activeDrink.name}
          </Text>
          {subText ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subText}
            </Text>
          ) : null}

          <View style={styles.footer}>
            <Text style={styles.price}>{formatPrice(activeDrink.price)}</Text>
            {showAddAction ? (
              <TouchableOpacity
                style={styles.addBtn}
                activeOpacity={0.8}
                onPress={() => triggerOrder(1)}
              >
                <Text style={styles.addBtnText}>+</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {showAdminActions ? (
            <View style={styles.adminRow}>
              <TouchableOpacity
                style={styles.adminEditBtn}
                onPress={() => onEdit?.(activeDrink)}
              >
                <Text style={styles.adminEditText}>Sửa</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.adminDeleteBtn}
                onPress={handleConfirmDelete}
              >
                <Text style={styles.adminDeleteText}>Xóa</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </TouchableOpacity>
      {/* // ================================================================== */}

      {/* // ==================================================================
          // 9. MODAL CHI TIẾT MÓN (ẢNH CHÍNH, ẢNH PHỤ, TÙY CHỌN & ĐÁNH GIÁ)
          // ================================================================== */}
      <Modal
        animationType="slide"
        transparent
        statusBarTranslucent
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ width: '100%', flex: 1, justifyContent: 'flex-end' }}
          >
            <View style={[styles.modalSheet, { maxHeight: '88%' }]}>
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: 24 }}
              >
                {selectedImage ? (
                  <Image source={selectedImage} style={styles.detailImage} resizeMode="cover" />
                ) : (
                  <View style={[styles.detailImage, styles.placeholderImage]}>
                    <Text style={styles.placeholderText}>Chưa có ảnh món</Text>
                  </View>
                )}

                {subPhotos.length > 0 ? (
                  <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Ảnh có sẵn</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                      {subPhotos.map((photo, idx) => {
                        const isSelected = selectedImage === photo.source;
                        return (
                          <TouchableOpacity
                            key={`${photo.key}-${idx}`}
                            onPress={() => {
                              setSelectedImage(photo.source);
                              setActiveSubPhotoLabel(photo.label);
                            }}
                          >
                            <Image
                              source={photo.source}
                              style={[styles.thumbImage, isSelected && styles.thumbActive]}
                            />
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                    <Text style={styles.subPhotoHint}>Hiển thị ảnh phụ: {activeSubPhotoLabel}</Text>
                  </View>
                ) : null}

                <Text style={styles.detailName}>{activeDrink.name}</Text>
                <Text style={styles.detailPrice}>{formatPrice(unitPrice)}</Text>
                {subText ? <Text style={styles.detailSub}>{subText}</Text> : null}

                {!isAdmin && showAddAction ? (
                  <>
                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Chọn kích cỡ</Text>
                      <View style={styles.optionRow}>
                        {SIZE_OPTIONS.map((sz) => {
                          const active = selectedSize === sz.label;
                          return (
                            <TouchableOpacity
                              key={sz.label}
                              style={[styles.optionChip, active && styles.optionChipActive]}
                              onPress={() => setSelectedSize(sz.label)}
                            >
                              <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                                {sz.label}
                                {sz.extraPrice > 0 ? ` (+${formatPrice(sz.extraPrice)})` : ''}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Chọn độ ngọt</Text>
                      <View style={styles.optionRow}>
                        {SWEETNESS_OPTIONS.map((sw) => {
                          const active = selectedSweetness === sw;
                          return (
                            <TouchableOpacity
                              key={sw}
                              style={[styles.optionChip, active && styles.optionChipActive]}
                              onPress={() => setSelectedSweetness(sw)}
                            >
                              <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                                {sw}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Đá (có đá / không đá)</Text>
                      <View style={styles.optionRow}>
                        {ICE_OPTIONS.map((ic) => {
                          const active = selectedIce === ic;
                          return (
                            <TouchableOpacity
                              key={ic}
                              style={[styles.optionChip, active && styles.optionChipActive]}
                              onPress={() => setSelectedIce(ic)}
                            >
                              <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                                {ic}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Thêm topping</Text>
                      <View style={styles.optionRow}>
                        {TOPPING_OPTIONS.map((tp) => {
                          const active = selectedToppings.includes(tp.label);
                          return (
                            <TouchableOpacity
                              key={tp.label}
                              style={[styles.optionChip, active && styles.optionChipActive]}
                              onPress={() => toggleTopping(tp.label)}
                            >
                              <Text style={[styles.optionChipText, active && styles.optionChipTextActive]}>
                                {tp.label} (+{formatPrice(tp.price)})
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </View>

                    <View style={styles.section}>
                      <Text style={styles.sectionTitle}>Số lượng</Text>
                      <View style={styles.qtyRow}>
                        <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(-1)}>
                          <Text style={styles.qtyBtnText}>-</Text>
                        </TouchableOpacity>
                        <TextInput
                          style={styles.qtyInput}
                          keyboardType="number-pad"
                          value={qtyText}
                          onChangeText={(t) => setQtyText(t.replace(/[^0-9]/g, ''))}
                          onBlur={() => setQtyText(String(getQty()))}
                          maxLength={3}
                        />
                        <TouchableOpacity style={styles.qtyBtn} onPress={() => changeQty(1)}>
                          <Text style={styles.qtyBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </>
                ) : null}

                <DrinkReviews
                  drinkId={activeDrink._id || activeDrink.id}
                  drinkName={activeDrink.name}
                  apiBaseUrl={apiBaseUrl}
                  currentUser={currentUser}
                  token={authToken}
                />
              </ScrollView>

              <View
                style={[
                  styles.modalActions,
                  { paddingBottom: Math.max(insets.bottom, 12) + 6 },
                ]}
              >
                <TouchableOpacity
                  style={[styles.actionBtn, styles.closeBtn]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.closeBtnText}>Đóng</Text>
                </TouchableOpacity>

                {isAdmin ? (
                  <>
                    {onEdit ? (
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.editBtn]}
                        onPress={() => {
                          setModalVisible(false);
                          onEdit(activeDrink);
                        }}
                      >
                        <Text style={styles.lightBtnText}>Sửa</Text>
                      </TouchableOpacity>
                    ) : null}
                    {onDelete ? (
                      <TouchableOpacity
                        style={[styles.actionBtn, styles.deleteBtn]}
                        onPress={() => {
                          setModalVisible(false);
                          onDelete(activeDrink);
                        }}
                      >
                        <Text style={styles.lightBtnText}>Xóa</Text>
                      </TouchableOpacity>
                    ) : null}
                  </>
                ) : showAddAction ? (
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.confirmBtn]}
                    onPress={handleModalAdd}
                  >
                    <Text style={styles.confirmBtnText}>
                      Đặt món · {formatPrice(totalCalculated)}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
      {/* // ================================================================== */}
    </>
  );
}

// // ==========================================================================
// // 10. STYLESHEET DRINKCARD
// // ==========================================================================
const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#EAE6DD',
    marginBottom: 12,
  },
  imageBox: {
    position: 'relative',
    width: '100%',
    height: 148,
    backgroundColor: '#E7EEDB',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholderImage: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E7EEDB',
  },
  placeholderText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#173324',
  },
  badge: {
    position: 'absolute',
    top: 10,
    left: 10,
    backgroundColor: '#FAF8F3',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#173324',
  },
  body: {
    padding: 12,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
    color: '#173324',
  },
  subtitle: {
    fontSize: 12,
    color: '#7A827B',
    marginTop: 2,
  },
  footer: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: '#173324',
  },
  addBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#DDF268',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#173324',
    lineHeight: 20,
  },
  adminRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#EAE6DD',
  },
  adminEditBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#173324',
    alignItems: 'center',
  },
  adminEditText: {
    color: '#DDF268',
    fontSize: 12,
    fontWeight: '700',
  },
  adminDeleteBtn: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
  },
  adminDeleteText: {
    color: '#B91C1C',
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FAF8F3',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 16,
    maxHeight: '88%',
  },
  detailImage: {
    width: '100%',
    height: 210,
    borderRadius: 16,
    marginBottom: 12,
  },
  section: {
    marginTop: 10,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#173324',
    marginBottom: 6,
  },
  thumbImage: {
    width: 56,
    height: 56,
    borderRadius: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#DDD8CE',
  },
  thumbActive: {
    borderWidth: 2,
    borderColor: '#173324',
  },
  subPhotoHint: {
    fontSize: 12,
    color: '#5C635D',
    marginTop: 6,
    fontStyle: 'italic',
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDD8CE',
  },
  optionChipActive: {
    backgroundColor: '#173324',
    borderColor: '#173324',
  },
  optionChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#173324',
  },
  optionChipTextActive: {
    color: '#DDF268',
    fontWeight: '700',
  },
  detailName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#173324',
  },
  detailPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: '#173324',
    marginTop: 4,
  },
  detailSub: {
    fontSize: 13,
    color: '#6E756F',
    marginTop: 4,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EAE6DD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#173324',
  },
  qtyInput: {
    width: 52,
    height: 34,
    marginHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D6D1C7',
    backgroundColor: '#FFFFFF',
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '700',
    color: '#173324',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#EAE6DD',
    marginTop: 8,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  closeBtn: {
    backgroundColor: '#EAE6DD',
  },
  closeBtnText: {
    color: '#173324',
    fontWeight: '700',
  },
  confirmBtn: {
    backgroundColor: '#DDF268',
  },
  confirmBtnText: {
    color: '#173324',
    fontWeight: '800',
  },
  editBtn: {
    backgroundColor: '#173324',
  },
  deleteBtn: {
    backgroundColor: '#C62828',
  },
  lightBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
// // ==========================================================================