import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  RefreshControl,
  Modal,
  TextInput,
  Animated,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../contexts/AuthContext';
import { DrinkItem } from '../../components/DrinkCard';

import { API_BASE_URL as API_URL, BASE_URL as SERVER_BASE_URL } from '../../constants/api';

const ARCHIVE_AFTER_DAYS = 30;

export const ORDER_IMAGE_MAP: Record<string, any> = {
  // matcha
  'matcha.jpg': require('../../components/drink-images/matcha.jpg'),
  'matcha1.jpg': require('../../components/drink-images/matcha1.jpg'),
  'matcha2.jpg': require('../../components/drink-images/matcha2.jpg'),

  // cafe
  'cafe.jpg': require('../../components/drink-images/cafe.jpg'),
  'cafe1.jpg': require('../../components/drink-images/cafe1.jpg'),
  'cafe2.jpg': require('../../components/drink-images/cafe2.jpg'),

  // trà đào
  'tradao.jpg': require('../../components/drink-images/tradao.jpg'),
  'tradao1.jpg': require('../../components/drink-images/tradao1.jpg'),
  'tradao2.jpg': require('../../components/drink-images/tradao2.jpg'),
  'tradaocamsa.png': require('../../components/drink-images/tradaocamsa.png'),

  // bạc xỉu
  'bacxiu.jpg': require('../../components/drink-images/bacxiu.jpg'),
  'bacxiu1.jpg': require('../../components/drink-images/bacxiu1.jpg'),
  'bacxiu2.jpg': require('../../components/drink-images/bacxiu2.jpg'),

  // sinh tố xoài
  'sinhtoxoai.jpg': require('../../components/drink-images/sinhtoxoai.jpg'),
  'sinhtoxoai1.jpg': require('../../components/drink-images/sinhtoxoai1.jpg'),
  'sinhtoxoai2.jpg': require('../../components/drink-images/sinhtoxoai2.jpg'),

  // soda blue
  'sodablue.jpg': require('../../components/drink-images/sodablue.jpg'),
  'sodablue1.jpg': require('../../components/drink-images/sodablue1.jpg'),
  'sodablue2.jpg': require('../../components/drink-images/sodablue2.jpg'),

  // rau má
  'rauma.jpg': require('../../components/drink-images/rauma.jpg'),
  'rauma1.jpg': require('../../components/drink-images/rauma1.jpg'),
  'rauma2.jpg': require('../../components/drink-images/rauma2.jpg'),

  // soda việt quất
  'sodavietquat.jpg': require('../../components/drink-images/sodavietquat.jpg'),
  'sodavietquat1.jpg': require('../../components/drink-images/sodavietquat1.jpg'),
  'sodavietquat2.jpg': require('../../components/drink-images/sodavietquat2.jpg'),

  // sinh tố bơ
  'sinhtobo.jpg': require('../../components/drink-images/sinhtobo.jpg'),
  'sinhtobo1.jpg': require('../../components/drink-images/sinhtobo1.jpg'),
  'sinhtobo2.jpg': require('../../components/drink-images/sinhtobo2.jpg'),

  // sinh tố dâu
  'sinhtodau.jpg': require('../../components/drink-images/sinhtodau.jpg'),
  'sinhtodau1.jpg': require('../../components/drink-images/sinhtodau1.jpg'),
  'sinhtodau2.jpg': require('../../components/drink-images/sinhtodau2.jpg'),

  // cam
  'cam.jpg': require('../../components/drink-images/cam.jpg'),
  'cam1.jpg': require('../../components/drink-images/cam1.jpg'),
  'cam2.jpg': require('../../components/drink-images/cam2.jpg'),

  // trà mãng cầu
  'tramangcau.jpg': require('../../components/drink-images/tramangcau.jpg'),
  'tramangcau1.jpg': require('../../components/drink-images/tramangcau1.jpg'),
  'tramangcau2.jpg': require('../../components/drink-images/tramangcau2.jpg'),

  // trà vải
  'travai.jpg': require('../../components/drink-images/travai.jpg'),
  'travai1.jpg': require('../../components/drink-images/travai1.jpg'),
  'travai2.jpg': require('../../components/drink-images/travai2.jpg'),

  // trà chanh
  'trachanh.jpg': require('../../components/drink-images/trachanh.jpg'),
  'trachanh1.jpg': require('../../components/drink-images/trachanh1.jpg'),
  'trachanh2.jpg': require('../../components/drink-images/trachanh2.jpg'),

  // hồng trà
  'hongtra.jpg': require('../../components/drink-images/hongtra.jpg'),
  'hongtra1.jpg': require('../../components/drink-images/hongtra1.jpg'),
  'hongtra2.jpg': require('../../components/drink-images/hongtra2.jpg'),

  // sinh tố kiwi
  'sinhtokiwi.jpg': require('../../components/drink-images/sinhtokiwi.jpg'),
  'sinhtokiwi1.jpg': require('../../components/drink-images/sinhtokiwi1.jpg'),
  'sinhtokiwi2.jpg': require('../../components/drink-images/sinhtokiwi2.jpg'),

  // sinh tố đu đủ
  'sinhtodudu.jpg': require('../../components/drink-images/sinhtodudu.jpg'),
  'sinhtodudu1.jpg': require('../../components/drink-images/sinhtodudu1.jpg'),

  // sinh tố việt quất
  'sinhtovietquat.jpg': require('../../components/drink-images/sinhtovietquat.jpg'),
  'sinhtovietquat1.jpg': require('../../components/drink-images/sinhtovietquat1.jpg'),
  'sinhtovietquat2.jpg': require('../../components/drink-images/sinhtovietquat2.jpg'),

  // soda chanh dây
  'sodachanhday.jpg': require('../../components/drink-images/sodachanhday.jpg'),
  'sodachanhday1.jpg': require('../../components/drink-images/sodachanhday1.jpg'),
  'sodachanhday2.jpg': require('../../components/drink-images/sodachanhday2.jpg'),

  // trà dưa hấu
  'traduahau.jpg': require('../../components/drink-images/traduahau.jpg'),
  'traduahau1.jpg': require('../../components/drink-images/traduahau1.jpg'),
  'traduahau2.jpg': require('../../components/drink-images/traduahau2.jpg'),

  // trà bưởi
  'trabuoi.jpg': require('../../components/drink-images/trabuoi.jpg'),
  'trabuoi1.jpg': require('../../components/drink-images/trabuoi1.jpg'),
  'trabuoi2.jpg': require('../../components/drink-images/trabuoi2.jpg'),

  // trà xoài
  'traxoai.jpg': require('../../components/drink-images/traxoai.jpg'),
  'traxoai1.jpg': require('../../components/drink-images/traxoai1.jpg'),
  'traxoai2.jpg': require('../../components/drink-images/traxoai2.jpg'),

  // trà ổi hồng
  'traoihong.jpg': require('../../components/drink-images/traoihong.jpg'),
  'traoihong1.jpg': require('../../components/drink-images/traoihong1.jpg'),
  'traoihong2.jpg': require('../../components/drink-images/traoihong2.jpg'),

  // trà dâu
  'tradau.jpg': require('../../components/drink-images/tradau.jpg'),
  'tradau1.jpg': require('../../components/drink-images/tradau1.jpg'),
  'tradau2.jpg': require('../../components/drink-images/tradau2.jpg'),

  // trà tắc
  'tratac.jpg': require('../../components/drink-images/tratac.jpg'),
  'tratac1.jpg': require('../../components/drink-images/tratac1.jpg'),
  'tratac2.jpg': require('../../components/drink-images/tratac2.jpg'),

  // trà sữa hoa hồng
  'trasuahoahong.jpg': require('../../components/drink-images/trasuahoahong.jpg'),
  'trasuahoahong1.jpg': require('../../components/drink-images/trasuahoahong1.jpg'),
  'trasuahoahong2.jpg': require('../../components/drink-images/trasuahoahong2.jpg'),

  // trà sữa hoa nhài
  'trasuahoanhai.jpg': require('../../components/drink-images/trasuahoanhai.jpg'),
  'trasuahoanhai1.jpg': require('../../components/drink-images/trasuahoanhai1.jpg'),
  'trasuahoanhai2.jpg': require('../../components/drink-images/trasuahoanhai2.jpg'),

  // trà sữa sô cô la
  'trasuasocola.jpg': require('../../components/drink-images/trasuasocola.jpg'),
  'trasuasocola1.jpg': require('../../components/drink-images/trasuasocola1.jpg'),
  'trasuasocola2.jpg': require('../../components/drink-images/trasuasocola2.jpg'),

  // trà sữa cafe
  'trasuacafe.jpg': require('../../components/drink-images/trasuacafe.jpg'),
  'trasuacafe1.jpg': require('../../components/drink-images/trasuacafe1.jpg'),
  'trasuacafe2.jpg': require('../../components/drink-images/trasuacafe2.jpg'),

  // trà sữa khoai môn
  'trasuakhoaimon.jpg': require('../../components/drink-images/trasuakhoaimon.jpg'),
  'trasuakhoaimon1.jpg': require('../../components/drink-images/trasuakhoaimon1.jpg'),
  'trasuakhoaimon2.jpg': require('../../components/drink-images/trasuakhoaimon2.jpg'),

  // trà sữa thái đỏ
  'trasuathaido.jpg': require('../../components/drink-images/trasuathaido.jpg'),
  'trasuathaido1.jpg': require('../../components/drink-images/trasuathaido1.jpg'),
  'trasuathaido2.jpg': require('../../components/drink-images/trasuathaido2.jpg'),

  // trà sữa thái xanh
  'trasuathaixanh.jpg': require('../../components/drink-images/trasuathaixanh.jpg'),
  'trasuathaixanh1.jpg': require('../../components/drink-images/trasuathaixanh1.jpg'),
  'trasuathaixanh2.jpg': require('../../components/drink-images/trasuathaixanh2.jpg'),

  // cafe sữa tươi
  'cafesuatuoi.jpg': require('../../components/drink-images/cafesuatuoi.jpg'),
  'cafesuatuoi1.jpg': require('../../components/drink-images/cafesuatuoi1.jpg'),
  'cafesuatuoi2.jpg': require('../../components/drink-images/cafesuatuoi2.jpg'),

  // cafe muối
  'cafemuoi.jpg': require('../../components/drink-images/cafemuoi.jpg'),
  'cafemuoi1.jpg': require('../../components/drink-images/cafemuoi1.jpg'),
  'cafemuoi2.jpg': require('../../components/drink-images/cafemuoi2.jpg'),

  // cafe đen
  'cafeden.jpg': require('../../components/drink-images/cafeden.jpg'),
  'cafeden1.jpg': require('../../components/drink-images/cafeden1.jpg'),
  'cafeden2.jpg': require('../../components/drink-images/cafeden2.jpg'),

  // soda đào
  'sodadao.jpg': require('../../components/drink-images/sodadao.jpg'),
  'sodadao1.jpg': require('../../components/drink-images/sodadao1.jpg'),
  'sodadao2.jpg': require('../../components/drink-images/sodadao2.jpg'),

  // soda táo xanh
  'sodataoxanh.jpg': require('../../components/drink-images/sodataoxanh.jpg'),
  'sodataoxanh1.jpg': require('../../components/drink-images/sodataoxanh1.jpg'),
  'sodataoxanh2.jpg': require('../../components/drink-images/sodataoxanh2.jpg'),

  // soda nho
  'sodanho.jpg': require('../../components/drink-images/sodanho.jpg'),
  'sodanho1.jpg': require('../../components/drink-images/sodanho1.jpg'),
  'sodanho2.jpg': require('../../components/drink-images/sodanho2.jpg'),

  // trà sữa ô long
  'trasuaolong.jpg': require('../../components/drink-images/trasuaolong.jpg'),
  'trasuaolong1.jpg': require('../../components/drink-images/trasuaolong1.jpg'),
  'trasuaolong2.jpg': require('../../components/drink-images/trasuaolong2.jpg'),

  // fanta
  'fanta.jpg': require('../../components/drink-images/fanta.jpg'),
  'fanta1.jpg': require('../../components/drink-images/fanta1.jpg'),
  'fanta2.jpg': require('../../components/drink-images/fanta2.jpg'),

  // pepsi
  'pepsi.jpg': require('../../components/drink-images/pepsi.jpg'),
  'pepsi1.jpg': require('../../components/drink-images/pepsi1.jpg'),
  'pepsi2.jpg': require('../../components/drink-images/pepsi2.jpg'),

  // nước suối
  'nuocsuoi.jpg': require('../../components/drink-images/nuocsuoi.jpg'),
  'nuocsuoi1.jpg': require('../../components/drink-images/nuocsuoi1.jpg'),
  'nuocsuoi2.jpg': require('../../components/drink-images/nuocsuoi2.jpg'),

  // sting
  'sting.jpg': require('../../components/drink-images/sting.jpg'),
  'sting1.jpg': require('../../components/drink-images/sting1.jpg'),
  'sting2.jpg': require('../../components/drink-images/sting2.jpg'),

  // coca
  'coca.jpg': require('../../components/drink-images/coca.jpg'),
  'coca1.jpg': require('../../components/drink-images/coca1.jpg'),
  'coca2.jpg': require('../../components/drink-images/coca2.jpg'),

  // cappuccino
  'cappuccino.jpg': require('../../components/drink-images/cappuccino.jpg'),
  'cappuccino1.jpg': require('../../components/drink-images/cappuccino1.jpg'),
  'cappuccino2.jpg': require('../../components/drink-images/cappuccino2.jpg'),
};

