import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { DrinkItem, DrinkOptionsSelection } from './DrinkCard';

export interface DeliveryInfo {
  recipientName: string;
  phone: string;
  address: string;
  note?: string;
}

interface OrderCheckoutModalProps {
  visible: boolean;
  drink: DrinkItem | null;
  qty: number;
  options?: DrinkOptionsSelection;
  defaultInfo?: Partial<DeliveryInfo>;
  submitting?: boolean;
  onClose: () => void;
  onConfirmOrder: (info: DeliveryInfo) => void;
}

const STORAGE_KEY_DELIVERY = '@matmo_last_delivery_info';

export default function OrderCheckoutModal({
  visible,
  drink,
  qty,
  options,
  defaultInfo,
  submitting = false,
  onClose,
  onConfirmOrder,
}: OrderCheckoutModalProps) {
  const [recipientName, setRecipientName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    let mounted = true;
    const loadSaved = async () => {
      let saved: Partial<DeliveryInfo> | null = null;
      try {
        const AsyncStorage = require('@react-native-async-storage/async-storage').default;
        const raw = await AsyncStorage.getItem(STORAGE_KEY_DELIVERY);
        if (raw) saved = JSON.parse(raw);
      } catch {
        // Bỏ qua nếu chưa dùng AsyncStorage
      }

      if (!mounted) return;
      const nextName = defaultInfo?.recipientName || saved?.recipientName || '';
      const nextPhone = saved?.phone || defaultInfo?.phone || '';
      // Ưu tiên địa chỉ vừa cập nhật từ Tài khoản (defaultInfo.address), nếu không có mới lấy saved.address
      const nextAddress = defaultInfo?.address || saved?.address || '';

      setRecipientName(nextName);
      setPhone(nextPhone);
      setAddress(nextAddress);
    };

    if (visible) {
      loadSaved();
    }
    return () => {
      mounted = false;
    };
  }, [visible, defaultInfo?.recipientName, defaultInfo?.phone, defaultInfo?.address]);

  if (!drink) return null;

  const quantity = Math.max(1, Number(qty) || 1);
  const unitPrice = options?.unitPrice ?? Number(drink.price || 0);
  const totalPrice = options?.totalPrice ?? unitPrice * quantity;
  const formatPrice = (v: number) => `${Number(v || 0).toLocaleString('vi-VN')}đ`;

  const handleSubmit = async () => {
    const cleanName = recipientName.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();

    if (!cleanName) {
      Alert.alert('Thiếu tên người nhận', 'Vui lòng nhập tên người nhận đồ uống.');
      return;
    }
    if (!cleanPhone || cleanPhone.length < 8) {
      Alert.alert('Thiếu số điện thoại', 'Vui lòng nhập số điện thoại hợp lệ để giao nước.');
      return;
    }
    if (!cleanAddress) {
      Alert.alert('Thiếu địa chỉ', 'Vui lòng nhập đầy đủ địa chỉ nhận đồ uống.');
      return;
    }

    const info: DeliveryInfo = {
      recipientName: cleanName,
      phone: cleanPhone,
      address: cleanAddress,
      note: note.trim(),
    };

    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(
        STORAGE_KEY_DELIVERY,
        JSON.stringify({
          recipientName: info.recipientName,
          phone: info.phone,
          address: info.address,
        })
      );
    } catch {
      // Bỏ qua nếu chưa dùng AsyncStorage
    }

    onConfirmOrder(info);
  };

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={styles.sheet}>
          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <Text style={styles.title}>Thông tin giao hàng</Text>
            <Text style={styles.subtitle}>
              Điền đầy đủ tên người nhận, SĐT và địa chỉ. Địa chỉ từ Tài khoản sẽ tự hiện sẵn và bạn vẫn sửa được khi đổi chỗ.
            </Text>

            <View style={styles.summaryBox}>
              <Text style={styles.drinkName}>
                {quantity} × {drink.name}
              </Text>
              {options ? (
                <Text style={styles.optText}>
                  {options.size} · {options.sweetness} · {options.ice}
                  {options.toppings.length ? ` · +${options.toppings.join(', ')}` : ''}
                </Text>
              ) : null}
              <Text style={styles.totalText}>Tổng cộng: {formatPrice(totalPrice)}</Text>
            </View>

            <Text style={styles.label}>Tên người nhận *</Text>
            <TextInput
              style={styles.input}
              placeholder="VD: Nguyễn Văn A"
              placeholderTextColor="#8B928C"
              value={recipientName}
              onChangeText={setRecipientName}
            />

            <Text style={styles.label}>Số điện thoại *</Text>
            <TextInput
              style={styles.input}
              placeholder="VD: 0901234567"
              placeholderTextColor="#8B928C"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />

            <Text style={styles.label}>Địa chỉ giao hàng * (có thể sửa khi đổi chỗ)</Text>
            <TextInput
              style={[styles.input, styles.addressInput]}
              placeholder="Số nhà, đường, phường/xã, quận/huyện..."
              placeholderTextColor="#8B928C"
              value={address}
              onChangeText={setAddress}
              multiline
            />

            <Text style={styles.label}>Ghi chú thêm (tùy chọn)</Text>
            <TextInput
              style={styles.input}
              placeholder="VD: Gọi trước khi giao, gửi bảo vệ..."
              placeholderTextColor="#8B928C"
              value={note}
              onChangeText={setNote}
            />
          </ScrollView>

          <View style={styles.actions}>
            <TouchableOpacity style={[styles.btn, styles.cancelBtn]} onPress={onClose}>
              <Text style={styles.cancelText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, styles.confirmBtn]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              <Text style={styles.confirmText}>
                {submitting ? 'Đang đặt...' : 'Xác nhận đặt đơn'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FAF8F3',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: '90%',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#173324',
  },
  subtitle: {
    fontSize: 12,
    color: '#636B65',
    marginTop: 4,
    marginBottom: 12,
    lineHeight: 17,
  },
  summaryBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EAE6DD',
    marginBottom: 14,
  },
  drinkName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#173324',
  },
  optText: {
    fontSize: 12,
    color: '#5C645E',
    marginTop: 4,
  },
  totalText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#173324',
    marginTop: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#173324',
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0DBD0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#173324',
    marginBottom: 12,
  },
  addressInput: {
    minHeight: 62,
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EAE6DD',
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: '#EAE6DD',
  },
  cancelText: {
    color: '#173324',
    fontWeight: '700',
  },
  confirmBtn: {
    backgroundColor: '#173324',
  },
  confirmText: {
    color: '#DDF268',
    fontWeight: '800',
  },
});