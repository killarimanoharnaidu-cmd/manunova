export type User = {
  id: string;
  email: string;
  username: string | null;
  role: 'user' | 'admin';
  name: string | null;
};

export type Prefs = {
  theme?: 'light' | 'dark' | 'system';
  voiceRate?: number;
  accent?: 'American' | 'British';
  autoSpeak?: boolean;
  englishOnly?: boolean;
  rememberProgress?: boolean;
};

export type Profile = {
  name: string | null;
  nativeLanguage: string;
  englishLevel: string;
  goal: string;
  dailyMinutes: number;
  streak: number;
  longestStreak: number;
  xp: number;
  prefs: Prefs;
  onboardingComplete: boolean;
  lastActive?: string | null;
};

export type Plan = {
  id: string;
  level: string;
  goal: string;
  dailyMinutes: number;
  nativeLanguage: string;
  focusAreas: string[];
  weeklyTargets: { label: string; target: number; unit: string }[];
  recommendedCourse: string;
  createdAt: string;
} | null;

export type Integrations = { ai: boolean; google: boolean; payments: boolean };

export type Session = {
  user: User;
  profile: Profile | null;
  plan: Plan;
  premium: boolean;
  integrations: Integrations;
};

export type DashboardData = {
  profile: {
    name: string | null;
    nativeLanguage: string;
    englishLevel: string;
    goal: string;
    dailyMinutes: number;
    streak: number;
    xp: number;
    onboardingComplete: boolean;
  } | null;
  plan: Plan;
  premium: boolean;
  today: { minutes: number; xp: number };
  counts: {
    lessonsCompleted: number;
    speakingSessions: number;
    vocabSaved: number;
    grammarChecks: number;
    aiMessagesToday: number;
  };
  nextLesson: { id: string; title: string; summary: string; level: string; xp: number; minutes: number; course_title: string | null } | null;
  dailyVocab: { id: string; word: string; meaning: string; translations: Record<string, string>; pronunciation: string; example: string; level: string }[];
  dailyChallenge: { id: string; title: string; prompt: string; level: string; tips: string[] };
  announcements: { id: string; title: string; body: string; created_at: string }[];
  week: { date: string; minutes: number; xp: number }[];
  level: string;
};

export type LessonSummary = {
  id: string;
  title: string;
  summary: string;
  type: string;
  level: string;
  xp: number;
  minutes: number;
  isPremium: boolean;
  locked: boolean;
  completed: boolean;
};

export type Course = {
  id: string;
  slug: string;
  level: string;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
  lessons: LessonSummary[];
};

export type LessonDetail = {
  lesson: {
    id: string;
    title: string;
    summary: string;
    level: string;
    xp: number;
    minutes: number;
    isPremium: boolean;
    content: {
      objectives: string[];
      sections: { title: string; body: string; examples: string[] }[];
      keyPhrases?: { phrase: string; meaning: string; native?: string }[];
      practice?: { prompt: string; sample?: string }[];
    };
  };
  quiz: { id: string; title: string; questions: { q: string; options: string[]; answer: number; explain?: string }[] } | null;
  completion: { score: number; completed_at: string } | null;
};

export type Word = {
  id: string;
  word: string;
  meaning: string;
  translations: Record<string, string>;
  pronunciation: string;
  partOfSpeech?: string;
  example: string;
  synonyms: string[];
  antonyms: string[];
  level: string;
  saved: boolean;
};

export type Scenario = {
  id: string;
  title: string;
  icon?: string;
  level: string;
  prompt: string;
  tips?: string[];
  /** Older payloads used these names; kept optional so they never crash a render. */
  slug?: string;
  description?: string;
  focus?: string[];
};

export type ReadingPassage = {
  slug: string;
  title: string;
  level: string;
  minutes: number;
  text: string;
  glossary: { word: string; meaning: string }[];
  questions: { q: string; options: string[]; answer: number; explain?: string }[];
};

export type ListeningClip = {
  slug: string;
  title: string;
  level: string;
  accent: string;
  transcript: string;
  questions: { q: string; options: string[]; answer: number; explain?: string }[];
};

export type WritingPrompt = {
  slug: string;
  title: string;
  level: string;
  prompt: string;
  minWords: number;
  tips: string[];
};

export type GrammarResult = {
  score: number;
  original: string;
  corrected: string;
  natural: string;
  explanation: string;
  issues: { type: string; original: string; corrected: string; explanation: string }[];
  examples: string[];
};

export type ChatReply = {
  conversationId: string;
  reply: string;
  corrections: { has_errors: boolean; original: string; corrected: string; explanation: string };
  followUp: string;
  vocabularyTip: string;
  usage: { used: number; limit: number };
  unlocked: string[];
};

export type SpeakingFeedback = {
  sessionId: string;
  score: number;
  transcript: string;
  strengths: string[];
  corrections: { original: string; corrected: string; explanation: string }[];
  better_phrases: string[];
  grammar_focus: string;
  encouragement: string;
  usage: { used: number; limit: number };
  unlocked: string[];
};

export type ProgressData = {
  profile: { streak: number; longestStreak: number; xp: number; englishLevel: string; dailyMinutes: number } | null;
  series: { date: string; minutes: number; xp: number }[];
  totals: { lessons: number; speaking: number; vocab: number; grammar: number; quizzes: number; minutes: number };
  speakingAvg: number;
  quizAvg: number;
  grammarAvg: number;
  speaking: { score: number; title: string; createdAt: string }[];
  quizzes: { title: string; score: number; total: number; createdAt: string }[];
  achievements: { code: string; title: string; description: string; icon: string; unlockedAt: string }[];
  levelProgress: number;
};

export type ChatMode = 'friendly_teacher' | 'speaking_partner' | 'grammar_teacher' | 'interview_coach';
