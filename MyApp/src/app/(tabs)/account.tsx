import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../contexts/AuthContext';

import { API_BASE_URL } from '../../constants/api';

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const auth = useAuth() as any;
  const user = auth?.user;
  const logout = auth?.logout;
  const updateAddress = auth?.updateAddress;
  const setAuthUser = auth?.setUser || auth?.setToken;

  const isLoggedIn = Boolean(user?.token || user?._id || user?.id || user?.email);
  const displayName =
    user?.name || user?.user?.name || user?.fullName || (isLoggedIn ? 'Thành viên Mát Mơ' : 'Bạn');
  const displaySub = user?.email || user?.user?.email || user?.phone || '';

  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [address, setAddress] = useState(user?.address || '');
  const [draftAddress, setDraftAddress] = useState('');
  const [addressModal, setAddressModal] = useState(false);
  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    if (typeof user?.address === 'string') {
      setAddress(user.address);
    }
  }, [user?.address]);

  const handleTakeCamera = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Thiếu quyền', 'Vui lòng cấp quyền mở camera để chụp ảnh.');
        return;
      }

      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!res.canceled && res.assets?.[0]?.uri) {
        setAvatarUri(res.assets[0].uri);
      }
    } catch {
      Alert.alert('Lỗi', 'Không mở được camera trên thiết bị này.');
    }
  };

  const handlePickLibrary = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Thiếu quyền', 'Vui lòng cấp quyền truy cập thư viện ảnh.');
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!res.canceled && res.assets?.[0]?.uri) {
        setAvatarUri(res.assets[0].uri);
      }
    } catch {
      Alert.alert('Lỗi', 'Không mở được thư viện ảnh trên thiết bị này.');
    }
  };

  const handleOpenAvatarMenu = () => {
    if (!isLoggedIn) {
      setAuthModalMode('login');
      return;
    }

    const actions: any[] = [
      { text: 'Chụp ảnh', onPress: handleTakeCamera },
      { text: 'Chọn từ thư viện', onPress: handlePickLibrary },
    ];

    if (avatarUri) {
      actions.push({
        text: 'Dùng avatar mặc định',
        style: 'destructive',
        onPress: () => setAvatarUri(null),
      });
    }

    actions.push({ text: 'Hủy', style: 'cancel' });

    Alert.alert('Đổi ảnh đại diện', 'Chọn cách lấy ảnh cho tài khoản:', actions);
  };

  const handleSubmitAuth = async () => {
    const cleanEmail = authEmail.trim();
    const cleanPass = authPassword.trim();
    if (!cleanEmail || !cleanPass) {
      Alert.alert('Thiếu thông tin', 'Vui lòng nhập email/tài khoản và mật khẩu.');
      return;
    }

    try {
      setAuthSubmitting(true);
      const endpoint = authModalMode === 'register' ? '/auth/register' : '/auth/login';
      const payload =
        authModalMode === 'register'
          ? { name: authName.trim() || 'Thành viên Mát Mơ', email: cleanEmail, password: cleanPass }
          : { email: cleanEmail, password: cleanPass };

      if (typeof auth?.login === 'function' && authModalMode === 'login') {
        await auth.login(cleanEmail, cleanPass);
        setAuthModalMode(null);
        setAuthPassword('');
        return;
      }

      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        Alert.alert('Không thành công', data.message || 'Kiểm tra lại thông tin đăng nhập.');
        return;
      }

      if (typeof setAuthUser === 'function') {
        setAuthUser(data?.user ? { ...data.user, token: data.token } : data);
      }

      setAuthModalMode(null);
      setAuthPassword('');
    } catch {
      Alert.alert('Lỗi kết nối', 'Không kết nối được tới server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSaveAddress = () => {
    const cleaned = draftAddress.trim();
    setAddress(cleaned);
    if (typeof updateAddress === 'function') {
      updateAddress(cleaned);
    }
    setAddressModal(false);
  };

  const handleLogoutSafe = async () => {
    try {
      if (typeof logout === 'function') {
        await logout();
      }
    } catch {
      // Giữ an toàn, không để văng route
    }
  };

  const renderAvatar = (size: number, showEdit: boolean) => {
    const radius = size / 2;
    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handleOpenAvatarMenu}
        style={{ position: 'relative', width: size, height: size }}
      >
        {avatarUri ? (
          <Image
            source={{ uri: avatarUri }}
            style={{
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: '#E7EEDB',
            }}
          />
        ) : (
          <View
            style={{
              width: size,
              height: size,
              borderRadius: radius,
              backgroundColor: '#DDF268',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="person-outline" size={Math.round(size * 0.5)} color="#173324" />
          </View>
        )}

        {showEdit ? (
          <View style={styles.cameraBadge}>
            <Ionicons name="camera" size={11} color="#FFFFFF" />
          </View>
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
  showsVerticalScrollIndicator={false}
  contentContainerStyle={{
    paddingHorizontal: 18,
    paddingTop: Math.max(insets.top + 14, 30),
    paddingBottom: 28,
  }}
>
        <Text style={styles.kicker}>MÁT MƠ / GÓC CỦA BẠN</Text>
        <Text style={styles.heading}>Tài khoản</Text>
        <Text style={styles.subHeading}>Một góc nhỏ dành riêng cho bạn.</Text>

        {!isLoggedIn ? (
          <View style={styles.clubCard}>
            <View style={styles.clubTop}>
              <Text style={styles.clubTag}>MÁT MƠ CLUB</Text>
              {renderAvatar(36, false)}
            </View>
            <Text style={styles.clubGreeting}>Chào bạn!</Text>
            <Text style={styles.clubDesc}>
              Đăng nhập để xem lại đơn, lưu địa chỉ và đặt món nhanh hơn.
            </Text>
            <View style={styles.authRow}>
              <TouchableOpacity
                style={styles.loginBtn}
                onPress={() => setAuthModalMode('login')}
              >
                <Text style={styles.loginBtnText}>Đăng nhập</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.registerBtn}
                onPress={() => setAuthModalMode('register')}
              >
                <Text style={styles.registerBtnText}>Đăng ký</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.profileCard}>
            {renderAvatar(60, true)}
            <View style={{ flex: 1 }}>
              <Text style={styles.profileName} numberOfLines={1}>
                {displayName}
              </Text>
              {displaySub ? (
                <Text style={styles.profileSub} numberOfLines={1}>
                  {displaySub}
                </Text>
              ) : null}
              <TouchableOpacity onPress={handleOpenAvatarMenu}>
                <Text style={styles.changeAvatarText}>Chụp ảnh / Chọn từ thư viện</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <Text style={styles.sectionLabel}>THÔNG TIN &amp; HỖ TRỢ</Text>
        <View style={styles.menuBox}>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              setDraftAddress(address);
              setAddressModal(true);
            }}
          >
            <View style={styles.iconBox}>
              <Ionicons name="location-outline" size={18} color="#173324" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Địa chỉ giao hàng</Text>
              <Text style={styles.menuSub} numberOfLines={1}>
                {address || 'Lưu nơi nhận đồ uống'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#7A827B" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={() =>
              setInfoModal({
                title: 'Trợ giúp',
                body: 'Kiểm tra trạng thái đơn đang làm, đang giao hoặc lời nhắn hủy đơn tại tab Đơn hàng.',
              })
            }
          >
            <View style={styles.iconBox}>
              <Ionicons name="help-circle-outline" size={18} color="#173324" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Trợ giúp</Text>
              <Text style={styles.menuSub}>Câu hỏi về đơn và giao hàng</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#7A827B" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.menuItem, styles.menuLast]}
            onPress={() =>
              setInfoModal({
                title: 'Chính sách bảo mật',
                body: 'Mát Mơ chỉ sử dụng thông tin người nhận và địa chỉ để giao đồ uống và quản lý đơn hàng.',
              })
            }
          >
            <View style={styles.iconBox}>
              <Ionicons name="shield-checkmark-outline" size={18} color="#173324" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Chính sách bảo mật</Text>
              <Text style={styles.menuSub}>Tìm hiểu cách Mát Mơ dùng dữ liệu</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#7A827B" />
          </TouchableOpacity>
        </View>

        {isLoggedIn && typeof logout === 'function' ? (
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogoutSafe}>
            <Text style={styles.logoutText}>Đăng xuất</Text>
          </TouchableOpacity>
        ) : null}

        <View style={styles.footerRow}>
          <Ionicons name="cafe-outline" size={14} color="#7A827B" />
          <Text style={styles.footerText}>Mát Mơ · Phiên bản 1.0</Text>
        </View>
      </ScrollView>

      {/* MODAL ĐĂNG NHẬP / ĐĂNG KÝ NGAY TẠI CHỖ */}
      <Modal
        animationType="fade"
        transparent
        visible={Boolean(authModalMode)}
        onRequestClose={() => setAuthModalMode(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {authModalMode === 'register' ? 'Đăng ký Mát Mơ Club' : 'Đăng nhập Mát Mơ Club'}
            </Text>

            {authModalMode === 'register' ? (
              <TextInput
                style={styles.input}
                placeholder="Tên của bạn"
                placeholderTextColor="#8B928C"
                value={authName}
                onChangeText={setAuthName}
              />
            ) : null}

            <TextInput
              style={styles.input}
              placeholder="Email hoặc tên đăng nhập"
              placeholderTextColor="#8B928C"
              value={authEmail}
              onChangeText={setAuthEmail}
              autoCapitalize="none"
            />

            <TextInput
              style={styles.input}
              placeholder="Mật khẩu"
              placeholderTextColor="#8B928C"
              value={authPassword}
              onChangeText={setAuthPassword}
              secureTextEntry
            />

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setAuthModalMode(null)}
              >
                <Text style={styles.cancelText}>Đóng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveBtn}
                onPress={handleSubmitAuth}
                disabled={authSubmitting}
              >
                {authSubmitting ? (
                  <ActivityIndicator size="small" color="#DDF268" />
                ) : (
                  <Text style={styles.saveText}>
                    {authModalMode === 'register' ? 'Đăng ký' : 'Đăng nhập'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL ĐỊA CHỈ */}
      <Modal
        animationType="fade"
        transparent
        visible={addressModal}
        onRequestClose={() => setAddressModal(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Địa chỉ giao hàng</Text>
            <TextInput
              style={styles.input}
              placeholder="Nhập địa chỉ nhận đồ uống..."
              placeholderTextColor="#8B928C"
              value={draftAddress}
              onChangeText={setDraftAddress}
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setAddressModal(false)}>
                <Text style={styles.cancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAddress}>
                <Text style={styles.saveText}>Lưu</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL THÔNG TIN */}
      <Modal
        animationType="fade"
        transparent
        visible={Boolean(infoModal)}
        onRequestClose={() => setInfoModal(null)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{infoModal?.title}</Text>
            <Text style={styles.modalBody}>{infoModal?.body}</Text>
            <TouchableOpacity style={styles.saveBtn} onPress={() => setInfoModal(null)}>
              <Text style={styles.saveText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F3' },
  scroll: { paddingHorizontal: 18, paddingBottom: 28 },
  kicker: { fontSize: 11, fontWeight: '700', color: '#7A827B', letterSpacing: 0.6 },
  heading: { fontSize: 28, fontWeight: '800', color: '#173324', marginTop: 2 },
  subHeading: { fontSize: 13, color: '#636B65', marginTop: 2, marginBottom: 16 },
  clubCard: { backgroundColor: '#173324', borderRadius: 22, padding: 18, marginBottom: 20 },
  clubTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  clubTag: { fontSize: 11, fontWeight: '700', color: '#DDF268', letterSpacing: 0.8 },
  clubGreeting: { fontSize: 26, fontWeight: '800', color: '#FFFFFF', marginBottom: 8 },
  clubDesc: { fontSize: 13, lineHeight: 19, color: '#D8E2DC', marginBottom: 18 },
  authRow: { flexDirection: 'row', gap: 10 },
  loginBtn: { flex: 1, backgroundColor: '#DDF268', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  loginBtnText: { color: '#173324', fontWeight: '800', fontSize: 14 },
  registerBtn: { flex: 1, backgroundColor: '#FFFFFF', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  registerBtnText: { color: '#173324', fontWeight: '800', fontSize: 14 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EAE6DD',
    marginBottom: 20,
  },
  profileName: { fontSize: 16, fontWeight: '800', color: '#173324' },
  profileSub: { fontSize: 12, color: '#636B65', marginTop: 2 },
  changeAvatarText: { fontSize: 12, fontWeight: '700', color: '#2F6B1E', marginTop: 4 },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#173324',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  sectionLabel: { fontSize: 11, fontWeight: '700', color: '#7A827B', letterSpacing: 0.6, marginBottom: 10 },
  menuBox: { backgroundColor: '#FFFFFF', borderRadius: 20, borderWidth: 1, borderColor: '#EAE6DD', overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12, borderBottomWidth: 1, borderBottomColor: '#F1EEE7' },
  menuLast: { borderBottomWidth: 0 },
  iconBox: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#F3F1EB', alignItems: 'center', justifyContent: 'center' },
  menuTitle: { fontSize: 14, fontWeight: '700', color: '#173324' },
  menuSub: { fontSize: 12, color: '#7A827B', marginTop: 1 },
  logoutBtn: { marginTop: 14, backgroundColor: '#FDE8E8', paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  logoutText: { color: '#B42318', fontWeight: '800', fontSize: 13 },
  footerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 22 },
  footerText: { fontSize: 12, color: '#7A827B' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 18 },
  modalCard: { backgroundColor: '#FAF8F3', borderRadius: 20, padding: 16 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#173324', marginBottom: 10 },
  modalBody: { fontSize: 13, lineHeight: 19, color: '#5C645E', marginBottom: 14 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E0DBD0', borderRadius: 12, padding: 10, fontSize: 13, color: '#173324', marginBottom: 12 },
  modalBtnRow: { flexDirection: 'row', gap: 10 },
  cancelBtn: { flex: 1, backgroundColor: '#EAE6DD', paddingVertical: 11, borderRadius: 12, alignItems: 'center' },
  cancelText: { color: '#173324', fontWeight: '700' },
  saveBtn: { backgroundColor: '#173324', paddingVertical: 11, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', flex: 1 },
  saveText: { color: '#DDF268', fontWeight: '800' },
});