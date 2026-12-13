import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Modal,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';

type DialogState = {
  visible: boolean;
  title: string;
  message: string;
  onOk?: () => void;
};

const logTerminal = (tag: string, message: string) => {
  const time = new Date().toLocaleTimeString('vi-VN', { hour12: false });
  console.log(`[MÁT MƠ ${time}] [${tag}] ${message}`);
};

export default function AuthScreen() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [dialog, setDialog] = useState<DialogState>({ visible: false, title: '', message: '' });
  const [toastText, setToastText] = useState('');
  const toastAnim = useRef(new Animated.Value(60)).current;

  const showToast = (msg: string) => {
    setToastText(msg);
    Animated.timing(toastAnim, { toValue: 0, duration: 180, useNativeDriver: true }).start();
    setTimeout(() => {
      Animated.timing(toastAnim, { toValue: 60, duration: 180, useNativeDriver: true }).start(() =>
        setToastText('')
      );
    }, 2400);
  };

  const openDialog = (title: string, message: string, onOk?: () => void) => {
    setDialog({ visible: true, title, message, onOk });
  };

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const cleanEmail = email.trim();
      const cleanName = name.trim();
      if (isRegister) {
        await register(cleanName, cleanEmail, password);
        logTerminal('ĐĂNG KÝ', `${cleanName || cleanEmail} (${cleanEmail}) vừa đăng ký tài khoản`);
        showToast(`Đã đăng ký tài khoản ${cleanEmail}`);
        openDialog('Thành công', 'Đã đăng ký tài khoản', () => router.replace('/(tabs)' as any));
      } else {
        await login(cleanEmail, password);
        logTerminal('ĐĂNG NHẬP', `${cleanEmail} vừa đăng nhập`);
        showToast(`${cleanEmail} đã đăng nhập`);
        openDialog('Thành công', 'Đã đăng nhập', () => router.replace('/(tabs)' as any));
      }
    } catch (err: any) {
      logTerminal('LỖI AUTH', err?.message || 'Lỗi xác thực');
      openDialog('Lỗi', err?.message || 'Vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.box}>
        <Text style={styles.title}>{isRegister ? 'Đăng ký Mát Mơ' : 'Đăng nhập Mát Mơ'}</Text>
        <Text style={styles.sub}>
          {isRegister ? 'Tạo tài khoản để đặt đồ uống và theo dõi đơn.' : 'Đăng nhập để đặt mua hoặc quản lý menu.'}
        </Text>

        {isRegister && (
          <TextInput style={styles.input} placeholder="Họ và tên" value={name} onChangeText={setName} />
        )}
        <TextInput
          style={styles.input}
          placeholder="Email"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Mật khẩu"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />

        <TouchableOpacity style={styles.btn} onPress={handleSubmit} disabled={loading}>
          <Text style={styles.btnText}>{loading ? 'Đang xử lý...' : isRegister ? 'Đăng ký' : 'Đăng nhập'}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => setIsRegister(!isRegister)} style={{ marginTop: 14 }}>
          <Text style={styles.switchText}>
            {isRegister ? 'Đã có tài khoản? Đăng nhập ngay' : 'Chưa có tài khoản? Đăng ký'}
          </Text>
        </TouchableOpacity>
      </View>

      <Modal visible={dialog.visible} transparent animationType="fade">
        <View style={styles.dialogBackdrop}>
          <View style={styles.dialogBox}>
            <Text style={styles.dialogTitle}>{dialog.title}</Text>
            <Text style={styles.dialogMsg}>{dialog.message}</Text>
            <TouchableOpacity
              style={styles.dialogBtn}
              onPress={() => {
                const cb = dialog.onOk;
                setDialog({ visible: false, title: '', message: '' });
                cb?.();
              }}
            >
              <Text style={styles.dialogBtnText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {toastText ? (
        <Animated.View pointerEvents="none" style={[styles.toast, { transform: [{ translateY: toastAnim }] }]}>
          <Ionicons name="sparkles-outline" size={15} color="#D8F275" />
          <Text style={styles.toastText}>{toastText}</Text>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FAF8F3', justifyContent: 'center', padding: 20 },
  box: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 22, borderWidth: 1, borderColor: '#EAE6DD' },
  title: { fontSize: 24, fontWeight: '800', color: '#173324' },
  sub: { fontSize: 13, color: '#6E7770', marginTop: 4, marginBottom: 18 },
  input: { backgroundColor: '#FAF8F3', borderWidth: 1, borderColor: '#EAE6DD', borderRadius: 14, padding: 12, marginBottom: 12, fontSize: 14 },
  btn: { backgroundColor: '#173324', padding: 14, borderRadius: 14, alignItems: 'center', marginTop: 4 },
  btnText: { color: '#DDF268', fontWeight: '700', fontSize: 15 },
  switchText: { textAlign: 'center', color: '#173324', fontWeight: '600', fontSize: 13 },
  dialogBackdrop: { flex: 1, backgroundColor: 'rgba(24,53,38,0.36)', justifyContent: 'center', padding: 24 },
  dialogBox: { backgroundColor: '#FBF9F2', borderRadius: 22, padding: 20, borderWidth: 1, borderColor: '#E7E5DA' },
  dialogTitle: { fontSize: 19, fontWeight: '800', color: '#183526', marginBottom: 6 },
  dialogMsg: { fontSize: 14, color: '#5E6B62', marginBottom: 16 },
  dialogBtn: { backgroundColor: '#D8F275', paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
  dialogBtnText: { color: '#183526', fontWeight: '800', fontSize: 14 },
  toast: { position: 'absolute', left: 16, right: 16, bottom: 24, backgroundColor: '#183526', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 8 },
  toastText: { color: '#FAF8F3', fontSize: 13, fontWeight: '600' },
});