const DEFAULT_APOLOGY_TEMPLATES = [
  'Mát Mơ chân thành xin lỗi bạn, món này hiện tạm hết nguyên liệu hôm nay ạ.',
  'Mát Mơ xin lỗi bạn, địa chỉ giao nằm ngoài khu vực giao hiện tại của quán ạ.',
  'Mát Mơ xin lỗi bạn, quán chưa liên hệ được qua số điện thoại để xác nhận giao ạ.',
  'Mát Mơ xin lỗi bạn, hiện tại lượng đơn đông nên quán chưa kịp giao đúng giờ mong muốn.',
];

type FilterTab = 'all' | 'processing' | 'delivered' | 'cancelled';

type MatMoDialogState = {
  visible: boolean;
  tag: string;
  title: string;
  message: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  buttons: { text: string; variant?: 'primary' | 'secondary'; onPress?: () => void }[];
};

interface OrderDetailPreview {
  code: string;
  statusLabel: string;
  imageSource: any;
  itemsSummary: string;
  optionsText: string;
  totalPriceText: string;
  createdAtText: string;
  recipientName: string;
  phone: string;
  address: string;
  cancelReason: string;
}

export function resolveOrderItemImage(
  rawImg?: string,
  drinkName = '',
  drinksCatalog: DrinkItem[] = []
) {
  const foundDrink = drinksCatalog.find((d) => {
    const cleanDrinkName = (d.name || '').toLowerCase().trim();
    return cleanDrinkName && drinkName.toLowerCase().includes(cleanDrinkName);
  });

  const candidate = (rawImg || foundDrink?.image || foundDrink?.imageUrl || '').trim();
  const normalized = candidate.toLowerCase();

  if (
    normalized.startsWith('http://') ||
    normalized.startsWith('https://') ||
    normalized.startsWith('data:image') ||
    normalized.startsWith('file://')
  ) {
    return { uri: candidate };
  }

  if (normalized && ORDER_IMAGE_MAP[normalized]) {
    return ORDER_IMAGE_MAP[normalized];
  }

  const lowerName = `${candidate} ${drinkName}`.toLowerCase();
  if (lowerName.includes('matcha') && ORDER_IMAGE_MAP['matcha.jpg']) {
    return ORDER_IMAGE_MAP['matcha.jpg'];
  }
  if (lowerName.includes('bạc xỉu') && ORDER_IMAGE_MAP['bacxiu.jpg']) {
    return ORDER_IMAGE_MAP['bacxiu.jpg'];
  }
  if ((lowerName.includes('cà phê') || lowerName.includes('cafe')) && ORDER_IMAGE_MAP['cafe.jpg']) {
    return ORDER_IMAGE_MAP['cafe.jpg'];
  }
  if (lowerName.includes('cam sả') && ORDER_IMAGE_MAP['tradaocamsa.png']) {
    return ORDER_IMAGE_MAP['tradaocamsa.png'];
  }
  if ((lowerName.includes('đào') || lowerName.includes('trà')) && ORDER_IMAGE_MAP['tradao.jpg']) {
    return ORDER_IMAGE_MAP['tradao.jpg'];
  }

  return null;
}

