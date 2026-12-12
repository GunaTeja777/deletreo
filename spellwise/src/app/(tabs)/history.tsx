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
      <Ionicons name="trash-outline" size={20} color={theme.colors.surface} />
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
                  <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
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
                style={styles.iconActionButton}>
                <Ionicons
                  name={item.starred ? 'star' : 'star-outline'}
                  size={21}
                  color={item.starred ? theme.colors.primary : theme.colors.muted}
                />
              </Pressable>

              <Pressable
                accessibilityLabel={`Delete ${item.corrected}`}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => handleDelete(item.id)}
                style={styles.iconActionButton}>
                <Ionicons name="trash-outline" size={19} color={theme.colors.muted} />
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
    let message = 'Words you check on the Home tab will be saved here automatically.';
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
          <Ionicons name={icon} size={28} color={theme.colors.primary} />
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
              subtitle="Review and star words you want to remember."
              style={styles.screenHeader}
              rightElement={
                items.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear all history"
                    onPress={confirmClearAll}
                    style={styles.clearAllButton}>
                    <Text style={styles.clearAllText}>Clear all</Text>
                  </Pressable>
                ) : null
              }
            />

            <View style={styles.segmentedControl}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === 'all' }}
                onPress={() => setFilter('all')}
                style={[styles.segment, filter === 'all' && styles.segmentActive]}>
                <Text style={[styles.segmentText, filter === 'all' && styles.segmentTextActive]}>
                  All ({items.length})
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
                  My Words ({starredCount})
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
                    style={styles.modalIconBtn}>
                    <Ionicons
                      name={selectedItem.starred ? 'star' : 'star-outline'}
                      size={22}
                      color={selectedItem.starred ? theme.colors.primary : theme.colors.muted}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Close details"
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={closeModal}
                    style={styles.modalIconBtn}>
                    <Ionicons name="close" size={24} color={theme.colors.text} />
                  </Pressable>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                {selectedItem.wasCorrect ? (
                  <View style={styles.correctBadge}>
                    <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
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
                  style={styles.modalChips}
                />

                <View style={styles.modalActions}>
                  <Button
                    title={copiedModal ? 'Copied' : 'Copy'}
                    variant="ghost"
                    onPress={() => handleCopyWord(selectedItem.corrected)}
                    leftIcon={
                      <Ionicons
                        name={copiedModal ? 'checkmark-outline' : 'copy-outline'}
                        size={18}
                        color={copiedModal ? theme.colors.success : theme.colors.primaryDark}
                      />
                    }
                    style={styles.flexButton}
                  />
                  <Button
                    title="Speak"
                    variant="ghost"
                    onPress={() => handleSpeakWord(selectedItem.corrected)}
                    leftIcon={
                      <Ionicons
                        name="volume-medium-outline"
                        size={18}
                        color={theme.colors.primaryDark}
                      />
                    }
                    style={styles.flexButton}
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Meaning</Text>
                  <Text style={styles.detailText}>{selectedItem.meaning}</Text>
                </View>

                <View style={styles.detailSection}>
                  <Text style={styles.detailLabel}>Example</Text>
                  <Text style={styles.detailExample}>"{selectedItem.example}"</Text>
                </View>

                <View style={styles.tipBox}>
                  <Text style={styles.tipLabel}>Memory tip</Text>
                  <Text style={styles.detailText}>{selectedItem.tip}</Text>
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
  clearAllButton: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  clearAllText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.error,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xs,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
  },
  segmentActive: {
    backgroundColor: theme.colors.primary,
  },
  segmentText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: theme.colors.muted,
  },
  segmentTextActive: {
    color: theme.colors.surface,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    color: theme.colors.text,
    paddingVertical: theme.spacing.sm,
  },
  separator: {
    height: theme.spacing.md,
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
    color: theme.colors.primary,
    marginTop: theme.spacing.xs,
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
    gap: theme.spacing.xs,
  },
  iconActionButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
  },
  swipeDeleteAction: {
    backgroundColor: theme.colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 82,
    borderRadius: theme.radius.lg,
    marginLeft: theme.spacing.sm,
    gap: theme.spacing.xs,
  },
  swipeDeleteText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.surface,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.xl,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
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
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.xl,
    maxHeight: '80%',
    ...theme.shadows.tabBar,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  modalTitle: {
    ...theme.typography.subheading,
    fontFamily: theme.fonts.semiBold,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  modalIconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
  },
  correctBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.background,
    marginBottom: theme.spacing.sm,
  },
  correctBadgeText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.success,
  },
  typedFromText: {
    ...theme.typography.caption,
    marginBottom: theme.spacing.xs,
  },
  modalWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 32,
    lineHeight: 40,
    color: theme.colors.primary,
    marginBottom: theme.spacing.md,
  },
  modalChips: {
    marginBottom: theme.spacing.xl,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  flexButton: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.xl,
  },
  detailSection: {
    marginBottom: theme.spacing.lg,
  },
  detailLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.primary,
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
  tipBox: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  tipLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.primaryDark,
    marginBottom: theme.spacing.xs,
  },
});
