// ============================================================================
// 1. IMPORT THƯ VIỆN & COMPONENT PHỤ THUỘC
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import DrinkCard, { DrinkItem, DrinkOptionsSelection } from '../../components/DrinkCard';
import OrderCheckoutModal, { DeliveryInfo } from '../../components/OrderCheckoutModal';
// --- HẾT PHẦN 1 ---

// ============================================================================
// 2. CẤU HÌNH API & DANH MỤC MÓN
// ============================================================================
import { API_BASE_URL as API_URL, BASE_URL as SERVER_BASE_URL } from '../../constants/api';
const DEFAULT_CATEGORIES = ['Tất cả', 'Cà phê', 'Trà trái cây', 'Matcha'];
const CUSTOM_CATEGORIES_STORAGE_KEY = 'MATMO_CUSTOM_CATEGORIES';
// --- HẾT PHẦN 2 ---

type MatMoDialogState = {
  visible: boolean;
  tag: string;
  title: string;
  message: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  buttons: { text: string; variant?: 'primary' | 'secondary'; onPress?: () => void }[];
};

export default function MenuScreen() {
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
  // 4. STATE DANH SÁCH ĐỒ UỐNG, LỌC DANH MỤC & TÌM KIẾM
  // ==========================================================================
  const [drinks, setDrinks] = useState<DrinkItem[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [selectedCat, setSelectedCat] = useState('Tất cả');
  const [search, setSearch] = useState('');
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  // --- HẾT PHẦN 4 ---
  
  // ==========================================================================
  // 5. STATE FORM THÊM / SỬA ĐỒ UỐNG (ẢNH CHÍNH, ẢNH PHỤ GALLERY & Ô NHẬP TAY)
  // ==========================================================================
  const [formVisible, setFormVisible] = useState(false);
  const [editingDrink, setEditingDrink] = useState<DrinkItem | null>(null);
  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('Matcha');
  const [badge, setBadge] = useState('');
  const [image, setImage] = useState('');
  const [gallery, setGallery] = useState<string[]>([]);
  const [galleryInput, setGalleryInput] = useState('');
  const [saving, setSaving] = useState(false);
  // --- HẾT PHẦN 5 ---

  // ==========================================================================
  // 6. STATE XÁC NHẬN ĐẶT HÀNG & MODAL GIAO HÀNG
  // ==========================================================================
  const [pendingOrder, setPendingOrder] = useState<{
    item: DrinkItem;
    qty: number;
    options?: DrinkOptionsSelection;
  } | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  // --- HẾT PHẦN 6 ---

  // ==========================================================================
  // 6B. HỘP THOẠI TÙY CHỈNH MÁT MƠ & THÔNG BÁO NỔI DƯỚI ĐÁY
  // ==========================================================================
  const [dialog, setDialog] = useState<MatMoDialogState>({
    visible: false,
    tag: 'THỰC ĐƠN',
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

  const openDialog = (
    tag: string,
    title: string,
    message: string,
    icon: keyof typeof Ionicons.glyphMap,
    iconBg: string,
    buttons: { text: string; variant?: 'primary' | 'secondary'; onPress?: () => void }[]
  ) => {
    setDialog({ visible: true, tag, title, message, icon, iconBg, buttons });
  };
  // --- HẾT PHẦN 6B ---

  // ==========================================================================
  // 7. TẢI DANH SÁCH ĐỒ UỐNG TỪ SERVER & KÉO XUỐNG LÀM MỚI (PULL TO REFRESH)
  // ==========================================================================
  const [refreshing, setRefreshing] = useState(false);

  const fetchDrinks = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/drinks`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setDrinks(data);
      }
    } catch (err) {
      console.error('Lỗi tải danh sách đồ uống:', err);
    }
  }, []);

  const onRefresh = useCallback(async () => {
    try {
      setRefreshing(true);
      await fetchDrinks();
      showBottomToast('Đã làm mới thực đơn Mát Mơ');
    } finally {
      setRefreshing(false);
    }
  }, [fetchDrinks]);

  useEffect(() => {
    fetchDrinks();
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
  }, [fetchDrinks]);
  // --- HẾT PHẦN 7 ---

  // ==========================================================================
  // 8. MỞ FORM THÊM MỚI HOẶC SỬA MÓN CÓ SẴN
  // ==========================================================================
  const openAddModal = () => {
    setEditingDrink(null);
    setName('');
    setSubtitle('');
    setPrice('');
    setCategory(selectedCat !== 'Tất cả' ? selectedCat : 'Matcha');
    setBadge('');
    setImage('');
    setGallery([]);
    setGalleryInput('');
    setFormVisible(true);
  };

  const openEditModal = (drink: DrinkItem) => {
    setEditingDrink(drink);
    setName(drink.name || '');
    setSubtitle(drink.subtitle || drink.description || '');
    setPrice(String(drink.price ?? ''));
    setCategory(drink.category || 'Matcha');
    setBadge(drink.badge || '');
    setImage(drink.image || drink.imageUrl || '');
    setGallery(Array.isArray(drink.gallery) ? drink.gallery : []);
    setGalleryInput('');
    setFormVisible(true);
  };
  // --- HẾT PHẦN 8 ---

  // ==========================================================================
  // 9. CHỤP / CHỌN ẢNH CHÍNH & THÊM / XÓA ẢNH PHỤ (VIẾT TAY & THƯ VIỆN)
  // ==========================================================================
  const applySelectedAsset = (asset: ImagePicker.ImagePickerAsset) => {
    const dataUri = asset.base64
      ? `data:image/jpeg;base64,${asset.base64}`
      : asset.uri;
    setImage(dataUri);
  };

  const takePhotoWithCamera = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      openDialog(
        'QUYỀN TRUY CẬP',
        'Thiếu quyền',
        'Vui lòng cấp quyền sử dụng camera trên điện thoại.',
        'camera-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.6,
      base64: true,
    });

    if (!result.canceled && result.assets?.[0]) {
      applySelectedAsset(result.assets[0]);
    }
  };

  const pickImageFromDevice = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      openDialog(
        'QUYỀN TRUY CẬP',
        'Thiếu quyền',
        'Vui lòng cấp quyền truy cập thư viện ảnh trên điện thoại.',
        'image-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.6,
      base64: true,
    });

    if (!result.canceled && result.assets?.[0]) {
      applySelectedAsset(result.assets[0]);
    }
  };

  const addGalleryByText = () => {
    const trimmed = galleryInput.trim();
    if (!trimmed) return;
    setGallery((prev) => [...prev, trimmed]);
    setGalleryInput('');
  };

  const addGalleryImageFromDevice = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      openDialog(
        'QUYỀN TRUY CẬP',
        'Thiếu quyền',
        'Vui lòng cấp quyền truy cập thư viện ảnh trên điện thoại.',
        'image-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.6,
      base64: true,
    });

    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      const dataUri = asset.base64
        ? `data:image/jpeg;base64,${asset.base64}`
        : asset.uri;
      setGallery((prev) => [...prev, dataUri]);
    }
  };

  const removeGalleryImage = (indexToRemove: number) => {
    setGallery((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };
  // --- HẾT PHẦN 9 ---

  // ==========================================================================
  // 10. LƯU MÓN MỚI / CẬP NHẬT MÓN & XÓA MÓN (ADMIN)
  // ==========================================================================
  const handleSaveDrink = async () => {
    if (!name.trim() || !price.trim()) {
      openDialog(
        'THỰC ĐƠN',
        'Thiếu thông tin',
        'Vui lòng nhập tên món và giá.',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
      return;
    }

    const numericPrice = Number(price.replace(/[^0-9]/g, ''));
    if (!numericPrice || numericPrice <= 0) {
      openDialog(
        'THỰC ĐƠN',
        'Giá không hợp lệ',
        'Giá món phải lớn hơn 0.',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
      return;
    }

    const payload = {
      name: name.trim(),
      subtitle: subtitle.trim(),
      description: subtitle.trim(),
      price: numericPrice,
      category: category.trim() || 'Matcha',
      badge: badge.trim(),
      image: image.trim(),
      gallery,
    };

    try {
      setSaving(true);
      const drinkId = editingDrink?._id || editingDrink?.id;
      const url = drinkId ? `${API_URL}/drinks/${drinkId}` : `${API_URL}/drinks`;
      const method = drinkId ? 'PUT' : 'POST';

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (user?.token) {
        headers.Authorization = `Bearer ${user.token}`;
      }

      const res = await fetch(url, {
        method,
        headers,
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        openDialog(
          'THỰC ĐƠN',
          'Không thể lưu',
          data.message || data.error || 'Lỗi lưu đồ uống.',
          'alert-circle-outline',
          '#F6E3C8',
          [{ text: 'OK', variant: 'primary' }]
        );
        return;
      }

      setFormVisible(false);
      await fetchDrinks();
      showBottomToast(drinkId ? `Đã cập nhật món "${payload.name}"` : `Đã thêm món "${payload.name}"`);
      openDialog(
        'THỰC ĐƠN',
        'Thành công',
        drinkId ? 'Đã cập nhật món.' : 'Đã thêm món mới.',
        'checkmark-circle-outline',
        '#DDF268',
        [{ text: 'OK', variant: 'primary' }]
      );
    } catch (err: any) {
      openDialog(
        'THỰC ĐƠN',
        'Lỗi kết nối',
        err?.message || 'Không gửi được dữ liệu lên server.',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDrink = async (drink: DrinkItem) => {
    const drinkId = drink._id || drink.id;
    if (!drinkId) return;

    try {
      const headers: Record<string, string> = {};
      if (user?.token) {
        headers.Authorization = `Bearer ${user.token}`;
      }

      const res = await fetch(`${API_URL}/drinks/${drinkId}`, {
        method: 'DELETE',
        headers,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        openDialog(
          'THỰC ĐƠN',
          'Không thể xóa',
          data.message || data.error || 'Lỗi xóa món.',
          'alert-circle-outline',
          '#F6E3C8',
          [{ text: 'OK', variant: 'primary' }]
        );
        return;
      }

      await fetchDrinks();
      showBottomToast(`Đã xóa "${drink.name}" khỏi thực đơn`);
      openDialog(
        'THỰC ĐƠN',
        'Đã xóa',
        `Đã xóa "${drink.name}".`,
        'trash-outline',
        '#E5F2DC',
        [{ text: 'OK', variant: 'primary' }]
      );
    } catch (err: any) {
      openDialog(
        'THỰC ĐƠN',
        'Lỗi kết nối',
        err?.message || 'Không xóa được món.',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
    }
  };
  // --- HẾT PHẦN 10 ---

  // ==========================================================================
  // 11. THÊM MÓN VÀO GIỎ HÀNG & GỬI ĐƠN HÀNG KÈM THÔNG TIN GIAO HÀNG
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

    openDialog(
      'GIỎ HÀNG',
      'Đã thêm vào giỏ hàng',
      `${quantity}x ${item.name} đã được thêm vào giỏ.`,
      'bag-outline',
      '#DDF268',
      [
        { text: 'Xem tiếp', variant: 'secondary' },
        { text: 'Mở giỏ hàng', variant: 'primary', onPress: () => router.push('/cart' as any) },
      ]
    );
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
      showBottomToast(`${deliveryInfo.recipientName} vừa đặt ${quantity}x ${item.name}`);
      openDialog(
        'ĐƠN HÀNG',
        'Đã ghi nhận đơn hàng',
        `Đơn ${data.orderCode || ''} cho ${deliveryInfo.recipientName} đang xử lý và sẽ giao tới: ${deliveryInfo.address} (${deliveryInfo.phone}).`,
        'receipt-outline',
        '#DDF268',
        [{ text: 'OK', variant: 'primary' }]
      );
    } catch (err: any) {
      openDialog(
        'ĐƠN HÀNG',
        'Lỗi đặt hàng',
        err?.message || 'Có lỗi xảy ra',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
    } finally {
      setPlacingOrder(false);
    }
  };
  // --- HẾT PHẦN 11 ---

  // ==========================================================================
  // 12. DANH SÁCH DANH MỤC ĐỘNG & LỌC DANH SÁCH MÓN
  // ==========================================================================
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

  const handleAddCategory = async () => {
    if (!isAdmin) return;
    const clean = newCatName.trim();
    if (!clean) {
      openDialog('THỰC ĐƠN', 'Thiếu tên danh mục', 'Vui lòng nhập tên danh mục.', 'alert-circle-outline', '#F6E3C8', [
        { text: 'OK', variant: 'primary' },
      ]);
      return;
    }

    const existing = categories.find((c) => c.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setSelectedCat(existing);
      setCategory(existing);
      setNewCatName('');
      setCatModalVisible(false);
      showBottomToast(`Danh mục "${existing}" đã có sẵn`);
      return;
    }

    const updated = [...customCategories, clean];
    setCustomCategories(updated);
    setSelectedCat(clean);
    setCategory(clean);
    setNewCatName('');
    setCatModalVisible(false);
    try {
      await AsyncStorage.setItem(CUSTOM_CATEGORIES_STORAGE_KEY, JSON.stringify(updated));
    } catch {}
    showBottomToast(`Đã thêm danh mục "${clean}"`);
  };

  const filteredDrinks = useMemo(
    () =>
      drinks.filter((d) => {
        const matchCat = selectedCat === 'Tất cả' || d.category === selectedCat;
        const matchQ = (d.name || '').toLowerCase().includes(search.toLowerCase());
        return matchCat && matchQ;
      }),
    [drinks, selectedCat, search]
  );
  // --- HẾT PHẦN 12 ---

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 16, 34) },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#173324']}
            tintColor="#173324"
            progressBackgroundColor="#FAF8F3"
          />
        }
      >
        {/* ====================================================================
            13. HEADER THỰC ĐƠN, NÚT GIỎ HÀNG & NÚT "+ THÊM MÓN" CHO ADMIN
           ==================================================================== */}
        <View style={styles.topRow}>
          <View>
            <Text style={styles.kicker}>MÁT MƠ / MENU</Text>
            <Text style={styles.title}>Thực đơn</Text>
            <Text style={styles.subTitle}>Chọn một ly cho ngày thêm vui.</Text>
          </View>

          <View style={styles.headerRightRow}>
            <TouchableOpacity
              style={styles.cartBtn}
              onPress={() => router.push('/cart' as any)}
            >
              <Ionicons name="bag-handle-outline" size={17} color="#183526" />
              <Text style={styles.cartBtnText}>
                Giỏ{totalItems > 0 ? ` (${totalItems})` : ''}
              </Text>
            </TouchableOpacity>

            {isAdmin ? (
              <TouchableOpacity style={styles.addBtn} onPress={openAddModal}>
                <Text style={styles.addBtnText}>+ Thêm món</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
        {/* --- HẾT PHẦN 13 --- */}

        {/* ====================================================================
            14. THANH TÌM KIẾM & BỘ LỌC DANH MỤC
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
        {/* --- HẾT PHẦN 14 --- */}

        {/* ====================================================================
            15. LƯỚI HIỂN THỊ CÁC THẺ ĐỒ UỐNG (DRINKCARD)
           ==================================================================== */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            {selectedCat === 'Tất cả' ? 'Tất cả đồ uống' : selectedCat}
          </Text>
          <Text style={styles.countText}>{filteredDrinks.length} món</Text>
        </View>

        <View style={styles.grid}>
          {filteredDrinks.map((item, idx) => (
            <DrinkCard
              key={item._id || item.id || String(idx)}
              item={item}
              isAdmin={isAdmin}
              currentUser={user}
              token={user?.token}
              apiBaseUrl={SERVER_BASE_URL}
              onOrderPress={handleOrder}
              onEdit={openEditModal}
              onDelete={handleDeleteDrink}
            />
          ))}
        </View>
        {/* --- HẾT PHẦN 15 --- */}
      </ScrollView>

      {/* ======================================================================
          16. MODAL THÊM / SỬA ĐỒ UỐNG (NHẬP THÔNG TIN, ẢNH CHÍNH & ẢNH PHỤ)
         ====================================================================== */}
      <Modal
        animationType="slide"
        transparent
        visible={formVisible}
        onRequestClose={() => setFormVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.modalTitle}>
                {editingDrink ? 'Sửa đồ uống' : 'Thêm đồ uống'}
              </Text>

              <TextInput
                style={styles.input}
                placeholder="Tên món"
                placeholderTextColor="#7A827B"
                value={name}
                onChangeText={setName}
              />

              <TextInput
                style={styles.input}
                placeholder="Mô tả (VD: Trà đen · Đào · Sả)"
                placeholderTextColor="#7A827B"
                value={subtitle}
                onChangeText={setSubtitle}
              />

              <TextInput
                style={styles.input}
                placeholder="Giá (VD: 45000)"
                placeholderTextColor="#7A827B"
                keyboardType="number-pad"
                value={price}
                onChangeText={setPrice}
              />

              <TextInput
                style={styles.input}
                placeholder="Danh mục (Cà phê / Trà trái cây / Matcha)"
                placeholderTextColor="#7A827B"
                value={category}
                onChangeText={setCategory}
              />

              <TextInput
                style={styles.input}
                placeholder="Nhãn (BÁN CHẠY / MÓN MÙA HÈ / để trống)"
                placeholderTextColor="#7A827B"
                value={badge}
                onChangeText={setBadge}
              />

              <TextInput
                style={styles.input}
                placeholder="Ảnh (VD: matcha.jpg hoặc link https://...)"
                placeholderTextColor="#7A827B"
                value={image}
                onChangeText={setImage}
              />

              <View style={styles.mediaBtnRow}>
                <TouchableOpacity style={styles.pickBtn} onPress={takePhotoWithCamera}>
                  <Ionicons name="camera-outline" size={16} color="#173324" />
                  <Text style={styles.pickBtnText}>Chụp ảnh</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.pickBtn} onPress={pickImageFromDevice}>
                  <Ionicons name="image-outline" size={16} color="#173324" />
                  <Text style={styles.pickBtnText}>Thư viện</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.gallerySection}>
                <View style={styles.galleryHeader}>
                  <Text style={styles.galleryTitle}>Ảnh phụ của món ({gallery.length})</Text>
                  <TouchableOpacity
                    style={styles.addGalleryBtn}
                    onPress={addGalleryImageFromDevice}
                  >
                    <Ionicons name="image-outline" size={14} color="#173324" />
                    <Text style={styles.addGalleryText}>Thư viện</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.galleryInputRow}>
                  <TextInput
                    style={styles.galleryInput}
                    placeholder="Viết tay tên ảnh phụ (VD: matcha1.jpg) hoặc link..."
                    placeholderTextColor="#7A827B"
                    value={galleryInput}
                    onChangeText={setGalleryInput}
                    onSubmitEditing={addGalleryByText}
                  />
                  <TouchableOpacity style={styles.galleryAddTextBtn} onPress={addGalleryByText}>
                    <Text style={styles.galleryAddTextBtnLabel}>Thêm</Text>
                  </TouchableOpacity>
                </View>

                {gallery.length > 0 ? (
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {gallery.map((imgItem, idx) => {
                      const previewUri =
                        imgItem.startsWith('http') ||
                        imgItem.startsWith('data:') ||
                        imgItem.startsWith('file://')
                          ? imgItem
                          : undefined;

                      return (
                        <View key={`${idx}-${imgItem.slice(0, 16)}`} style={styles.galleryItemWrap}>
                          {previewUri ? (
                            <Image
                              source={{ uri: previewUri }}
                              style={styles.galleryThumb}
                              resizeMode="cover"
                            />
                          ) : (
                            <View style={[styles.galleryThumb, styles.galleryKeyBox]}>
                              <Text style={styles.galleryKeyText} numberOfLines={2}>
                                {imgItem}
                              </Text>
                            </View>
                          )}
                          <TouchableOpacity
                            style={styles.removeGalleryBtn}
                            onPress={() => removeGalleryImage(idx)}
                          >
                            <Ionicons name="close" size={13} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
                  </ScrollView>
                ) : (
                  <Text style={styles.galleryEmptyText}>Chưa có ảnh phụ nào cho món này.</Text>
                )}
              </View>

              {image ? (
                <Image
                  source={{
                    uri: image.startsWith('http') || image.startsWith('data:') ? image : undefined,
                  }}
                  style={styles.previewImg}
                  resizeMode="cover"
                />
              ) : null}
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.actionBtn, styles.cancelBtn]}
                onPress={() => setFormVisible(false)}
              >
                <Text style={styles.cancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionBtn, styles.saveBtn]}
                onPress={handleSaveDrink}
                disabled={saving}
              >
                <Text style={styles.saveText}>{saving ? 'Đang lưu...' : 'Lưu'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      {/* --- HẾT PHẦN 16 --- */}

      {/* ======================================================================
          17. MODAL NHẬP THÔNG TIN GIAO HÀNG KHI ĐẶT MÓN
         ====================================================================== */}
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
      {/* --- HẾT PHẦN 17 --- */}

      {/* ======================================================================
          17B. MODAL THÊM DANH MỤC, HỘP THOẠI TÙY CHỈNH & TOAST
         ====================================================================== */}
      {isAdmin ? (
        <Modal
          animationType="fade"
          transparent
          visible={catModalVisible}
          onRequestClose={() => setCatModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Thêm danh mục mới</Text>
              <Text style={styles.subTitle}>
                Đồng bộ giữa Trang chủ và Thực đơn. Khi thêm món thuộc danh mục này lên MongoDB, danh mục sẽ tự có trên database.
              </Text>
              <TextInput
                style={styles.input}
                placeholder="VD: Trà sữa, Soda, Nước ép..."
                placeholderTextColor="#7A827B"
                value={newCatName}
                onChangeText={setNewCatName}
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.cancelBtn]}
                  onPress={() => setCatModalVisible(false)}
                >
                  <Text style={styles.cancelText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.saveBtn]}
                  onPress={handleAddCategory}
                >
                  <Text style={styles.saveText}>Thêm</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}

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
      {/* --- HẾT PHẦN 17B --- */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F3' },
  scroll: { paddingHorizontal: 18, paddingBottom: 28 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 },
  kicker: { fontSize: 11, fontWeight: '700', color: '#7A827B', letterSpacing: 0.6 },
  title: { fontSize: 28, fontWeight: '800', color: '#173324', marginTop: 2 },
  subTitle: { fontSize: 13, color: '#636B65', marginTop: 2 },
  headerRightRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  cartBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#D8F275', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14 },
  cartBtnText: { color: '#183526', fontWeight: '700', fontSize: 13 },
  addBtn: { backgroundColor: '#173324', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 14 },
  addBtnText: { color: '#DDF268', fontWeight: '700', fontSize: 13 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 16, paddingHorizontal: 14, height: 46, borderWidth: 1, borderColor: '#EAE6DD', marginBottom: 14 },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 14, color: '#173324' },
  catRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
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
  addCatText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#173324',
  },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: '#173324' },
  countText: { fontSize: 12, color: '#7A827B', fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 18, maxHeight: '88%' },
  modalTitle: { fontSize: 19, fontWeight: '800', color: '#173324', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#EAE6DD', backgroundColor: '#FAF8F3', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: '#173324', marginBottom: 10 },
  mediaBtnRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  pickBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: '#E7EEDB', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  pickBtnText: { fontSize: 12, fontWeight: '700', color: '#173324' },
  gallerySection: { marginBottom: 12, padding: 10, borderRadius: 12, backgroundColor: '#FAF8F3', borderWidth: 1, borderColor: '#EAE6DD' },
  galleryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  galleryTitle: { fontSize: 13, fontWeight: '700', color: '#173324' },
  addGalleryBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E7EEDB', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  addGalleryText: { fontSize: 12, fontWeight: '700', color: '#173324' },
  galleryInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  galleryInput: { flex: 1, borderWidth: 1, borderColor: '#EAE6DD', backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontSize: 13, color: '#173324' },
  galleryAddTextBtn: { backgroundColor: '#173324', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  galleryAddTextBtnLabel: { color: '#DDF268', fontSize: 12, fontWeight: '700' },
  galleryItemWrap: { position: 'relative', marginRight: 10 },
  galleryThumb: { width: 68, height: 68, borderRadius: 10, borderWidth: 1, borderColor: '#DDD8CE' },
  galleryKeyBox: { backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', padding: 4 },
  galleryKeyText: { fontSize: 10, color: '#173324', textAlign: 'center' },
  removeGalleryBtn: { position: 'absolute', top: -5, right: -5, width: 20, height: 20, borderRadius: 10, backgroundColor: '#C62828', alignItems: 'center', justifyContent: 'center' },
  galleryEmptyText: { fontSize: 12, color: '#7A827B', fontStyle: 'italic' },
  previewImg: { width: '100%', height: 140, borderRadius: 12, marginBottom: 10 },
  modalActions: { flexDirection: 'row', gap: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#EAE6DD' },
  actionBtn: { flex: 1, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#EAE6DD' },
  cancelText: { color: '#173324', fontWeight: '700' },
  saveBtn: { backgroundColor: '#173324' },
  saveText: { color: '#DDF268', fontWeight: '800' },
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
// --- HẾT PHẦN 18 ---