function extractOptionsSummary(order: any, firstItem: any): string {
  const opts = firstItem?.options || order?.options;
  if (opts && (opts.size || opts.sweetness || opts.ice || (opts.toppings && opts.toppings.length))) {
    const parts = [opts.size, opts.sweetness, opts.ice].filter(Boolean);
    if (Array.isArray(opts.toppings) && opts.toppings.length > 0) {
      parts.push(`Topping: ${opts.toppings.join(', ')}`);
    }
    return parts.join(' · ');
  }

  const rawTitle = String(firstItem?.drinkName || firstItem?.name || order?.drinkName || '');
  const match = rawTitle.match(/\[([^\]]+)\]/);
  return match ? match[1] : 'Tiêu chuẩn';
}

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const isAdmin = user?.role?.toString().trim().toLowerCase() === 'admin';

  const [orders, setOrders] = useState<any[]>([]);
  const [drinks, setDrinks] = useState<DrinkItem[]>([]);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [previewModal, setPreviewModal] = useState<OrderDetailPreview | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const [cancellingOrder, setCancellingOrder] = useState<any | null>(null);
  const [cancelNote, setCancelNote] = useState('');
  const [submittingCancel, setSubmittingCancel] = useState(false);

  const [dialog, setDialog] = useState<MatMoDialogState>({
    visible: false,
    tag: 'ĐƠN HÀNG',
    title: '',
    message: '',
    icon: 'receipt-outline',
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

  const loadData = useCallback(async (notifyToast = false) => {
    try {
      setRefreshing(true);
      const drinksRes = await fetch(`${API_URL}/drinks`);
      const drinksData = await drinksRes.json().catch(() => []);
      if (Array.isArray(drinksData)) setDrinks(drinksData);

      if (!user?.token) {
        setOrders([]);
        return;
      }

      const ordersRes = await fetch(`${API_URL}/orders`, {
        headers: { Authorization: `Bearer ${user.token}` },
      });
      const ordersData = await ordersRes.json().catch(() => []);
      if (Array.isArray(ordersData)) {
        setOrders(ordersData);
      } else if (Array.isArray(ordersData?.orders)) {
        setOrders(ordersData.orders);
      }

      if (notifyToast) {
        showBottomToast('Đã cập nhật danh sách đơn hàng');
      }
    } catch (err) {
      console.error('Lỗi tải đơn hàng:', err);
    } finally {
      setRefreshing(false);
    }
  }, [user?.token]);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const normalizeStatus = (status?: string): 'processing' | 'delivering' | 'delivered' | 'cancelled' => {
    const s = (status || '').toLowerCase();
    if (s.includes('hủy') || s.includes('cancel')) return 'cancelled';
    if (s.includes('đã giao') || s.includes('completed') || s.includes('done')) return 'delivered';
    if (s.includes('giao') || s.includes('deliver') || s.includes('ship')) return 'delivering';
    return 'processing';
  };

  const isArchivedOrder = (order: any) => {
    const st = normalizeStatus(order.status);
    if (st !== 'delivered' && st !== 'cancelled') return false;
    const refTime = order.updatedAt || order.createdAt;
    if (!refTime) return false;
    const ageMs = Date.now() - new Date(refTime).getTime();
    return ageMs > ARCHIVE_AFTER_DAYS * 24 * 60 * 60 * 1000;
  };

  const handleDispatchOrder = async (order: any) => {
    const receiverName =
      order?.deliveryInfo?.recipientName ||
      order?.deliveryInfo?.fullName ||
      order?.recipientName ||
      order?.customerName ||
      '';
    const phone = order?.deliveryInfo?.phone || order?.phone || '';
    const address = order?.deliveryInfo?.address || order?.address || '';

    if (!receiverName.trim() || !phone.trim() || !address.trim()) {
      openDialog(
        'GIAO HÀNG',
        'Thiếu thông tin giao hàng',
        'Đơn hàng cần có đầy đủ tên người nhận, số điện thoại và địa chỉ mới có thể chuyển sang ĐANG GIAO.',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
      return;
    }

    try {
      const orderId = order._id || order.id;
      const res = await fetch(`${API_URL}/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.token ? { Authorization: `Bearer ${user.token}` } : {}),
        },
        body: JSON.stringify({ status: 'Đang giao' }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        openDialog(
          'ĐƠN HÀNG',
          `Không thể cập nhật (${res.status})`,
          data.message || 'Vui lòng kiểm tra route PUT /api/orders/:id ở backend.',
          'alert-circle-outline',
          '#F6E3C8',
          [{ text: 'OK', variant: 'primary' }]
        );
        return;
      }

      await loadData(false);
      showBottomToast('Đơn hàng đã chuyển sang ĐANG GIAO');
    } catch (err: any) {
      openDialog(
        'KẾT NỐI',
        'Lỗi kết nối API',
        err?.message || 'Không cập nhật được trạng thái giao đơn.',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
    }
  };

  const handleCompleteOrder = async (order: any) => {
    try {
      const orderId = order._id || order.id;
      const res = await fetch(`${API_URL}/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.token ? { Authorization: `Bearer ${user.token}` } : {}),
        },
        body: JSON.stringify({ status: 'Đã giao' }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        openDialog(
          'ĐƠN HÀNG',
          `Không thể cập nhật (${res.status})`,
          data.message || 'Vui lòng kiểm tra route PUT /api/orders/:id ở backend.',
          'alert-circle-outline',
          '#F6E3C8',
          [{ text: 'OK', variant: 'primary' }]
        );
        return;
      }

      await loadData(false);
      showBottomToast('Đã xác nhận giao đơn thành công');
    } catch (err: any) {
      openDialog(
        'KẾT NỐI',
        'Lỗi kết nối API',
        err?.message || 'Không cập nhật được trạng thái giao thành công.',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
    }
  };

  const openCancelModal = (order: any) => {
    setCancellingOrder(order);
    setCancelNote(DEFAULT_APOLOGY_TEMPLATES[0]);
  };

  const handleConfirmCancelOrder = async () => {
    if (!cancellingOrder) return;
    const cleanReason = cancelNote.trim();
    if (!cleanReason) {
      openDialog(
        'HỦY ĐƠN',
        'Thiếu lời nhắn xin lỗi',
        'Vui lòng chọn mẫu có sẵn hoặc tự nhập lời xin lỗi khi hủy đơn.',
        'chatbubble-ellipses-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
      return;
    }

    try {
      setSubmittingCancel(true);
      const orderId = cancellingOrder._id || cancellingOrder.id;
      const res = await fetch(`${API_URL}/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(user?.token ? { Authorization: `Bearer ${user.token}` } : {}),
        },
        body: JSON.stringify({
          status: 'Đã hủy',
          cancelReason: cleanReason,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        openDialog(
          'HỦY ĐƠN',
          'Không thể hủy đơn',
          data.message || 'Vui lòng kiểm tra route PUT /api/orders/:id ở backend.',
          'alert-circle-outline',
          '#F6E3C8',
          [{ text: 'OK', variant: 'primary' }]
        );
        return;
      }

      setCancellingOrder(null);
      setCancelNote('');
      await loadData(false);
      showBottomToast('Đã hủy đơn và gửi lời nhắn tới khách');
      openDialog(
        'ĐƠN HÀNG',
        'Đã hủy đơn',
        'Đơn hàng đã chuyển sang trạng thái Đã hủy kèm lời nhắn xin lỗi.',
        'checkmark-circle-outline',
        '#E5F2DC',
        [{ text: 'OK', variant: 'primary' }]
      );
    } catch {
      openDialog(
        'KẾT NỐI',
        'Lỗi kết nối',
        'Không thể hủy đơn hàng lúc này.',
        'alert-circle-outline',
        '#F6E3C8',
        [{ text: 'OK', variant: 'primary' }]
      );
    } finally {
      setSubmittingCancel(false);
    }
  };

  const formatPrice = (v: number) => `${Number(v || 0).toLocaleString('vi-VN')}đ`;

  const formatCode = (order: any, idx: number) => {
    const raw = String(order.orderCode || '').replace(/^#+/, '').trim();
    if (raw) return `#${raw}`;
    return `#${String(order._id || idx + 1).slice(-6).toUpperCase()}`;
  };

  const archivedCount = orders.filter(isArchivedOrder).length;

  const filteredOrders = orders.filter((o) => {
    if (!showArchived && isArchivedOrder(o)) return false;
    const st = normalizeStatus(o.status);
    if (filter === 'processing') return st === 'processing' || st === 'delivering';
    if (filter === 'delivered') return st === 'delivered';
    if (filter === 'cancelled') return st === 'cancelled';
    return true;
  });

  const activeDelivering = filteredOrders.filter((o) => normalizeStatus(o.status) === 'delivering');
  const otherOrders = filteredOrders.filter((o) => normalizeStatus(o.status) !== 'delivering');

  const renderOrderCard = (order: any, idx: number) => {
    const st = normalizeStatus(order.status);
    const badgeLabel =
      st === 'delivering'
        ? 'ĐANG GIAO'
        : st === 'delivered'
          ? 'GIAO THÀNH CÔNG'
          : st === 'cancelled'
            ? 'ĐÃ HỦY'
            : 'ĐANG LÀM';

    const items = Array.isArray(order.items) ? order.items : [];
    const firstItem = items[0] || {};
    const drinkTitleRaw = firstItem.drinkName || firstItem.name || order.drinkName || 'Đồ uống';
    const imgSource = resolveOrderItemImage(
      firstItem.image || firstItem.imageUrl || order.image,
      drinkTitleRaw,
      drinks
    );

    const receiverName =
      order?.deliveryInfo?.recipientName ||
      order?.deliveryInfo?.fullName ||
      order?.recipientName ||
      order?.customerName ||
      '';
    const receiverPhone = order?.deliveryInfo?.phone || order?.phone || '';
    const receiverAddress = order?.deliveryInfo?.address || order?.address || '';
    const cancelReasonText = String(order?.cancelReason || '').trim();
    const hasFullInfo = Boolean(
      receiverName.trim() && receiverPhone.trim() && receiverAddress.trim()
    );

    const itemsSummary =
      items.length > 0
        ? items
            .map((it: any) => `${it.quantity || 1} × ${it.drinkName || it.name || 'Đồ uống'}`)
            .join(', ')
        : `${order.quantity || 1} × ${drinkTitleRaw}`;

    const optionsText = extractOptionsSummary(order, firstItem);
    const totalPriceText = formatPrice(order.totalAmount ?? order.price ?? 0);
    const createdAtText = order.createdAt
      ? new Date(order.createdAt).toLocaleString('vi-VN')
      : 'Vừa đặt';
    const codeText = formatCode(order, idx);

    const openImagePreview = () => {
      setPreviewModal({
        code: codeText,
        statusLabel: badgeLabel,
        imageSource: imgSource,
        itemsSummary,
        optionsText,
        totalPriceText,
        createdAtText,
        recipientName: receiverName || 'Chưa có tên',
        phone: receiverPhone || 'Chưa có SĐT',
        address: receiverAddress || 'Chưa có địa chỉ',
        cancelReason: cancelReasonText,
      });
    };

    return (
      <View key={order._id || order.id || String(idx)} style={styles.orderCard}>
        <View style={styles.cardTop}>
          <Text style={styles.orderCode}>{codeText}</Text>
          <View
            style={[
              styles.badge,
              st === 'delivering'
                ? styles.badgeDelivering
                : st === 'cancelled'
                  ? styles.badgeCancelled
                  : styles.badgeNormal,
            ]}
          >
            <Text style={[styles.badgeText, st === 'cancelled' && styles.badgeTextCancelled]}>
              {badgeLabel}
            </Text>
          </View>
        </View>

        <View style={styles.itemRow}>
          <TouchableOpacity activeOpacity={0.85} onPress={openImagePreview}>
            {imgSource ? (
              <Image source={imgSource} style={styles.itemThumb} resizeMode="cover" />
            ) : (
              <View style={styles.itemThumbPlaceholder}>
                <Ionicons name="cafe-outline" size={22} color="#173324" />
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.itemInfo}>
            <Text style={styles.itemTitle} numberOfLines={2}>
              {itemsSummary}
            </Text>
            <Text style={styles.itemMeta}>{createdAtText}</Text>
          </View>

          <Text style={styles.totalPrice}>{totalPriceText}</Text>
        </View>

        <View style={styles.deliveryBox}>
          <Text style={styles.deliveryLine}>
            Người nhận: <Text style={styles.deliveryBold}>{receiverName || 'Chưa có tên'}</Text>
            {'  ·  '}
            SĐT: <Text style={styles.deliveryBold}>{receiverPhone || 'Chưa có SĐT'}</Text>
          </Text>
          <Text style={styles.deliveryLine} numberOfLines={2}>
            Địa chỉ: <Text style={styles.deliveryBold}>{receiverAddress || 'Chưa có địa chỉ'}</Text>
          </Text>
          {cancelReasonText ? (
            <Text style={styles.cancelReasonText}>
              Lời xin lỗi / Lý do hủy: {cancelReasonText}
            </Text>
          ) : null}
        </View>

        {st !== 'cancelled' ? (
          <View style={styles.milestoneBox}>
            <View style={styles.milestoneBarRow}>
              <View style={[styles.milestoneSeg, styles.milestoneSegActive]} />
              <View
                style={[
                  styles.milestoneSeg,
                  (st === 'delivering' || st === 'delivered') && styles.milestoneSegActive,
                ]}
              />
              <View
                style={[
                  styles.milestoneSeg,
                  st === 'delivered' && styles.milestoneSegDone,
                ]}
              />
            </View>
            <View style={styles.milestoneLabelRow}>
              <Text style={[styles.milestoneLabel, styles.milestoneLabelActive]}>
                1. Đang làm
              </Text>
              <Text
                style={[
                  styles.milestoneLabel,
                  (st === 'delivering' || st === 'delivered') && styles.milestoneLabelActive,
                ]}
              >
                2. Đang giao
              </Text>
              <Text
                style={[
                  styles.milestoneLabel,
                  st === 'delivered' && styles.milestoneLabelDone,
                ]}
              >
                3. Giao thành công
              </Text>
            </View>
          </View>
        ) : null}

        {st === 'processing' && isAdmin ? (
          <View style={styles.adminActionRow}>
            <TouchableOpacity
              style={[styles.dispatchBtn, !hasFullInfo && styles.dispatchBtnDisabled]}
              onPress={() => handleDispatchOrder(order)}
            >
              <Text style={styles.dispatchBtnText}>
                {hasFullInfo ? 'Giao đơn (Chuyển ĐANG GIAO)' : 'Thiếu tên / SĐT / Địa chỉ để giao'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelOrderBtn}
              onPress={() => openCancelModal(order)}
            >
              <Text style={styles.cancelOrderBtnText}>Hủy đơn</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {st === 'delivering' && isAdmin ? (
          <TouchableOpacity
            style={styles.completeBtn}
            onPress={() => handleCompleteOrder(order)}
          >
            <Text style={styles.completeBtnText}>Xác nhận giao thành công</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 16, 34) },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} />
        }
      >
        <Text style={styles.kicker}>MÁT MƠ / ĐƠN CỦA BẠN</Text>
        <Text style={styles.heading}>Đơn hàng</Text>
        <Text style={styles.subHeading}>Theo dõi đồ uống trên đường tới bạn.</Text>

        <View style={styles.filterRow}>
          {[
            { key: 'all', label: 'Tất cả' },
            { key: 'processing', label: 'Đang xử lý' },
            { key: 'delivered', label: 'Đã giao' },
            { key: 'cancelled', label: 'Đã hủy' },
          ].map((tab) => {
            const active = filter === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.filterChip, active && styles.filterChipActive]}
                onPress={() => setFilter(tab.key as FilterTab)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {archivedCount > 0 ? (
          <TouchableOpacity
            style={styles.archiveToggleRow}
            onPress={() => setShowArchived((prev) => !prev)}
          >
            <Ionicons
              name={showArchived ? 'eye-outline' : 'eye-off-outline'}
              size={15}
              color="#5C645E"
            />
            <Text style={styles.archiveToggleText}>
              {showArchived
                ? `Đang hiện cả đơn cũ lưu trữ (>${ARCHIVE_AFTER_DAYS} ngày) · ${archivedCount} đơn quá hạn`
                : `Đang ẩn đơn cũ lưu trữ (>${ARCHIVE_AFTER_DAYS} ngày) · ${archivedCount} đơn quá hạn — Bấm để xem`}
            </Text>
          </TouchableOpacity>
        ) : null}

        {activeDelivering.length > 0 ? (
          <>
            <Text style={styles.sectionLabel}>ĐƠN ĐANG GIAO</Text>
            {activeDelivering.map(renderOrderCard)}
          </>
        ) : null}

        <Text style={styles.sectionLabel}>DANH SÁCH ĐƠN</Text>
        {otherOrders.length === 0 && activeDelivering.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Chưa có đơn hàng nào.</Text>
          </View>
        ) : (
          otherOrders.map(renderOrderCard)
        )}
      </ScrollView>

      <Modal
        animationType="slide"
        transparent
        visible={Boolean(cancellingOrder)}
        onRequestClose={() => setCancellingOrder(null)}
      >
        <View style={styles.previewOverlay}>
          <View style={styles.cancelModalCard}>
            <Text style={styles.cancelModalTitle}>Hủy đơn kèm lời xin lỗi</Text>
            <Text style={styles.cancelModalSub}>
              Chọn mẫu xin lỗi truyền thống hoặc tự viết lời nhắn gửi đến khách hàng:
            </Text>

            <View style={styles.templateList}>
              {DEFAULT_APOLOGY_TEMPLATES.map((tpl, i) => {
                const selected = cancelNote.trim() === tpl;
                return (
                  <TouchableOpacity
                    key={i}
                    style={[styles.templateChip, selected && styles.templateChipActive]}
                    onPress={() => setCancelNote(tpl)}
                  >
                    <Text style={[styles.templateText, selected && styles.templateTextActive]}>
                      {tpl}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.labelSmall}>Hoặc tự viết lời xin lỗi / lý do hủy:</Text>
            <TextInput
              style={styles.cancelInput}
              placeholder="Nhập lời xin lỗi hoặc lý do hủy đơn..."
              placeholderTextColor="#8B928C"
              value={cancelNote}
              onChangeText={setCancelNote}
              multiline
            />

            <View style={styles.cancelModalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnSecondary]}
                onPress={() => setCancellingOrder(null)}
              >
                <Text style={styles.modalBtnSecondaryText}>Quay lại</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalBtnDanger]}
                onPress={handleConfirmCancelOrder}
                disabled={submittingCancel}
              >
                <Text style={styles.modalBtnDangerText}>
                  {submittingCancel ? 'Đang hủy...' : 'Xác nhận hủy'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent
        visible={Boolean(previewModal)}
        onRequestClose={() => setPreviewModal(null)}
      >
        <View style={styles.previewOverlay}>
          <View style={styles.previewCard}>
            {previewModal?.imageSource ? (
              <Image
                source={previewModal.imageSource}
                style={styles.previewLargeImg}
                resizeMode="cover"
              />
            ) : (
              <View style={styles.previewPlaceholder}>
                <Ionicons name="cafe-outline" size={44} color="#173324" />
                <Text style={styles.previewPlaceholderText}>Chưa có ảnh món</Text>
              </View>
            )}

            <View style={styles.previewHeaderRow}>
              <Text style={styles.previewTitle}>{previewModal?.itemsSummary}</Text>
              <View style={styles.badgeDelivering}>
                <Text style={styles.badgeText}>{previewModal?.statusLabel}</Text>
              </View>
            </View>

            <View style={styles.infoTable}>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Mã đơn</Text>
                <Text style={styles.infoVal}>{previewModal?.code}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Tùy chọn (Size / Ngọt / Đá / Topping)</Text>
                <Text style={styles.infoVal}>{previewModal?.optionsText}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Thành tiền</Text>
                <Text style={styles.infoValBold}>{previewModal?.totalPriceText}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Người nhận</Text>
                <Text style={styles.infoVal}>{previewModal?.recipientName}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoKey}>Số điện thoại</Text>
                <Text style={styles.infoVal}>{previewModal?.phone}</Text>
              </View>
              <View
                style={[
                  styles.infoRow,
                  !previewModal?.cancelReason && styles.infoRowLast,
                ]}
              >
                <Text style={styles.infoKey}>Địa chỉ giao</Text>
                <Text style={styles.infoVal}>{previewModal?.address}</Text>
              </View>
              {previewModal?.cancelReason ? (
                <View style={[styles.infoRow, styles.infoRowLast]}>
                  <Text style={styles.infoKey}>Lời xin lỗi / Lý do hủy</Text>
                  <Text style={styles.cancelReasonText}>{previewModal.cancelReason}</Text>
                </View>
              ) : null}
            </View>

            <TouchableOpacity
              style={styles.previewCloseBtn}
              onPress={() => setPreviewModal(null)}
            >
              <Text style={styles.previewCloseText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F3' },
  scroll: { paddingHorizontal: 18, paddingBottom: 28 },
  kicker: { fontSize: 11, fontWeight: '700', color: '#7A827B', letterSpacing: 0.6 },
  heading: { fontSize: 28, fontWeight: '800', color: '#173324', marginTop: 2 },
  subHeading: { fontSize: 13, color: '#636B65', marginTop: 2, marginBottom: 14 },

  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E6E1D6' },
  filterChipActive: { backgroundColor: '#173324', borderColor: '#173324' },
  filterText: { fontSize: 13, fontWeight: '600', color: '#173324' },
  filterTextActive: { color: '#FFFFFF' },

  archiveToggleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14 },
  archiveToggleText: { fontSize: 12, color: '#5C645E', fontWeight: '600' },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#7A827B', letterSpacing: 0.6, marginBottom: 10 },

  orderCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 14, borderWidth: 1, borderColor: '#EAE6DD', marginBottom: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  orderCode: { fontSize: 15, fontWeight: '800', color: '#173324' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeDelivering: { backgroundColor: '#DDF268', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  badgeCancelled: { backgroundColor: '#FDE8E8' },
  badgeNormal: { backgroundColor: '#EEF1EA' },
  badgeText: { fontSize: 11, fontWeight: '800', color: '#173324' },
  badgeTextCancelled: { color: '#B42318' },

  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: '#F1EEE7' },
  itemThumb: { width: 54, height: 54, borderRadius: 12, backgroundColor: '#E7EEDB' },
  itemThumbPlaceholder: { width: 54, height: 54, borderRadius: 12, backgroundColor: '#E7EEDB', alignItems: 'center', justifyContent: 'center' },
  itemInfo: { flex: 1 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#173324' },
  itemMeta: { fontSize: 12, color: '#7A827B', marginTop: 2 },
  totalPrice: { fontSize: 15, fontWeight: '800', color: '#173324' },

  deliveryBox: { marginTop: 10, gap: 3 },
  deliveryLine: { fontSize: 12, color: '#5C645E' },
  deliveryBold: { fontWeight: '700', color: '#173324' },
  cancelReasonText: { fontSize: 12, fontWeight: '600', color: '#B42318', marginTop: 2 },

  milestoneBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1EEE7' },
  milestoneBarRow: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  milestoneSeg: { flex: 1, height: 5, borderRadius: 999, backgroundColor: '#E6E1D6' },
  milestoneSegActive: { backgroundColor: '#173324' },
  milestoneSegDone: { backgroundColor: '#6E9E2A' },
  milestoneLabelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  milestoneLabel: { fontSize: 11, color: '#8B928C', fontWeight: '600' },
  milestoneLabelActive: { color: '#173324', fontWeight: '700' },
  milestoneLabelDone: { color: '#2F6B1E', fontWeight: '800' },

  adminActionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  dispatchBtn: { flex: 1, backgroundColor: '#173324', paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  dispatchBtnDisabled: { backgroundColor: '#9AA39C' },
  dispatchBtnText: { color: '#DDF268', fontWeight: '700', fontSize: 12 },
  cancelOrderBtn: { paddingHorizontal: 14, backgroundColor: '#FDE8E8', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  cancelOrderBtnText: { color: '#B42318', fontWeight: '700', fontSize: 12 },
  completeBtn: { marginTop: 10, backgroundColor: '#DDF268', paddingVertical: 9, borderRadius: 12, alignItems: 'center' },
  completeBtnText: { color: '#173324', fontWeight: '800', fontSize: 12 },

  emptyCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: '#EAE6DD' },
  emptyText: { color: '#7A827B', fontSize: 13 },

  previewOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 18 },
  previewCard: { backgroundColor: '#FAF8F3', borderRadius: 22, padding: 16 },
  previewLargeImg: { width: '100%', height: 210, borderRadius: 16, marginBottom: 12, backgroundColor: '#E7EEDB' },
  previewPlaceholder: { width: '100%', height: 170, borderRadius: 16, marginBottom: 12, backgroundColor: '#E7EEDB', alignItems: 'center', justifyContent: 'center' },
  previewPlaceholderText: { marginTop: 6, fontSize: 13, fontWeight: '700', color: '#173324' },
  previewHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 10 },
  previewTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: '#173324' },

  infoTable: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingHorizontal: 12, borderWidth: 1, borderColor: '#EAE6DD' },
  infoRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F1EEE7' },
  infoRowLast: { borderBottomWidth: 0 },
  infoKey: { fontSize: 11, fontWeight: '700', color: '#7A827B' },
  infoVal: { fontSize: 13, color: '#173324', marginTop: 2 },
  infoValBold: { fontSize: 14, fontWeight: '800', color: '#173324', marginTop: 2 },

  previewCloseBtn: { marginTop: 12, backgroundColor: '#173324', paddingVertical: 11, borderRadius: 14, alignItems: 'center' },
  previewCloseText: { color: '#DDF268', fontWeight: '800', fontSize: 14 },

  cancelModalCard: { backgroundColor: '#FAF8F3', borderRadius: 22, padding: 18 },
  cancelModalTitle: { fontSize: 18, fontWeight: '800', color: '#173324' },
  cancelModalSub: { fontSize: 12, color: '#636B65', marginTop: 4, marginBottom: 12 },
  templateList: { gap: 8, marginBottom: 12 },
  templateChip: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#E6E1D6' },
  templateChipActive: { backgroundColor: '#E7EEDB', borderColor: '#173324' },
  templateText: { fontSize: 12, color: '#173324' },
  templateTextActive: { fontWeight: '700' },
  labelSmall: { fontSize: 12, fontWeight: '700', color: '#173324', marginBottom: 6 },
  cancelInput: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: '#E6E1D6', padding: 10, minHeight: 68, fontSize: 13, color: '#173324', textAlignVertical: 'top', marginBottom: 14 },
  cancelModalActions: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1, paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  modalBtnSecondary: { backgroundColor: '#EAE6DD' },
  modalBtnSecondaryText: { color: '#173324', fontWeight: '700', fontSize: 13 },
  modalBtnDanger: { backgroundColor: '#B42318' },
  modalBtnDangerText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },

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