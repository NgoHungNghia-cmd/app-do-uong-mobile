import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { BASE_URL } from '../constants/api';

export interface ReviewItem {
  _id: string;
  userId?: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

interface DrinkReviewsProps {
  drinkId?: string;
  drinkName?: string;
  apiBaseUrl?: string;
  currentUser?: { _id?: string; id?: string; name?: string; email?: string } | null;
  token?: string | null;
}

export default function DrinkReviews({
  drinkId,
  drinkName,
  apiBaseUrl = BASE_URL,
  currentUser,
  token,
}: DrinkReviewsProps) {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  const currentUserId = currentUser?._id || currentUser?.id || '';
  const isLoggedIn = Boolean(currentUser && token);

  const fetchReviews = async () => {
    if (!drinkId) return;
    setLoading(true);
    try {
      const res = await fetch(`${apiBaseUrl}/api/drinks/${drinkId}/reviews`);
      if (res.ok) {
        const data = await res.json();
        setReviews(Array.isArray(data) ? data : data.reviews || []);
      }
    } catch {
      // Giữ danh sách hiện tại nếu chưa mở route reviews ở backend
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [drinkId]);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleStartEdit = (item: ReviewItem) => {
    setEditingId(item._id);
    setRating(item.rating);
    setComment(item.comment);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setRating(5);
    setComment('');
  };

  const handleSubmit = async () => {
    if (!isLoggedIn) {
      Alert.alert('Cần đăng nhập', 'Vui lòng đăng nhập để đánh giá và bình luận.', [
        { text: 'Để sau', style: 'cancel' },
        { text: 'Đăng nhập', onPress: () => router.push('/auth') },
      ]);
      return;
    }

    const cleanComment = comment.trim();
    if (!cleanComment) {
      Alert.alert('Thiếu nội dung', 'Bạn hãy nhập nội dung bình luận trước khi gửi.');
      return;
    }

    setSubmitting(true);
    try {
      if (drinkId) {
        const url = editingId
          ? `${apiBaseUrl}/api/drinks/${drinkId}/reviews/${editingId}`
          : `${apiBaseUrl}/api/drinks/${drinkId}/reviews`;
        const method = editingId ? 'PUT' : 'POST';

        const res = await fetch(url, {
          method,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            drinkName,
            userId: currentUserId,
            userName: currentUser?.name || currentUser?.email || 'Khách hàng',
            rating,
            comment: cleanComment,
          }),
        });

        if (res.ok) {
          await fetchReviews();
          handleCancelEdit();
          return;
        }
      }

      // Fallback cập nhật ngay trên UI nếu đang test dữ liệu mẫu chưa có _id MongoDB
      if (editingId) {
        setReviews((prev) =>
          prev.map((r) => (r._id === editingId ? { ...r, rating, comment: cleanComment } : r))
        );
      } else {
        const newReview: ReviewItem = {
          _id: String(Date.now()),
          userId: currentUserId,
          userName: currentUser?.name || currentUser?.email || 'Khách hàng',
          rating,
          comment: cleanComment,
          createdAt: new Date().toISOString(),
        };
        setReviews((prev) => [newReview, ...prev]);
      }
      handleCancelEdit();
    } catch (error: any) {
      Alert.alert('Lỗi', error?.message || 'Không thể gửi đánh giá lúc này.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (count: number, interactive = false) => (
    <View style={styles.starRow}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity
          key={star}
          disabled={!interactive}
          onPress={() => setRating(star)}
          style={styles.starBtn}
        >
          <Ionicons
            name={star <= count ? 'star' : 'star-outline'}
            size={interactive ? 24 : 14}
            color={star <= count ? '#F5A623' : '#B8BEB8'}
          />
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Đánh giá & Bình luận</Text>
        <View style={styles.avgBadge}>
          <Ionicons name="star" size={14} color="#F5A623" />
          <Text style={styles.avgText}>
            {avgRating} ({reviews.length})
          </Text>
        </View>
      </View>

      {/* Khu vực viết / sửa đánh giá: CHỈ hiển thị form khi đã đăng nhập */}
      {isLoggedIn ? (
        <View style={styles.formBox}>
          <Text style={styles.formLabel}>
            {editingId ? 'Sửa đánh giá của bạn:' : 'Chấm điểm & nhận xét:'}
          </Text>
          {renderStars(rating, true)}

          <TextInput
            style={styles.input}
            placeholder="Chia sẻ cảm nhận về đồ uống..."
            placeholderTextColor="#8B928C"
            value={comment}
            onChangeText={setComment}
            multiline
          />

          <View style={styles.formActions}>
            {editingId ? (
              <TouchableOpacity style={styles.cancelBtn} onPress={handleCancelEdit}>
                <Text style={styles.cancelBtnText}>Hủy sửa</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={submitting}
            >
              <Text style={styles.submitBtnText}>
                {submitting ? 'Đang gửi...' : editingId ? 'Cập nhật' : 'Gửi đánh giá'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.guestBox}>
          <Text style={styles.guestText}>
            Đăng nhập để đánh giá 5 sao và viết/sửa bình luận của bạn.
          </Text>
          <TouchableOpacity style={styles.loginBtn} onPress={() => router.push('/auth')}>
            <Text style={styles.loginBtnText}>Đăng nhập ngay</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Danh sách đánh giá: Ai cũng xem được */}
      {loading ? (
        <ActivityIndicator color="#173324" style={{ marginVertical: 12 }} />
      ) : reviews.length === 0 ? (
        <Text style={styles.emptyText}>Chưa có đánh giá nào cho món này.</Text>
      ) : (
        reviews.map((item) => {
          const isOwner = Boolean(isLoggedIn && currentUserId && item.userId === currentUserId);
          return (
            <View key={item._id} style={styles.reviewCard}>
              <View style={styles.reviewTop}>
                <Text style={styles.reviewerName}>{item.userName}</Text>
                {renderStars(item.rating, false)}
              </View>
              <Text style={styles.reviewComment}>{item.comment}</Text>

              {isOwner ? (
                <TouchableOpacity
                  style={styles.editLink}
                  onPress={() => handleStartEdit(item)}
                >
                  <Ionicons name="create-outline" size={14} color="#173324" />
                  <Text style={styles.editLinkText}>Sửa bình luận</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#EAE6DD',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: '#173324',
  },
  avgBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EAE6DD',
    gap: 4,
  },
  avgText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#173324',
  },
  formBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#EAE6DD',
    marginBottom: 12,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#173324',
    marginBottom: 6,
  },
  starRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  starBtn: {
    paddingVertical: 2,
  },
  input: {
    marginTop: 8,
    minHeight: 60,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DDD8CE',
    backgroundColor: '#FAF8F3',
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: '#173324',
    textAlignVertical: 'top',
  },
  formActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8,
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#EAE6DD',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#173324',
  },
  submitBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#DDF268',
  },
  submitBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#173324',
  },
  guestBox: {
    backgroundColor: '#F2EFE7',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  guestText: {
    flex: 1,
    fontSize: 12,
    color: '#5C635D',
    lineHeight: 17,
  },
  loginBtn: {
    backgroundColor: '#173324',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  loginBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
    color: '#7A827B',
    textAlign: 'center',
    paddingVertical: 10,
  },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#EAE6DD',
    marginBottom: 8,
  },
  reviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  reviewerName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#173324',
  },
  reviewComment: {
    fontSize: 13,
    color: '#3A403B',
    lineHeight: 18,
  },
  editLink: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginTop: 6,
    gap: 4,
  },
  editLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#173324',
  },
});