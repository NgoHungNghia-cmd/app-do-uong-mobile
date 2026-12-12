import React from 'react';
import { Tabs } from 'expo-router';
import { View, Image, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const TAB_ITEMS = [
  {
    name: 'index',
    title: 'Trang chủ',
    icon: require('./imageicon/home.png'),
  },
  {
    name: 'menu',
    title: 'Thực đơn',
    icon: require('./imageicon/menu.png'),
  },
  {
    name: 'orders',
    title: 'Đơn hàng',
    icon: require('./imageicon/orders.png'),
  },
  {
    name: 'account',
    title: 'Tài khoản',
    icon: require('./imageicon/account.png'),
  },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const bottomSpacing = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: {
          backgroundColor: '#FAF8F3',
          borderTopColor: '#EAE6DD',
          borderTopWidth: 1,
          height: 64 + bottomSpacing,
          paddingBottom: bottomSpacing,
          paddingTop: 8,
        },
      }}
    >
      {TAB_ITEMS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ focused }) => (
              <View style={styles.tabItem}>
                <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
                  <Image
                    source={tab.icon}
                    style={styles.iconImg}
                    resizeMode="contain"
                  />
                </View>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    focused ? styles.labelActive : styles.labelInactive,
                  ]}
                >
                  {tab.title}
                </Text>
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 68,
  },
  iconWrap: {
    paddingHorizontal: 18,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 3,
    backgroundColor: 'transparent',
  },
  iconWrapActive: {
    backgroundColor: '#DDF268',
  },
  iconImg: {
    width: 22,
    height: 22,
  },
  label: {
    fontSize: 11,
  },
  labelActive: {
    color: '#173324',
    fontWeight: '800',
  },
  labelInactive: {
    color: '#7A827B',
    fontWeight: '500',
  },
});