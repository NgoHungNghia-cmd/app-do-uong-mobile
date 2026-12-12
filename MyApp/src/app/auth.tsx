import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, SafeAreaView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '../contexts/AuthContext';

export default function AuthScreen() {
  const router = useRouter();
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    try {
      setLoading(true);
      if (isRegister) {
        await register(name, email, password);
        Alert.alert('Thành công', 'Đã đăng ký tài khoản');
      } else {
        await login(email, password);
        Alert.alert('Thành công', 'Đã đăng nhập');
      }
      router.replace('/(tabs)' as any);
    } catch (err: any) {
      Alert.alert('Lỗi', err.message);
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
});