import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from 'expo-router';
import * as Speech from 'expo-speech';
import { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, ScreenHeader, SyllableChips } from '@/components';
import {
  clearHistory,
  deleteHistoryItem,
  getHistory,
  toggleStarHistoryItem,
  type HistoryItem,
} from '@/services/history';
import { theme } from '@/theme';

type FilterTab = 'all' | 'starred';

function formatDate(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  return parsed.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

export default function HistoryScreen() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null);
  const [copiedModal, setCopiedModal] = useState(false);

  const loadItems = useCallback(async () => {
    const saved = await getHistory();
    setItems(saved);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [loadItems]),
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      if (filter === 'starred' && !item.starred) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        item.corrected.toLowerCase().includes(query) ||
        item.input.toLowerCase().includes(query)
      );
    });
  }, [items, filter, searchQuery]);

  const starredCount = useMemo(() => items.filter((item) => item.starred).length, [items]);

  const handleToggleStar = async (id: string) => {
    const updated = await toggleStarHistoryItem(id);
    setItems(updated);

    setSelectedItem((current) => {
      if (!current || current.id !== id) {
        return current;
      }
      return updated.find((entry) => entry.id === id) ?? null;
    });
  };

  const handleDelete = async (id: string) => {
    const updated = await deleteHistoryItem(id);
    setItems(updated);
    if (selectedItem?.id === id) {
      setSelectedItem(null);
    }
  };

  const confirmClearAll = () => {
    if (items.length === 0) {
      return;
    }

    const executeClear = async () => {
      await clearHistory();
      setItems([]);
      setSelectedItem(null);
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Clear all saved spelling history?')) {
        executeClear();
      }
      return;
    }

    Alert.alert(
      'Clear history',
      'Remove all saved words from your history? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear all', style: 'destructive', onPress: executeClear },
      ],
    );
  };

  const handleCopyWord = async (word: string) => {
    await Clipboard.setStringAsync(word);
    setCopiedModal(true);
    setTimeout(() => setCopiedModal(false), 1800);
  };

  const handleSpeakWord = (word: string) => {
    Speech.stop();
    Speech.speak(word, { language: 'en-US', rate: 0.9 });
  };

  const closeModal = () => {
    Speech.stop();
    setCopiedModal(false);
    setSelectedItem(null);
  };

  const renderRightActions = (id: string) => (
    <Pressable
      accessibilityLabel="Delete word"
      accessibilityRole="button"
      onPress={() => handleDelete(id)}
      style={styles.swipeDeleteAction}>
      <Ionicons name="trash-outline" size={20} color={theme.colors.text} />
      <Text style={styles.swipeDeleteText}>Delete</Text>
    </Pressable>
  );

  const renderItem = ({ item }: { item: HistoryItem }) => {
    const showCorrectionArrow =
      item.input.trim().toLowerCase() !== item.corrected.trim().toLowerCase();

    return (
      <ReanimatedSwipeable
        overshootRight={false}
        renderRightActions={() => renderRightActions(item.id)}>
        <Card padded={false} style={styles.itemCard}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Open ${item.corrected}`}
            onPress={() => setSelectedItem(item)}
            style={styles.itemRow}>
            <View style={styles.itemTextGroup}>
              <View style={styles.itemTopRow}>
                <Text style={styles.itemWord} numberOfLines={1}>
                  {item.corrected}
                </Text>
                {item.wasCorrect ? (
                  <Ionicons name="checkmark-circle" size={16} color={theme.colors.lime} />
                ) : null}
              </View>

              <Text style={styles.itemSyllables} numberOfLines={1}>
                {item.syllables.join(' · ')}
              </Text>

              <View style={styles.itemMetaRow}>
                {showCorrectionArrow ? (
                  <Text style={styles.itemInputHint} numberOfLines={1}>
                    from "{item.input}"
                  </Text>
                ) : null}
                <Text style={styles.itemDate}>{formatDate(item.date)}</Text>
              </View>
            </View>

            <View style={styles.itemActions}>
              <Pressable
                accessibilityLabel={
                  item.starred ? 'Remove from My Words' : 'Add to My Words'
                }
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => handleToggleStar(item.id)}
                style={[styles.circleIconBtn, item.starred && styles.starBtnActive]}>
                <Ionicons
                  name={item.starred ? 'star' : 'star-outline'}
                  size={18}
                  color={item.starred ? theme.colors.textOnLight : theme.colors.muted}
                />
              </Pressable>

              <Pressable
                accessibilityLabel={`Delete ${item.corrected}`}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => handleDelete(item.id)}
                style={styles.circleIconBtn}>
                <Ionicons name="trash-outline" size={17} color={theme.colors.muted} />
              </Pressable>
            </View>
          </Pressable>
        </Card>
      </ReanimatedSwipeable>
    );
  };

  const renderEmpty = () => {
    const isFiltered = searchQuery.trim().length > 0;
    const isMyWords = filter === 'starred';

    let title = 'No history yet';
    let message = 'Words you check on the Home tab will appear here automatically.';
    let icon: keyof typeof Ionicons.glyphMap = 'time-outline';

    if (isFiltered) {
      title = 'No matching words';
      message = `Nothing matches "${searchQuery.trim()}".`;
      icon = 'search-outline';
    } else if (isMyWords) {
      title = 'No starred words';
      message = 'Tap the star icon on any word to save it in My Words.';
      icon = 'star-outline';
    }

    return (
      <Card style={styles.emptyCard}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name={icon} size={26} color={theme.colors.textOnLight} />
        </View>
        <Text style={styles.emptyTitle}>{title}</Text>
        <Text style={styles.emptyText}>{message}</Text>
      </Card>
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={renderEmpty}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <ScreenHeader
              title="History"
              subtitle="Words you have practiced"
              style={styles.screenHeader}
              rightElement={
                items.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear all history"
                    onPress={confirmClearAll}
                    style={styles.clearAllCircle}>
                    <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
                  </Pressable>
                ) : null
              }
            />

            <View style={styles.statsRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setFilter('all')}
                style={[styles.statCard, styles.statCardLime]}>
                <View style={styles.statTopRow}>
                  <Text style={styles.statLabelDark}>All Words</Text>
                  <View style={styles.statArrowDark}>
                    <Ionicons
                      name="arrow-forward"
                      size={14}
                      color={theme.colors.lime}
                    />
                  </View>
                </View>
                <Text style={styles.statValueDark}>{items.length}</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => setFilter('starred')}
                style={[styles.statCard, styles.statCardWhite]}>
                <View style={styles.statTopRow}>
                  <Text style={styles.statLabelDark}>My Words</Text>
                  <View style={styles.statArrowWhite}>
                    <Ionicons
                      name="star"
                      size={14}
                      color={theme.colors.textOnLight}
                    />
                  </View>
                </View>
                <Text style={styles.statValueDark}>{starredCount}</Text>
              </Pressable>
            </View>

            <View style={styles.segmentedControl}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === 'all' }}
                onPress={() => setFilter('all')}
                style={[styles.segment, filter === 'all' && styles.segmentActive]}>
                <Text style={[styles.segmentText, filter === 'all' && styles.segmentTextActive]}>
                  All
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === 'starred' }}
                onPress={() => setFilter('starred')}
                style={[styles.segment, filter === 'starred' && styles.segmentActive]}>
                <Text
                  style={[
                    styles.segmentText,
                    filter === 'starred' && styles.segmentTextActive,
                  ]}>
                  My Words
                </Text>
              </Pressable>
            </View>

            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={theme.colors.muted} />
              <TextInput
                accessibilityLabel="Search history"
                autoCapitalize="none"
                autoCorrect={false}
                onChangeText={setSearchQuery}
                placeholder="Search words..."
                placeholderTextColor={theme.colors.muted}
                style={styles.searchInput}
                value={searchQuery}
              />
              {searchQuery.length > 0 ? (
                <Pressable
                  accessibilityLabel="Clear search"
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color={theme.colors.muted} />
                </Pressable>
              ) : null}
            </View>
          </View>
        }
      />

      <Modal
        animationType="slide"
        onRequestClose={closeModal}
        transparent
        visible={selectedItem !== null}>
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismissArea} onPress={closeModal} />
          {selectedItem ? (
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Word details</Text>
                <View style={styles.modalHeaderActions}>
                  <Pressable
                    accessibilityLabel={
                      selectedItem.starred ? 'Remove from My Words' : 'Add to My Words'
                    }
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => handleToggleStar(selectedItem.id)}
                    style={[
                      styles.modalCircleBtn,
                      selectedItem.starred && styles.starBtnActive,
                    ]}>
                    <Ionicons
                      name={selectedItem.starred ? 'star' : 'star-outline'}
                      size={20}
                      color={selectedItem.starred ? theme.colors.textOnLight : theme.colors.text}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Close details"
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={closeModal}
                    style={styles.modalCircleBtn}>
                    <Ionicons name="close" size={22} color={theme.colors.text} />
                  </Pressable>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <Card variant="lime" style={styles.modalHero}>
                  {selectedItem.wasCorrect ? (
                    <View style={styles.correctBadge}>
                      <Ionicons name="checkmark-circle" size={15} color={theme.colors.success} />
                      <Text style={styles.correctBadgeText}>Correct spelling</Text>
                    </View>
                  ) : (
                    <Text style={styles.typedFromText}>You typed: {selectedItem.input}</Text>
                  )}

                  <Text style={styles.modalWord} selectable>
                    {selectedItem.corrected}
                  </Text>

                  <SyllableChips
                    syllables={selectedItem.syllables}
                    showDots
                    tone="onLime"
                    style={styles.modalChips}
                  />

                  <View style={styles.modalActions}>
                    <Button
                      title={copiedModal ? 'Copied' : 'Copy'}
                      variant="white"
                      onPress={() => handleCopyWord(selectedItem.corrected)}
                      leftIcon={
                        <Ionicons
                          name={copiedModal ? 'checkmark-outline' : 'copy-outline'}
                          size={18}
                          color={copiedModal ? theme.colors.success : theme.colors.textOnLight}
                        />
                      }
                      style={styles.flexButton}
                    />
                    <Button
                      title="Speak"
                      variant="dark"
                      onPress={() => handleSpeakWord(selectedItem.corrected)}
                      leftIcon={
                        <Ionicons
                          name="volume-medium-outline"
                          size={18}
                          color={theme.colors.lime}
                        />
                      }
                      style={styles.flexButton}
                    />
                  </View>
                </Card>

                <View style={styles.modalDetails}>
                  <View style={styles.detailCard}>
                    <Text style={styles.detailLabel}>Meaning</Text>
                    <Text style={styles.detailText}>{selectedItem.meaning}</Text>
                  </View>

                  <View style={styles.detailCard}>
                    <Text style={styles.detailLabel}>Example</Text>
                    <Text style={styles.detailExample}>"{selectedItem.example}"</Text>
                  </View>

                  <View style={styles.detailCard}>
                    <Text style={styles.detailLabelLime}>Memory tip</Text>
                    <Text style={styles.detailText}>{selectedItem.tip}</Text>
                  </View>
                </View>
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContent: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  headerBlock: {
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  screenHeader: {
    marginBottom: 0,
  },
  clearAllCircle: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  statCard: {
    flex: 1,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    minHeight: 108,
    justifyContent: 'space-between',
  },
  statCardLime: {
    backgroundColor: theme.colors.lime,
  },
  statCardWhite: {
    backgroundColor: theme.colors.white,
  },
  statTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statLabelDark: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.textOnLight,
  },
  statArrowDark: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statArrowWhite: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValueDark: {
    fontFamily: theme.fonts.bold,
    fontSize: 32,
    lineHeight: 36,
    color: theme.colors.textOnLight,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xs,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.pill,
  },
  segmentActive: {
    backgroundColor: theme.colors.white,
  },
  segmentText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: theme.colors.muted,
  },
  segmentTextActive: {
    color: theme.colors.textOnLight,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.lg,
    minHeight: 48,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    color: theme.colors.text,
    paddingVertical: theme.spacing.sm,
  },
  separator: {
    height: theme.spacing.sm,
  },
  itemCard: {
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.lg,
  },
  itemTextGroup: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  itemWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: theme.colors.text,
  },
  itemSyllables: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.lime,
    marginTop: 2,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  itemInputHint: {
    ...theme.typography.caption,
  },
  itemDate: {
    ...theme.typography.caption,
  },
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  circleIconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceElevated,
  },
  starBtnActive: {
    backgroundColor: theme.colors.lime,
  },
  swipeDeleteAction: {
    backgroundColor: theme.colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 82,
    borderRadius: theme.radius.xl,
    marginLeft: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  swipeDeleteText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.text,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.xl,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    ...theme.typography.subheading,
    fontFamily: theme.fonts.semiBold,
    marginBottom: theme.spacing.xs,
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.muted,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalDismissArea: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: theme.colors.background,
    borderTopLeftRadius: theme.radius.xl,
    borderTopRightRadius: theme.radius.xl,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    maxHeight: '85%',
    ...theme.shadows.tabBar,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  modalTitle: {
    ...theme.typography.subheading,
    fontFamily: theme.fonts.bold,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  modalCircleBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceElevated,
  },
  modalHero: {
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  correctBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.white,
    marginBottom: theme.spacing.sm,
  },
  correctBadgeText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.success,
  },
  typedFromText: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    color: theme.colors.mutedOnLight,
    marginBottom: theme.spacing.xs,
  },
  modalWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    color: theme.colors.textOnLight,
    marginBottom: theme.spacing.md,
  },
  modalChips: {
    marginBottom: theme.spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  flexButton: {
    flex: 1,
  },
  modalDetails: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.lg,
  },
  detailCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
  },
  detailLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.muted,
    marginBottom: theme.spacing.xs,
  },
  detailLabelLime: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.lime,
    marginBottom: theme.spacing.xs,
  },
  detailText: {
    ...theme.typography.body,
  },
  detailExample: {
    ...theme.typography.body,
    color: theme.colors.muted,
    fontStyle: 'italic',
  },
});
