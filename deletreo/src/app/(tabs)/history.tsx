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

import { Card, ScreenHeader, SyllableChips } from '@/components';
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
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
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
      if (filter === 'starred' && !item.starred) return false;
      if (!query) return true;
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
      if (!current || current.id !== id) return current;
      return updated.find((entry) => entry.id === id) ?? null;
    });
  };

  const handleDelete = async (id: string) => {
    const updated = await deleteHistoryItem(id);
    setItems(updated);
    if (selectedItem?.id === id) setSelectedItem(null);
  };

  const confirmClearAll = () => {
    if (items.length === 0) return;

    const executeClear = async () => {
      await clearHistory();
      setItems([]);
      setSelectedItem(null);
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm('Clear all saved history?')) executeClear();
      return;
    }

    Alert.alert('clear history?', 'This removes all saved words.', [
      { text: 'cancel', style: 'cancel' },
      { text: 'clear all', style: 'destructive', onPress: executeClear },
    ]);
  };

  const handleCopyWord = async (word: string) => {
    await Clipboard.setStringAsync(word);
    setCopiedModal(true);
    setTimeout(() => setCopiedModal(false), 1600);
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
      style={styles.swipeDelete}>
      <Ionicons name="trash-outline" size={20} color={theme.colors.textOnLight} />
    </Pressable>
  );

  const renderItem = ({ item }: { item: HistoryItem }) => {
    const changed = item.input.trim().toLowerCase() !== item.corrected.trim().toLowerCase();

    return (
      <ReanimatedSwipeable
        overshootRight={false}
        renderRightActions={() => renderRightActions(item.id)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.corrected}`}
          onPress={() => setSelectedItem(item)}
          style={styles.row}>
          <View style={styles.rowLeft}>
            <View style={styles.rowTitleLine}>
              <Text style={styles.rowWord} numberOfLines={1}>
                {item.corrected}
              </Text>
              <Text style={styles.rowDate}>{formatDate(item.date)}</Text>
            </View>
            <Text style={styles.rowSub} numberOfLines={1}>
              {item.syllables.join(' · ')}
              {changed ? `  ←  ${item.input}` : ''}
            </Text>
          </View>

          <View style={styles.rowActions}>
            <Pressable
              accessibilityLabel={item.starred ? 'Remove from My Words' : 'Add to My Words'}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => handleToggleStar(item.id)}
              style={styles.iconBtn}>
              <Ionicons
                name={item.starred ? 'star' : 'star-outline'}
                size={20}
                color={item.starred ? theme.colors.lavender : theme.colors.muted}
              />
            </Pressable>

            <Pressable
              accessibilityLabel={`Delete ${item.corrected}`}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => handleDelete(item.id)}
              style={styles.iconBtn}>
              <Ionicons name="trash-outline" size={18} color={theme.colors.muted} />
            </Pressable>
          </View>
        </Pressable>
      </ReanimatedSwipeable>
    );
  };

  const renderEmpty = () => {
    const isFiltered = searchQuery.trim().length > 0;
    const isMyWords = filter === 'starred';

    let message = 'words you check show up here.';
    if (isFiltered) {
      message = `nothing matches "${searchQuery.trim()}".`;
    } else if (isMyWords) {
      message = 'tap the star on any word to save it here.';
    }

    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>{message}</Text>
      </View>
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
        ItemSeparatorComponent={() => <View style={styles.hairline} />}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            <ScreenHeader
              title="history"
              style={styles.screenHeader}
              rightElement={
                items.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear all history"
                    onPress={confirmClearAll}
                    hitSlop={8}>
                    <Text style={styles.clearAllText}>clear</Text>
                  </Pressable>
                ) : null
              }
            />

            <View style={styles.filterPills}>
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === 'all' }}
                onPress={() => setFilter('all')}
                style={[styles.filterPill, filter === 'all' && styles.filterPillAll]}>
                <Text
                  style={[
                    styles.filterPillText,
                    filter === 'all' && styles.filterPillTextActive,
                  ]}>
                  all · {items.length}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: filter === 'starred' }}
                onPress={() => setFilter('starred')}
                style={[styles.filterPill, filter === 'starred' && styles.filterPillStarred]}>
                <Text
                  style={[
                    styles.filterPillText,
                    filter === 'starred' && styles.filterPillTextActive,
                  ]}>
                  my words · {starredCount}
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
                placeholder="search..."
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
                  <Ionicons name="close" size={18} color={theme.colors.muted} />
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
              <View style={styles.handle} />
              <View style={styles.modalTopRow}>
                <Text
                  style={[
                    styles.modalStatus,
                    selectedItem.wasCorrect ? styles.modalStatusOk : styles.modalStatusFix,
                  ]}>
                  {selectedItem.wasCorrect
                    ? 'spot on'
                    : `from "${selectedItem.input}"`}
                </Text>

                <View style={styles.modalTopBtns}>
                  <Pressable
                    accessibilityLabel={
                      selectedItem.starred ? 'Remove from My Words' : 'Add to My Words'
                    }
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={() => handleToggleStar(selectedItem.id)}
                    style={styles.modalCircle}>
                    <Ionicons
                      name={selectedItem.starred ? 'star' : 'star-outline'}
                      size={19}
                      color={selectedItem.starred ? theme.colors.lavender : theme.colors.cream}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Close details"
                    accessibilityRole="button"
                    hitSlop={8}
                    onPress={closeModal}
                    style={styles.modalCircle}>
                    <Ionicons name="close" size={20} color={theme.colors.cream} />
                  </Pressable>
                </View>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.modalWord} selectable>
                  {selectedItem.corrected}
                </Text>

                <SyllableChips
                  syllables={selectedItem.syllables}
                  showDots
                  style={styles.modalChips}
                />

                <View style={styles.modalActions}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => handleSpeakWord(selectedItem.corrected)}
                    style={[styles.pillAction, styles.pillCream]}>
                    <Ionicons
                      name="volume-medium-outline"
                      size={18}
                      color={theme.colors.textOnLight}
                    />
                    <Text style={styles.pillActionDark}>hear it</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => handleCopyWord(selectedItem.corrected)}
                    style={[styles.pillAction, styles.pillDark]}>
                    <Ionicons
                      name={copiedModal ? 'checkmark' : 'copy-outline'}
                      size={16}
                      color={copiedModal ? theme.colors.sky : theme.colors.cream}
                    />
                    <Text style={styles.pillActionLight}>
                      {copiedModal ? 'copied' : 'copy'}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.modalBento}>
                  <Card variant="lavender">
                    <Text style={styles.bentoLabel}>meaning</Text>
                    <Text style={styles.bentoBody}>{selectedItem.meaning}</Text>
                  </Card>

                  <Card variant="sky">
                    <Text style={styles.bentoLabel}>in a sentence</Text>
                    <Text style={styles.bentoQuote}>“{selectedItem.example}”</Text>
                  </Card>

                  <Card variant="cream">
                    <Text style={styles.bentoLabel}>memory hack</Text>
                    <Text style={styles.bentoTip}>{selectedItem.tip}</Text>
                  </Card>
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
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
  },
  headerBlock: {
    gap: theme.spacing.md,
    marginBottom: theme.spacing.md,
  },
  screenHeader: {
    marginBottom: 0,
  },
  clearAllText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.error,
  },
  filterPills: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  filterPill: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  filterPillAll: {
    backgroundColor: theme.colors.cream,
    borderColor: theme.colors.cream,
  },
  filterPillStarred: {
    backgroundColor: theme.colors.lavender,
    borderColor: theme.colors.lavender,
  },
  filterPillText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.cream,
  },
  filterPillTextActive: {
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
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    color: theme.colors.cream,
    paddingVertical: theme.spacing.sm,
  },
  hairline: {
    height: 1,
    backgroundColor: theme.colors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.background,
  },
  rowLeft: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.spacing.sm,
  },
  rowWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
    color: theme.colors.cream,
  },
  rowDate: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
  rowSub: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    color: theme.colors.muted,
    marginTop: 2,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
  },
  swipeDelete: {
    backgroundColor: theme.colors.peach,
    justifyContent: 'center',
    alignItems: 'center',
    width: 68,
    marginVertical: 4,
    borderRadius: theme.radius.md,
  },
  emptyWrap: {
    paddingVertical: theme.spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: theme.fonts.medium,
    fontSize: 15,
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
    borderColor: theme.colors.borderStrong,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.xl,
    maxHeight: '86%',
    ...theme.shadows.tabBar,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.borderStrong,
    marginBottom: theme.spacing.md,
  },
  modalTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  modalStatus: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
  },
  modalStatusOk: {
    color: theme.colors.sky,
  },
  modalStatusFix: {
    color: theme.colors.muted,
  },
  modalTopBtns: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  modalCircle: {
    width: 38,
    height: 38,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -1,
    color: theme.colors.cream,
    marginBottom: theme.spacing.md,
  },
  modalChips: {
    marginBottom: theme.spacing.lg,
  },
  modalActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  pillAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 11,
    borderRadius: theme.radius.pill,
  },
  pillCream: {
    backgroundColor: theme.colors.cream,
  },
  pillDark: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  pillActionDark: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.textOnLight,
  },
  pillActionLight: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.cream,
  },
  modalBento: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.lg,
  },
  bentoLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.mutedOnLight,
    marginBottom: 6,
  },
  bentoBody: {
    fontFamily: theme.fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.textOnLight,
  },
  bentoQuote: {
    fontFamily: theme.fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.textOnLight,
    fontStyle: 'italic',
  },
  bentoTip: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.textOnLight,
  },
});
