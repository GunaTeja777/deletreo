import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  clearChatMessages,
  getChatMessages,
  getPersonaById,
  saveChatMessages,
  type ChatMessage,
  type ChatPersona,
} from '@/services/chat';
import { chatWithPersona } from '@/services/gemini';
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

export default function PersonaChatScreen() {
  const { personaId } = useLocalSearchParams<{ personaId: string }>();
  const router = useRouter();
  const persona = getPersonaById(personaId ?? '');

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (!persona) return;
    let active = true;

    getChatMessages(persona.id).then((saved) => {
      if (!active) return;
      if (saved.length > 0) {
        setMessages(saved);
      } else {
        setMessages([
          {
            id: `greet-${persona.id}`,
            sender: 'persona',
            text: persona.greeting,
            timestamp: new Date().toISOString(),
          },
        ]);
      }
    });

    return () => {
      active = false;
    };
  }, [persona]);

  if (!persona) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.notFound}>
          <Text style={styles.notFoundText}>Chat not found.</Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.backLink}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const ringColor = getAccentColor(persona.accent);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInput('');
    setErrorText(null);
    setSending(true);
    await saveChatMessages(persona.id, nextMessages);

    try {
      const reply = await chatWithPersona(persona, nextMessages, trimmed);
      const botMsg: ChatMessage = {
        id: `p-${Date.now()}`,
        sender: 'persona',
        text: reply.reply,
        correction: reply.correction || undefined,
        timestamp: new Date().toISOString(),
      };
      const updated = [...nextMessages, botMsg];
      setMessages(updated);
      await saveChatMessages(persona.id, updated);
    } catch (error) {
      setErrorText(error instanceof Error ? error.message : 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const confirmClear = () => {
    const doClear = async () => {
      await clearChatMessages(persona.id);
      setMessages([
        {
          id: `greet-${persona.id}-${Date.now()}`,
          sender: 'persona',
          text: persona.greeting,
          timestamp: new Date().toISOString(),
        },
      ]);
      setErrorText(null);
    };

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      if (window.confirm(`Clear chat with ${persona.name}?`)) doClear();
      return;
    }

    Alert.alert(`Clear chat?`, `Remove messages with ${persona.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: doClear },
    ]);
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* IG DM Top Header */}
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={10}
            onPress={() => router.back()}
            style={styles.backBtn}>
            <Ionicons name="chevron-back" size={26} color={theme.colors.white} />
          </Pressable>

          <View style={[styles.headerRing, { borderColor: ringColor }]}>
            <View style={styles.headerAvatar}>
              {persona.avatarImage ? (
                <Image source={persona.avatarImage} style={styles.headerAvatarImg} />
              ) : (
                <Text style={styles.headerInitial}>{persona.avatarText}</Text>
              )}
            </View>
          </View>

          <View style={styles.headerText}>
            <Text style={styles.headerName}>{persona.name}</Text>
            <Text style={styles.headerSub}>{persona.role} · {persona.activeStatus}</Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear chat"
            hitSlop={10}
            onPress={confirmClear}
            style={styles.clearIconBtn}>
            <Ionicons name="trash-outline" size={20} color={theme.colors.muted} />
          </Pressable>
        </View>

        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const isUser = item.sender === 'user';
            return (
              <View style={[styles.msgRow, isUser ? styles.msgRowRight : styles.msgRowLeft]}>
                <View style={isUser ? styles.userBubble : styles.personaBubble}>
                  <Text style={isUser ? styles.userText : styles.personaText}>
                    {item.text}
                  </Text>
                </View>

                {item.correction ? (
                  <View style={styles.correctionPill}>
                    <Ionicons name="sparkles" size={11} color={theme.colors.sky} />
                    <Text style={styles.correctionText}>{item.correction}</Text>
                  </View>
                ) : null}
              </View>
            );
          }}
          ListFooterComponent={
            <>
              {sending ? (
                <View style={styles.typingRow}>
                  <ActivityIndicator size="small" color={theme.colors.muted} />
                  <Text style={styles.typingText}>{persona.name} is typing...</Text>
                </View>
              ) : null}
              {errorText ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{errorText}</Text>
                </View>
              ) : null}
            </>
          }
        />

        {/* IG-style pill message input */}
        <View style={styles.composerWrap}>
          <View style={styles.composer}>
            <TextInput
              accessibilityLabel={`Message ${persona.name}`}
              placeholder="Message..."
              placeholderTextColor={theme.colors.muted}
              style={styles.composerInput}
              value={input}
              onChangeText={setInput}
              onSubmitEditing={handleSend}
              returnKeyType="send"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send message"
              disabled={!input.trim() || sending}
              onPress={handleSend}
              style={[styles.sendBtn, !input.trim() && styles.sendBtnDisabled]}>
              <Ionicons name="arrow-up" size={18} color={theme.colors.white} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.borderStrong,
    gap: theme.spacing.sm,
  },
  backBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRing: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    padding: 2,
  },
  headerAvatar: {
    flex: 1,
    borderRadius: 17,
    overflow: 'hidden',
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAvatarImg: {
    width: '100%',
    height: '100%',
  },
  headerInitial: {
    fontFamily: theme.fonts.bold,
    fontSize: 15,
    color: theme.colors.white,
  },
  headerText: {
    flex: 1,
  },
  headerName: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    color: theme.colors.white,
  },
  headerSub: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
  clearIconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messagesList: {
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  msgRow: {
    maxWidth: '82%',
    gap: 4,
  },
  msgRowLeft: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  msgRowRight: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  userBubble: {
    backgroundColor: theme.colors.cobalt,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderBottomRightRadius: 6,
  },
  personaBubble: {
    backgroundColor: theme.colors.surfaceElevated,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
  },
  userText: {
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: theme.colors.white,
  },
  personaText: {
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    lineHeight: 21,
    color: theme.colors.cream,
  },
  correctionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  correctionText: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    color: theme.colors.sky,
  },
  typingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  typingText: {
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    color: theme.colors.muted,
  },
  errorBanner: {
    marginTop: theme.spacing.sm,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.peach,
    backgroundColor: theme.colors.surface,
  },
  errorText: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    color: theme.colors.peach,
  },
  composerWrap: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderRadius: theme.radius.pill,
    paddingLeft: theme.spacing.md,
    paddingRight: 5,
    minHeight: 48,
  },
  composerInput: {
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    color: theme.colors.white,
    paddingVertical: theme.spacing.sm,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colors.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  notFoundText: {
    ...theme.typography.subheading,
  },
  backLink: {
    fontFamily: theme.fonts.semiBold,
    color: theme.colors.sky,
  },
});
