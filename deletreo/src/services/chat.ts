import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ImageSourcePropType } from 'react-native';

export interface ChatPersona {
  id: string;
  name: string;
  handle: string;
  role: string;
  avatarText: string;
  avatarImage?: ImageSourcePropType;
  accent: 'pink' | 'sky' | 'lavender' | 'yellow' | 'cobalt';
  activeStatus: string;
  greeting: string;
  systemStyle: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'persona';
  text: string;
  timestamp: string;
  correction?: string;
}

const CHAT_STORAGE_PREFIX = 'deletreo_chat_';
const MAX_MESSAGES_PER_CHAT = 80;

export const CHAT_PERSONAS: ChatPersona[] = [
  {
    id: 'genz',
    name: 'Neymar',
    handle: '@neymar.jr',
    role: 'Gen-Z friend',
    avatarText: 'N',
    avatarImage: require('@/assets/images/neymar-avatar.jpg'),
    accent: 'pink',
    activeStatus: 'Active now',
    greeting: 'yo what’s good? text me literally anything and i’ll keep your spelling from being cooked.',
    systemStyle:
      'Talk like a friendly, playful Gen-Z friend named Neymar. Use light casual slang (like "ngl", "lowkey", "vibe", "fr") without being cringey or overdoing it. Keep replies short (1-2 sentences).',
  },
  {
    id: 'normal',
    name: 'Sam',
    handle: '@sam.daily',
    role: 'Everyday friend',
    avatarText: 'S',
    avatarImage: require('@/assets/images/sam-avatar.jpg'),
    accent: 'sky',
    activeStatus: 'Active 2m ago',
    greeting: 'Hey! Tell me about your day and we can casually sharpen your English as we chat.',
    systemStyle:
      'Talk like a warm, natural everyday friend. Clear, simple, conversational English. Keep replies short (1-2 sentences).',
  },
  {
    id: 'elder',
    name: 'Sundar Pichai',
    handle: '@sundarpichai',
    role: 'Tech leader',
    avatarText: 'S',
    avatarImage: require('@/assets/images/sundar-avatar.jpg'),
    accent: 'lavender',
    activeStatus: 'Active 15m ago',
    greeting: 'Good day, my friend. Share a thought with me, and let us polish every word with clarity.',
    systemStyle:
      'Talk like a calm, thoughtful, respectful tech leader with clear, classic phrasing and gentle warmth. Keep replies short (1-2 sentences).',
  },
  {
    id: 'motivation',
    name: 'Bhargavi',
    handle: '@bhargavi',
    role: 'Motivator',
    avatarText: 'B',
    avatarImage: require('@/assets/images/bhargavi-avatar.jpg'),
    accent: 'yellow',
    activeStatus: 'Active now',
    greeting: 'Every single message makes you sharper. Drop a sentence — let’s level up today!',
    systemStyle:
      'Talk like an uplifting, warm, encouraging motivational friend named Bhargavi. Positive, punchy, supportive. Keep replies short (1-2 sentences).',
  },
  {
    id: 'business',
    name: 'Speed',
    handle: '@ishowspeed',
    role: 'Energy & hype',
    avatarText: 'S',
    avatarImage: require('@/assets/images/speed-avatar.jpg'),
    accent: 'cobalt',
    activeStatus: 'Active 5m ago',
    greeting: 'YO send me a quick message! Let’s make sure your English is clean and sharp!',
    systemStyle:
      'Talk with fun, high-energy, friendly hype vibes like a charismatic streamer named Speed while still keeping replies short (1-2 sentences) and helping with clean English.',
  },
];

export function getPersonaById(id: string): ChatPersona | undefined {
  return CHAT_PERSONAS.find((persona) => persona.id === id);
}

export async function getChatMessages(personaId: string): Promise<ChatMessage[]> {
  try {
    const raw = await AsyncStorage.getItem(`${CHAT_STORAGE_PREFIX}${personaId}`);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as ChatMessage[];
  } catch {
    return [];
  }
}

export async function saveChatMessages(
  personaId: string,
  messages: ChatMessage[],
): Promise<void> {
  const capped = messages.slice(-MAX_MESSAGES_PER_CHAT);
  await AsyncStorage.setItem(`${CHAT_STORAGE_PREFIX}${personaId}`, JSON.stringify(capped));
}

export async function clearChatMessages(personaId: string): Promise<void> {
  await AsyncStorage.removeItem(`${CHAT_STORAGE_PREFIX}${personaId}`);
}
