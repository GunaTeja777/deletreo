import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CHAT_PERSONAS,
  getChatMessages,
  type ChatMessage,
  type ChatPersona,
} from '@/services/chat';
import { theme } from '@/theme';

function getAccentColor(accent: ChatPersona['accent']): string {
  switch (accent) {
    case 'pink':
      return theme.colors.ringPink;
    case 'sky':
      return theme.colors.ringCyan;
    case 'lavender':
      return theme.colors.ringPurple;
    case 'yellow':
      return theme.colors.ringYellow;
    case 'cobalt':
      return theme.colors.ringBlue;
  }
}

function formatShortTime(iso?: string): string {
  if (!iso) return 'now';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return 'now';
  if (diffMin < 60) return `${diffMin}m`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function ChatInboxScreen() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [lastMessages, setLastMessages] = useState<Record<string, ChatMessage | undefined>>({});

  const loadPreviews = useCallback(async () => {
    const entries = await Promise.all(
      CHAT_PERSONAS.map(async (persona) => {
        const msgs = await getChatMessages(persona.id);
        return [persona.id, msgs[msgs.length - 1]] as const;
      }),
    );
    const map: Record<string, ChatMessage | undefined> = {};
    for (const [id, last] of entries) {
      map[id] = last;
    }
    setLastMessages(map);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPreviews();
    }, [loadPreviews]),
  );

  const filteredPersonas = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return CHAT_PERSONAS;
    return CHAT_PERSONAS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        p.handle.toLowerCase().includes(q),
    );
  }, [search]);

  const openChat = (personaId: string) => {
    router.push({ pathname: '/chat/[personaId]', params: { personaId } });
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <FlatList
        data={filteredPersonas}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* IG DM Header */}
            <View style={styles.topBar}>
              <Text style={styles.title}>Messages</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Saved word history"
                onPress={() => router.push('/history')}
                style={styles.savedBtn}>
                <Ionicons name="bookmark-outline" size={20} color={theme.colors.white} />
              </Pressable>
            </View>

            {/* Search bar */}
            <View style={styles.searchBar}>
              <Ionicons name="search" size={18} color={theme.colors.muted} />
              <TextInput
                accessibilityLabel="Search people"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Search people..."
                placeholderTextColor={theme.colors.muted}
                style={styles.searchInput}
                value={search}
                onChangeText={setSearch}
              />
              {search.length > 0 ? (
                <Pressable onPress={() => setSearch('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={theme.colors.muted} />
                </Pressable>
              ) : null}
            </View>

            {/* IG-style Active Story / People strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.storiesRow}>
              {CHAT_PERSONAS.map((persona) => {
                const ringColor = getAccentColor(persona.accent);
                return (
                  <Pressable
                    key={persona.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Chat with ${persona.name}`}
                    onPress={() => openChat(persona.id)}
                    style={styles.storyItem}>
                    <View style={[styles.storyRing, { borderColor: ringColor }]}>
                      <View style={styles.storyAvatar}>
                        {persona.avatarImage ? (
                          <Image
                            source={persona.avatarImage}
                            style={styles.storyAvatarImg}
                          />
                        ) : (
                          <Text style={styles.storyInitial}>{persona.avatarText}</Text>
                        )}
                      </View>
                      {persona.activeStatus === 'Active now' ? (
                        <View style={styles.onlineDotSmall} />
                      ) : null}
                    </View>
                    <Text style={styles.storyName} numberOfLines={1}>
                      {persona.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.sectionLabel}>Chats</Text>
          </View>
        }
        renderItem={({ item }) => {
          const ringColor = getAccentColor(item.accent);
          const last = lastMessages[item.id];
          const preview = last
            ? last.sender === 'user'
              ? `You: ${last.text}`
              : last.text
            : item.greeting;

          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open chat with ${item.name}`}
              onPress={() => openChat(item.id)}
              style={styles.dmRow}>
              <View style={[styles.dmRing, { borderColor: ringColor }]}>
                <View style={styles.dmAvatar}>
                  {item.avatarImage ? (
                    <Image source={item.avatarImage} style={styles.dmAvatarImg} />
                  ) : (
                    <Text style={styles.dmInitial}>{item.avatarText}</Text>
                  )}
                </View>
                {item.activeStatus === 'Active now' ? (
                  <View style={styles.onlineDot} />
                ) : null}
              </View>

              <View style={styles.dmTextCol}>
                <View style={styles.dmNameRow}>
                  <Text style={styles.dmName}>{item.name}</Text>
                  <Text style={styles.dmRole}>· {item.role}</Text>
                </View>
                <Text style={styles.dmPreview} numberOfLines={1}>
                  {preview}
                </Text>
              </View>

              <View style={styles.dmMetaCol}>
                <Text style={styles.dmTime}>{formatShortTime(last?.timestamp)}</Text>
                {!last ? <View style={styles.unreadDot} /> : null}
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  listContent: {
    paddingBottom: 112,
  },
  headerBlock: {
    paddingTop: theme.spacing.sm,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  title: {
    fontFamily: theme.fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
    color: theme.colors.white,
  },
  savedBtn: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginHorizontal: theme.spacing.lg,
    paddingHorizontal: theme.spacing.md,
    minHeight: 42,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.lg,
  },
  searchInput: {
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    color: theme.colors.white,
    paddingVertical: theme.spacing.xs,
  },
  storiesRow: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
    marginBottom: theme.spacing.lg,
  },
  storyItem: {
    alignItems: 'center',
    width: 68,
    gap: 6,
  },
  storyRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyAvatar: {
    flex: 1,
    width: '100%',
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyAvatarImg: {
    width: '100%',
    height: '100%',
  },
  storyInitial: {
    fontFamily: theme.fonts.bold,
    fontSize: 22,
    color: theme.colors.white,
  },
  onlineDotSmall: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: theme.colors.onlineDot,
    borderWidth: 2,
    borderColor: theme.colors.background,
  },
  storyName: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    color: theme.colors.cream,
  },
  sectionLabel: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    color: theme.colors.white,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  dmRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 12,
    gap: theme.spacing.md,
  },
  dmRing: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dmAvatar: {
    flex: 1,
    width: '100%',
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dmAvatarImg: {
    width: '100%',
    height: '100%',
  },
  dmInitial: {
    fontFamily: theme.fonts.bold,
    fontSize: 20,
    color: theme.colors.white,
  },
  onlineDot: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: theme.colors.onlineDot,
    borderWidth: 2,
    borderColor: theme.colors.background,
  },
  dmTextCol: {
    flex: 1,
    gap: 2,
  },
  dmNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dmName: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 16,
    color: theme.colors.white,
  },
  dmRole: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    color: theme.colors.muted,
  },
  dmPreview: {
    fontFamily: theme.fonts.regular,
    fontSize: 14,
    color: theme.colors.muted,
  },
  dmMetaCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  dmTime: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colors.cobalt,
  },
});
