// Original NOVA ENGLISH AI learning content. All copy written for this project.

export type LessonSeed = {
  slug: string;
  title: string;
  summary: string;
  type: 'lesson' | 'reading' | 'listening' | 'writing';
  order: number;
  xp: number;
  minutes: number;
  premium?: boolean;
  content: {
    objectives: string[];
    sections: { title: string; body: string; examples: string[] }[];
    keyPhrases: string[];
    practice: { prompt: string; hint: string }[];
  };
};

export const courses = [
  {
    slug: 'beginner-foundations',
    level: 'Beginner',
    title: 'Beginner Foundations',
    subtitle: 'Start speaking from day one',
    description: 'Greetings, everyday words, simple sentences and your first self introduction.',
    icon: '🌱',
    order: 1,
    lessons: [
      {
        slug: 'greetings-and-introductions',
        title: 'Greetings & Introductions',
        summary: 'Say hello, ask how someone is, and introduce yourself in three sentences.',
        type: 'lesson',
        order: 1,
        xp: 10,
        minutes: 5,
        content: {
          objectives: ['Use 6 common greetings', 'Ask and answer "How are you?"', 'Give a 3-sentence introduction'],
          sections: [
            {
              title: 'Greetings for every time of day',
              body: 'English greetings change with the time of day. Keep your voice friendly and add a smile — people hear confidence before they hear grammar.',
              examples: ['Good morning, sir.', 'Good afternoon, madam.', 'Good evening, everyone.', 'Hi Rahul! How are you?'],
            },
            {
              title: 'Answering "How are you?"',
              body: 'A short answer plus a thank you sounds natural. Do not say only "fine" — add one detail.',
              examples: ['I am fine, thank you. And you?', 'I am doing well, thanks. How about you?', 'Not bad, thank you for asking.'],
            },
            {
              title: 'Your three-sentence introduction',
              body: 'Pattern: name + place + work or study. This is the safest introduction for beginners.',
              examples: [
                'My name is Anjali. I am from Hyderabad. I am a college student.',
                'I am Kiran. I live in Bengaluru. I work in a small company.',
              ],
            },
          ],
          keyPhrases: ['Nice to meet you.', 'This is my friend Priya.', 'Excuse me, may I ask your name?'],
          practice: [
            { prompt: 'Introduce yourself in three sentences.', hint: 'Name → place → work or study.' },
            { prompt: 'Greet your teacher in the morning and ask how she is.', hint: 'Good morning + how are you.' },
          ],
        },
      },
      {
        slug: 'basic-vocabulary-people-places',
        title: 'Basic Vocabulary: People & Places',
        summary: 'The 40 words you will use every single day.',
        type: 'lesson',
        order: 2,
        xp: 10,
        minutes: 6,
        content: {
          objectives: ['Name family members', 'Talk about your home town', 'Use this / that correctly'],
          sections: [
            {
              title: 'Family words',
              body: 'Learn words in pairs so you can speak about real people in your life.',
              examples: ['This is my mother. She is a teacher.', 'My brother studies in college.', 'We live with my grandparents.'],
            },
            {
              title: 'Places around you',
              body: 'Use "there is" for one thing and "there are" for many things.',
              examples: ['There is a market near my house.', 'There are two schools in my village.'],
            },
            {
              title: 'This / That / These / Those',
              body: 'This = near you. That = far from you. These and those are the plural forms.',
              examples: ['This is my bag.', 'That is your seat.', 'These are my books.', 'Those are the buses.'],
            },
          ],
          keyPhrases: ['near my house', 'in my village', 'my elder sister', 'a small shop'],
          practice: [
            { prompt: 'Describe three people in your family.', hint: 'This is my … He/She is …' },
            { prompt: 'Describe your street using "there is" and "there are".', hint: 'There is a … There are two …' },
          ],
        },
      },
      {
        slug: 'simple-sentences',
        title: 'Simple Sentences That Work',
        summary: 'Subject + verb + object, and how to make it negative or a question.',
        type: 'lesson',
        order: 3,
        xp: 10,
        minutes: 6,
        content: {
          objectives: ['Build correct simple sentences', 'Use do / does', 'Make negatives'],
          sections: [
            {
              title: 'The English sentence order',
              body: 'English needs the subject first. In Telugu, Hindi and Tamil the verb often comes last, so this is the biggest habit to change.',
              examples: ['I eat rice. (not: Rice I eat.)', 'She reads a book.', 'We go to college.'],
            },
            {
              title: 'Negatives with do not / does not',
              body: 'Use do not (I, you, we, they) and does not (he, she, it). The main verb stays in base form.',
              examples: ['I do not drink coffee.', 'He does not like tea.', 'They do not work on Sunday.'],
            },
            {
              title: 'Questions with do / does',
              body: 'Put Do or Does at the start, then the subject, then the base verb.',
              examples: ['Do you speak English?', 'Does she live in Chennai?', 'Do they need a taxi?'],
            },
          ],
          keyPhrases: ['I usually …', 'He never …', 'Do you …?'],
          practice: [
            { prompt: 'Write 3 sentences about your daily routine.', hint: 'I wake up at … I eat … I go …' },
            { prompt: 'Ask two questions using "Do you …?"', hint: 'Do you like …? Do you work …?' },
          ],
        },
      },
      {
        slug: 'self-introduction-confident',
        title: 'Self Introduction with Confidence',
        summary: 'A 60-second introduction you can use in college, work and interviews.',
        type: 'lesson',
        order: 4,
        xp: 15,
        minutes: 7,
        content: {
          objectives: ['Structure a 60-second introduction', 'Speak about strengths', 'Close politely'],
          sections: [
            {
              title: 'The four-part structure',
              body: 'Greeting → who you are → what you do → what you want. Four parts keep you calm.',
              examples: [
                'Good morning. I am Sai Kumar from Warangal. I am a final-year B.Com student. I want to improve my spoken English for interviews.',
              ],
            },
            {
              title: 'Talking about strengths',
              body: 'Use one strength plus proof. Proof makes you sound honest.',
              examples: ['I am hard-working. I completed a six-month internship while studying.', 'I am good at teamwork. I led a group project of five students.'],
            },
            {
              title: 'Closing the introduction',
              body: 'End with a thank you and an open invitation for questions.',
              examples: ['Thank you for listening. I am happy to answer your questions.', 'That is a little about me. Please ask if you want to know more.'],
            },
          ],
          keyPhrases: ['I am currently …', 'My strength is …', 'Thank you for your time.'],
          practice: [
            { prompt: 'Give your 60-second introduction using the four parts.', hint: 'Greeting, identity, work/study, goal.' },
          ],
        },
      },
      {
        slug: 'everyday-english',
        title: 'Everyday English at Home & Shop',
        summary: 'Asking for things, prices, directions and help politely.',
        type: 'lesson',
        order: 5,
        xp: 10,
        minutes: 6,
        content: {
          objectives: ['Ask politely', 'Understand prices', 'Ask for directions'],
          sections: [
            {
              title: 'Polite requests',
              body: 'Start with Could I / Could you / May I. Add please at the end.',
              examples: ['Could I get one coffee, please?', 'Could you help me with this bag?', 'May I sit here?'],
            },
            {
              title: 'Shopping language',
              body: 'Learn how to ask price, size and availability.',
              examples: ['How much is this?', 'Do you have a bigger size?', 'That is too expensive. Can you reduce the price?'],
            },
            {
              title: 'Directions',
              body: 'Useful words: straight, left, right, opposite, near, behind.',
              examples: ['Go straight and turn left.', 'It is opposite the bus stand.', 'It is near the temple.'],
            },
          ],
          keyPhrases: ['Could I … please?', 'How much is it?', 'Where is the nearest …?'],
          practice: [
            { prompt: 'Buy a shirt in a shop — ask price, size and discount.', hint: 'Use could I / do you have / how much.' },
            { prompt: 'Ask a stranger for directions to the railway station.', hint: 'Excuse me, where is …?' },
          ],
        },
      },
    ] as LessonSeed[],
  },
  {
    slug: 'elementary-builder',
    level: 'Elementary',
    title: 'Elementary Builder',
    subtitle: 'Tenses and real conversations',
    description: 'Master the tenses you actually speak with, and hold a five-minute conversation.',
    icon: '📗',
    order: 2,
    lessons: [
      {
        slug: 'present-simple-vs-continuous',
        title: 'Present Simple vs Present Continuous',
        summary: 'Habits vs happening now — the mistake almost every learner makes.',
        type: 'lesson',
        order: 1,
        xp: 15,
        minutes: 7,
        content: {
          objectives: ['Separate habits from actions now', 'Add -s for he/she/it', 'Use time words correctly'],
          sections: [
            {
              title: 'Habits use present simple',
              body: 'Time words: always, usually, often, every day, never.',
              examples: ['I usually take the bus to college.', 'She works in a bank.', 'We never eat outside on Mondays.'],
            },
            {
              title: 'Actions now use present continuous',
              body: 'Form: am/is/are + verb-ing. Time words: now, right now, at the moment, today.',
              examples: ['I am studying for my exam right now.', 'He is talking to the manager.', 'They are waiting outside.'],
            },
            {
              title: 'The -s rule',
              body: 'With he, she, it add -s or -es to the verb. Do not add -s with I, you, we, they.',
              examples: ['She speaks English well. (not: She speak)', 'He goes to work by train.', 'I speak English at home.'],
            },
          ],
          keyPhrases: ['usually', 'at the moment', 'every day', 'right now'],
          practice: [
            { prompt: 'Describe what you usually do and what you are doing today.', hint: 'One sentence in each tense.' },
          ],
        },
      },
      {
        slug: 'past-simple-story',
        title: 'Past Simple: Telling What Happened',
        summary: 'Regular and irregular verbs, plus the did questions you need.',
        type: 'lesson',
        order: 2,
        xp: 15,
        minutes: 7,
        content: {
          objectives: ['Use regular past verbs', 'Use 10 common irregular verbs', 'Ask past questions with did'],
          sections: [
            {
              title: 'Regular verbs',
              body: 'Add -ed. Watch spelling: stop → stopped, study → studied, live → lived.',
              examples: ['I visited my grandparents last week.', 'She studied for four hours.', 'We stopped at a small hotel.'],
            },
            {
              title: 'Irregular verbs you must know',
              body: 'go → went, eat → ate, see → saw, take → took, buy → bought, come → came, get → got, say → said, do → did, make → made.',
              examples: ['I went to Chennai last month.', 'She bought a new phone.', 'They came late.'],
            },
            {
              title: 'Past questions with did',
              body: 'After did the verb returns to base form: Did you go? (not: Did you went?)',
              examples: ['Did you eat breakfast?', 'Where did you go yesterday?', 'Did she call you?'],
            },
          ],
          keyPhrases: ['last week', 'two days ago', 'when I was young', 'Did you …?'],
          practice: [
            { prompt: 'Tell me what you did last weekend in 4 sentences.', hint: 'Use past simple verbs.' },
          ],
        },
      },
      {
        slug: 'questions-and-answers',
        title: 'Questions & Follow-up Answers',
        summary: 'WH questions and how to answer with detail instead of one word.',
        type: 'lesson',
        order: 3,
        xp: 15,
        minutes: 6,
        content: {
          objectives: ['Form WH questions', 'Answer with detail', 'Keep a conversation alive'],
          sections: [
            {
              title: 'WH question order',
              body: 'WH word + do/does/did/is/are + subject + verb.',
              examples: ['Where do you work?', 'What did you study?', 'Why are you learning English?'],
            },
            {
              title: 'Answers need two parts',
              body: 'Part one answers the question. Part two adds information. Two parts = fluent.',
              examples: ['I work in a bank. I handle customer accounts.', 'I studied commerce. I finished last year.'],
            },
            {
              title: 'Follow-up questions',
              body: 'Return the question to keep the conversation going.',
              examples: ['What about you?', 'How long have you been doing that?', 'Do you enjoy it?'],
            },
          ],
          keyPhrases: ['What about you?', 'Could you tell me more?', 'How long have you …?'],
          practice: [
            { prompt: 'Ask me 3 questions about my work and answer one of them yourself.', hint: 'Use what, where, why.' },
          ],
        },
      },
      {
        slug: 'daily-conversations',
        title: 'Daily Conversations that Flow',
        summary: 'Small talk at college, at work and with neighbours.',
        type: 'lesson',
        order: 4,
        xp: 15,
        minutes: 7,
        content: {
          objectives: ['Start small talk', 'React naturally', 'End a conversation politely'],
          sections: [
            {
              title: 'Starting small talk',
              body: 'Use safe topics: weather, food, travel, work, studies.',
              examples: ['It is very hot today, isn’t it?', 'How was your weekend?', 'Did you watch the match yesterday?'],
            },
            {
              title: 'Natural reactions',
              body: 'Short reactions show you are listening: Really? That sounds great. Oh no! Same here.',
              examples: ['Really? That is interesting.', 'Same here, I love that place.', 'Oh no, that sounds difficult.'],
            },
            {
              title: 'Ending politely',
              body: 'Give a reason plus a wish. Never just walk away.',
              examples: ['I have to go to class now. It was nice talking to you.', 'I should get back to work. See you tomorrow!'],
            },
          ],
          keyPhrases: ['How was your day?', 'That sounds great.', 'It was nice talking to you.'],
          practice: [
            { prompt: 'Start and end a 2-minute small talk conversation with a classmate.', hint: 'Use one safe topic and one reaction.' },
          ],
        },
      },
    ] as LessonSeed[],
  },
  {
    slug: 'intermediate-fluency',
    level: 'Intermediate',
    title: 'Intermediate Fluency',
    subtitle: 'Speak longer, listen better',
    description: 'Fluent conversation, storytelling, listening strategy and richer vocabulary.',
    icon: '📘',
    order: 3,
    lessons: [
      {
        slug: 'fluent-conversation-strategies',
        title: 'Fluent Conversation Strategies',
        summary: 'Fillers, linking words and buying time like a native speaker.',
        type: 'lesson',
        order: 1,
        xp: 20,
        minutes: 8,
        content: {
          objectives: ['Use natural fillers', 'Link ideas with connectors', 'Recover when you get stuck'],
          sections: [
            {
              title: 'Natural fillers',
              body: 'Fillers are not mistakes — they are fluency tools. Use them instead of silence.',
              examples: ['Well, let me think.', 'Actually, it depends.', 'You know what, I never thought about that.'],
            },
            {
              title: 'Connectors',
              body: 'Because, so, although, however, on the other hand, that is why.',
              examples: ['I wanted the job, however the salary was low.', 'Although it was raining, we went out.', 'That is why I changed my plan.'],
            },
            {
              title: 'When you get stuck',
              body: 'Describe the word you forgot instead of stopping.',
              examples: ['It is a machine that washes clothes.', 'I do not remember the exact word, but it means …'],
            },
          ],
          keyPhrases: ['To be honest …', 'The thing is …', 'What I mean is …'],
          practice: [
            { prompt: 'Talk for 60 seconds about a problem you solved. Use two connectors.', hint: 'because / however / that is why.' },
          ],
        },
      },
      {
        slug: 'storytelling',
        title: 'Storytelling in English',
        summary: 'Past tenses, sequence words and a strong ending.',
        type: 'lesson',
        order: 2,
        xp: 20,
        minutes: 8,
        content: {
          objectives: ['Use past continuous with past simple', 'Sequence a story', 'Add feelings'],
          sections: [
            {
              title: 'Setting the scene',
              body: 'Past continuous sets the background, past simple moves the action.',
              examples: ['I was walking home when I saw an accident.', 'We were having dinner when the power went off.'],
            },
            {
              title: 'Sequence words',
              body: 'First, then, after that, suddenly, in the end.',
              examples: ['First we waited outside. Then the manager called us. In the end we got the contract.'],
            },
            {
              title: 'Add feelings',
              body: 'Feelings make a story memorable: nervous, excited, embarrassed, relieved.',
              examples: ['I was really nervous before the interview.', 'I felt relieved when I saw the result.'],
            },
          ],
          keyPhrases: ['Once when I was …', 'Suddenly …', 'In the end …'],
          practice: [
            { prompt: 'Tell a 90-second story about a day you will never forget.', hint: 'Background, action, feeling, ending.' },
          ],
        },
      },
      {
        slug: 'listening-strategy',
        title: 'Listening Strategy',
        summary: 'Catch key words instead of every word.',
        type: 'lesson',
        order: 3,
        xp: 20,
        minutes: 7,
        content: {
          objectives: ['Listen for gist', 'Spot key words', 'Use context to guess meaning'],
          sections: [
            {
              title: 'Listen for gist first',
              body: 'Ask: who is speaking, where, and what do they want? You do not need every word.',
              examples: ['Two colleagues discussing a deadline.', 'A customer asking about a refund.'],
            },
            {
              title: 'Key words carry meaning',
              body: 'Nouns, verbs and numbers carry meaning. Articles and prepositions rarely do.',
              examples: ['"The meeting is moved to Friday at 4" → meeting, Friday, 4.'],
            },
            {
              title: 'Guess from context',
              body: 'If you miss a word, keep listening. The next sentence usually explains it.',
              examples: ['"It was postponed, so we meet next week." → postponed = moved later.'],
            },
          ],
          keyPhrases: ['in other words', 'what that means is', 'to sum up'],
          practice: [
            { prompt: 'Play a listening clip and summarise it in two sentences.', hint: 'Who + what + when.' },
          ],
        },
      },
      {
        slug: 'vocabulary-upgrade',
        title: 'Vocabulary Upgrade',
        summary: 'Replace weak words with strong ones and use collocations.',
        type: 'lesson',
        order: 4,
        xp: 20,
        minutes: 7,
        content: {
          objectives: ['Upgrade basic adjectives', 'Use collocations', 'Avoid translation habits'],
          sections: [
            {
              title: 'Upgrade adjectives',
              body: 'good → excellent, effective, reliable. bad → poor, weak, disappointing. big → huge, significant.',
              examples: ['The service was excellent.', 'That was a significant improvement.'],
            },
            {
              title: 'Collocations',
              body: 'Some words travel together: make a decision, take a break, heavy rain, strong coffee.',
              examples: ['I need to make a decision today.', 'We took a short break.'],
            },
            {
              title: 'Think in phrases',
              body: 'Learn "I would like to" as one block instead of translating word by word.',
              examples: ['I would like to apply for this role.', 'I am looking forward to meeting you.'],
            },
          ],
          keyPhrases: ['make a decision', 'take a break', 'look forward to'],
          practice: [
            { prompt: 'Rewrite 3 basic sentences with stronger vocabulary.', hint: 'good / bad / big → stronger words.' },
          ],
        },
      },
    ] as LessonSeed[],
  },
  {
    slug: 'advanced-professional',
    level: 'Advanced',
    title: 'Advanced Professional',
    subtitle: 'Work, interviews and stage',
    description: 'Professional communication, interview mastery, presentations and public speaking.',
    icon: '🎯',
    order: 4,
    lessons: [
      {
        slug: 'professional-communication',
        title: 'Professional Communication',
        summary: 'Emails, meetings and polite disagreement.',
        type: 'lesson',
        order: 1,
        xp: 25,
        minutes: 9,
        premium: true,
        content: {
          objectives: ['Write a short professional email', 'Speak in meetings', 'Disagree politely'],
          sections: [
            {
              title: 'Email structure',
              body: 'Subject → greeting → one-line purpose → details → clear action → closing.',
              examples: ['Subject: Update on the client report', 'Dear Ms Rao, I am writing to share the updated report. Please review by Friday.'],
            },
            {
              title: 'Speaking in meetings',
              body: 'Use signposts so people can follow you: first, secondly, to summarise.',
              examples: ['I would like to add one point.', 'To summarise, we need two more days.'],
            },
            {
              title: 'Polite disagreement',
              body: 'Soften with I see your point, however … / That is a fair point, but …',
              examples: ['I see your point, however the timeline is tight.', 'That is a fair point, but we need data first.'],
            },
          ],
          keyPhrases: ['I am writing to …', 'I would like to add …', 'Please let me know.'],
          practice: [
            { prompt: 'Write a 4-line email asking your manager for two extra days.', hint: 'Purpose, reason, new date, thank you.' },
          ],
        },
      },
      {
        slug: 'interview-mastery',
        title: 'Interview Mastery',
        summary: 'STAR answers and the questions Indian candidates face most.',
        type: 'lesson',
        order: 2,
        xp: 25,
        minutes: 10,
        premium: true,
        content: {
          objectives: ['Answer "Tell me about yourself"', 'Use the STAR method', 'Ask strong questions'],
          sections: [
            {
              title: 'STAR method',
              body: 'Situation, Task, Action, Result. Keep each part to one or two sentences.',
              examples: [
                'Situation: Our college fest lost a sponsor. Task: I had to find a replacement in one week. Action: I contacted 20 local businesses. Result: We signed two sponsors.',
              ],
            },
            {
              title: 'Weakness questions',
              body: 'Choose a real, fixable weakness and show the action you took.',
              examples: ['I used to speak too fast in meetings. I now pause and ask for questions.'],
            },
            {
              title: 'Questions you ask',
              body: 'Ask about the team, success measures or growth — never only salary.',
              examples: ['What does success look like in the first three months?', 'How is the team structured?'],
            },
          ],
          keyPhrases: ['In my previous role …', 'The result was …', 'I would bring …'],
          practice: [
            { prompt: 'Answer "Tell me about yourself" for a job you want.', hint: 'Present, past, future.' },
            { prompt: 'Give one STAR answer about teamwork.', hint: 'Situation, Task, Action, Result.' },
          ],
        },
      },
      {
        slug: 'presentations',
        title: 'Presentations that Land',
        summary: 'Open strong, stay structured, close with a call to action.',
        type: 'lesson',
        order: 3,
        xp: 25,
        minutes: 9,
        premium: true,
        content: {
          objectives: ['Open with a hook', 'Use a 3-part structure', 'Handle questions'],
          sections: [
            {
              title: 'Open with a hook',
              body: 'A number, a question or a short story beats "Today I will talk about".',
              examples: ['What if every student could afford coaching?', 'Last year we lost 30% of customers.'],
            },
            {
              title: 'Three-part structure',
              body: 'Tell them what you will say, say it, then say what you said.',
              examples: ['I will cover three things: the problem, our plan, and the results.'],
            },
            {
              title: 'Handling questions',
              body: 'Repeat the question, answer briefly, check if it helped.',
              examples: ['So you are asking about cost. The answer is … Does that answer your question?'],
            },
          ],
          keyPhrases: ['Let me start with …', 'Moving on to …', 'To conclude …'],
          practice: [
            { prompt: 'Give a 2-minute presentation on a topic you know well.', hint: 'Hook, three points, conclusion.' },
          ],
        },
      },
      {
        slug: 'public-speaking',
        title: 'Public Speaking & Stage Confidence',
        summary: 'Voice, pace, pauses and managing nervousness.',
        type: 'lesson',
        order: 4,
        xp: 25,
        minutes: 9,
        premium: true,
        content: {
          objectives: ['Control pace and pauses', 'Project your voice', 'Handle nervousness'],
          sections: [
            {
              title: 'Pace and pauses',
              body: 'Slow down 20% and pause after important points. Pauses sound confident.',
              examples: ['Our results doubled. (pause) And here is how.'],
            },
            {
              title: 'Voice projection',
              body: 'Speak from the chest, not the throat. End sentences down, not up.',
              examples: ['Practice: "We are ready." — end with a falling tone.'],
            },
            {
              title: 'Nervousness routine',
              body: 'Breathe 4-4-4, name your first sentence, then look at one friendly face.',
              examples: ['Inhale 4, hold 4, exhale 4 — three times before you speak.'],
            },
          ],
          keyPhrases: ['Take your time.', 'Here is the key point.', 'Thank you for your attention.'],
          practice: [
            { prompt: 'Speak for 60 seconds with a clear pause after each key point.', hint: 'Pause, breathe, continue.' },
          ],
        },
      },
    ] as LessonSeed[],
  },
];

type VocabSeed = {
  word: string;
  meaning: string;
  t: Record<string, string>;
  pronunciation: string;
  pos: string;
  example: string;
  synonyms: string[];
  antonyms: string[];
  level: string;
};

const V = (
  word: string,
  meaning: string,
  pronunciation: string,
  pos: string,
  example: string,
  synonyms: string[],
  antonyms: string[],
  level: string,
  t: Record<string, string>,
): VocabSeed => ({ word, meaning, pronunciation, pos, example, synonyms, antonyms, level, t });

export const vocabulary: VocabSeed[] = [
  V('hello', 'A word you say when you meet someone', 'huh-LOH', 'interjection', 'Hello! How are you today?', ['hi', 'greetings'], ['goodbye'], 'Beginner', { hi: 'नमस्ते', te: 'నమస్కారం', ta: 'வணக்கம்', kn: 'ನಮಸ್ಕಾರ', ml: 'ഹലോ' }),
  V('thank you', 'Words you use to show gratitude', 'THANK yoo', 'phrase', 'Thank you for your help.', ['thanks', 'grateful'], [], 'Beginner', { hi: 'धन्यवाद', te: 'ధన్యవాదాలు', ta: 'நன்றி', kn: 'ಧನ್ಯವಾದ', ml: 'നന്ദി' }),
  V('please', 'A polite word used when asking', 'pleez', 'adverb', 'Could you help me, please?', ['kindly'], [], 'Beginner', { hi: 'कृपया', te: 'దయచేసి', ta: 'தயவுசெய்து', kn: 'ದಯವಿಟ್ಟು', ml: 'ദയവായി' }),
  V('water', 'The clear liquid we drink', 'WAW-ter', 'noun', 'I drink two litres of water every day.', ['liquid'], [], 'Beginner', { hi: 'पानी', te: 'నీరు', ta: 'தண்ணீர்', kn: 'ನೀರು', ml: 'വെള്ളം' }),
  V('food', 'What people eat', 'food', 'noun', 'South Indian food is delicious.', ['meal', 'cuisine'], [], 'Beginner', { hi: 'खाना', te: 'ఆహారం', ta: 'உணவு', kn: 'ಆಹಾರ', ml: 'ഭക്ഷണം' }),
  V('friend', 'A person you like and trust', 'frend', 'noun', 'My friend helped me practise English.', ['companion', 'buddy'], ['enemy'], 'Beginner', { hi: 'दोस्त', te: 'స్నేహితుడు', ta: 'நண்பன்', kn: 'ಸ್ನೇಹಿತ', ml: 'സുഹൃത്ത്' }),
  V('family', 'Parents, children and relatives', 'FAM-uh-lee', 'noun', 'I live with my family in Pune.', ['relatives', 'household'], [], 'Beginner', { hi: 'परिवार', te: 'కుటుంబం', ta: 'குடும்பம்', kn: 'ಕುಟುಂಬ', ml: 'കുടുംബം' }),
  V('school', 'A place where children learn', 'skool', 'noun', 'My school is near the bus stand.', ['academy'], [], 'Beginner', { hi: 'स्कूल', te: 'పాఠశాల', ta: 'பள்ளி', kn: 'ಶಾಲೆ', ml: 'സ്കൂൾ' }),
  V('teacher', 'A person who teaches', 'TEE-cher', 'noun', 'My English teacher is very patient.', ['instructor', 'tutor'], ['student'], 'Beginner', { hi: 'शिक्षक', te: 'ఉపాధ్యాయుడు', ta: 'ஆசிரியர்', kn: 'ಶಿಕ್ಷಕ', ml: 'അധ്യാപകൻ' }),
  V('book', 'Pages with words you read', 'buk', 'noun', 'I read a book before sleeping.', ['novel', 'text'], [], 'Beginner', { hi: 'किताब', te: 'పుస్తకం', ta: 'புத்தகம்', kn: 'ಪುಸ್ತಕ', ml: 'പുസ്തകം' }),
  V('morning', 'The early part of the day', 'MOR-ning', 'noun', 'I study English every morning.', ['dawn'], ['evening'], 'Beginner', { hi: 'सुबह', te: 'ఉదయం', ta: 'காலை', kn: 'ಬೆಳಿಗ್ಗೆ', ml: 'രാവിലെ' }),
  V('market', 'A place where things are sold', 'MAR-kit', 'noun', 'We buy vegetables at the market.', ['bazaar', 'store'], [], 'Beginner', { hi: 'बाज़ार', te: 'మార్కెట్', ta: 'சந்தை', kn: 'ಮಾರುಕಟ್ಟೆ', ml: 'മാർക്കറ്റ്' }),
  V('money', 'Coins and notes used to buy things', 'MUN-ee', 'noun', 'I saved money for a new laptop.', ['cash', 'funds'], [], 'Beginner', { hi: 'पैसा', te: 'డబ్బు', ta: 'பணம்', kn: 'ಹಣ', ml: 'പണം' }),
  V('happy', 'Feeling good and pleased', 'HAP-ee', 'adjective', 'I am happy with my progress.', ['glad', 'cheerful'], ['sad', 'unhappy'], 'Beginner', { hi: 'खुश', te: 'సంతోషం', ta: 'மகிழ்ச்சி', kn: 'ಸಂತೋಷ', ml: 'സന്തോഷം' }),
  V('question', 'Something you ask', 'KWES-chun', 'noun', 'May I ask a question?', ['query', 'doubt'], ['answer'], 'Beginner', { hi: 'सवाल', te: 'ప్రశ్న', ta: 'கேள்வி', kn: 'ಪ್ರಶ್ನೆ', ml: 'ചോദ്യം' }),
  V('answer', 'A reply to a question', 'AN-ser', 'noun', 'Your answer was correct.', ['reply', 'response'], ['question'], 'Beginner', { hi: 'जवाब', te: 'సమాధానం', ta: 'பதில்', kn: 'ಉತ್ತರ', ml: 'ഉത്തരം' }),
  V('practice', 'Doing something again to improve', 'PRAK-tis', 'noun', 'Daily practice builds fluency.', ['training', 'rehearsal'], ['neglect'], 'Beginner', { hi: 'अभ्यास', te: 'సాధన', ta: 'பயிற்சி', kn: 'ಅಭ್ಯಾಸ', ml: 'പരിശീലനം' }),
  V('important', 'Something that matters a lot', 'im-POR-tunt', 'adjective', 'It is important to speak every day.', ['significant', 'vital'], ['minor', 'trivial'], 'Elementary', { hi: 'महत्वपूर्ण', te: 'ముఖ్యమైన', ta: 'முக்கியமான', kn: 'ಮುಖ್ಯ', ml: 'പ്രധാനം' }),
  V('improve', 'To become better', 'im-PROOV', 'verb', 'I want to improve my pronunciation.', ['enhance', 'develop'], ['worsen'], 'Elementary', { hi: 'सुधारना', te: 'మెరుగుపరచు', ta: 'மேம்படுத்து', kn: 'ಸುಧಾರಿಸು', ml: 'മെച്ചപ്പെടുത്തുക' }),
  V('confident', 'Sure about your ability', 'KON-fi-dent', 'adjective', 'She is confident when she speaks.', ['assured', 'self-reliant'], ['shy', 'doubtful'], 'Intermediate', { hi: 'आत्मविश्वासी', te: 'ఆత్మవిశ్వాసం', ta: 'நம்பிக்கையான', kn: 'ಆತ್ಮವಿಶ್ವಾಸ', ml: 'ആത്മവിശ്വാസം' }),
  V('opportunity', 'A good chance to do something', 'op-er-TYOO-ni-tee', 'noun', 'This job is a great opportunity.', ['chance', 'opening'], [], 'Intermediate', { hi: 'अवसर', te: 'అవకాశం', ta: 'வாய்ப்பு', kn: 'ಅವಕಾಶ', ml: 'അവസരം' }),
  V('experience', 'Knowledge from doing something', 'ik-SPEER-ee-uns', 'noun', 'I have two years of teaching experience.', ['practice', 'exposure'], ['inexperience'], 'Intermediate', { hi: 'अनुभव', te: 'అనుభవం', ta: 'அனுபவம்', kn: 'ಅನುಭವ', ml: 'അനുഭവം' }),
  V('conversation', 'A talk between people', 'kon-ver-SAY-shun', 'noun', 'We had a long conversation in English.', ['discussion', 'dialogue'], ['silence'], 'Intermediate', { hi: 'बातचीत', te: 'సంభాషణ', ta: 'உரையாடல்', kn: 'ಸಂಭಾಷಣೆ', ml: 'സംഭാഷണം' }),
  V('vocabulary', 'The words you know', 'voh-KAB-yuh-lair-ee', 'noun', 'Reading builds your vocabulary.', ['wordlist', 'lexicon'], [], 'Intermediate', { hi: 'शब्दावली', te: 'పదజాలం', ta: 'சொல்லகராதி', kn: 'ಪದಸಂಪತ್ತು', ml: 'പദസമ്പത്ത്' }),
  V('journey', 'Travel from one place to another', 'JUR-nee', 'noun', 'My English journey started in school.', ['trip', 'voyage'], [], 'Intermediate', { hi: 'सफर', te: 'ప్రయాణం', ta: 'பயணம்', kn: 'ಪ್ರಯಾಣ', ml: 'യാത്ര' }),
  V('beautiful', 'Very pleasant to look at', 'BYOO-ti-ful', 'adjective', 'The beach was beautiful at sunset.', ['lovely', 'gorgeous'], ['ugly'], 'Elementary', { hi: 'सुंदर', te: 'అందమైన', ta: 'அழகான', kn: 'ಸುಂದರ', ml: 'സുന്ദരം' }),
  V('feedback', 'Comments that help you improve', 'FEED-bak', 'noun', 'Thank you for the honest feedback.', ['review', 'response'], [], 'Advanced', { hi: 'प्रतिक्रिया', te: 'అభిప్రాయం', ta: 'கருத்து', kn: 'ಪ್ರತಿಕ್ರಿಯೆ', ml: 'പ്രതികരണം' }),
  V('deadline', 'The final date to finish something', 'DED-line', 'noun', 'The deadline is Friday evening.', ['due date', 'cutoff'], [], 'Advanced', { hi: 'समय-सीमा', te: 'గడువు', ta: 'காலக்கெடு', kn: 'ಗಡುವು', ml: 'സമയപരിധി' }),
  V('responsibility', 'A duty you must take care of', 'ri-spon-si-BIL-i-tee', 'noun', 'Handling clients is my responsibility.', ['duty', 'obligation'], [], 'Advanced', { hi: 'जिम्मेदारी', te: 'బాధ్యత', ta: 'பொறுப்பு', kn: 'ಜವಾಬ್ದಾರಿ', ml: 'ഉത്തരവാദിത്തം' }),
  V('achieve', 'To reach a goal after effort', 'uh-CHEEV', 'verb', 'You can achieve fluency with practice.', ['accomplish', 'attain'], ['fail'], 'Advanced', { hi: 'हासिल करना', te: 'సాధించు', ta: 'அடை', kn: 'ಸಾಧಿಸು', ml: 'നേടുക' }),
  V('punctual', 'On time for work or meetings', 'PUNK-choo-ul', 'adjective', 'She is always punctual for standups.', ['prompt', 'timely'], ['late'], 'Advanced', { hi: 'समयनिष्ठ', te: 'సమయపాలన', ta: 'நேரத்திற்கு', kn: 'ಸಮಯಪಾಲನೆ', ml: 'സമയനിഷ്ഠ' }),
  V('negotiate', 'To discuss to reach an agreement', 'ni-GOH-shee-ate', 'verb', 'We negotiated a better salary.', ['bargain', 'discuss'], ['dictate'], 'Advanced', { hi: 'बातचीत करना', te: 'చర్చించు', ta: 'பேச்சுவார்த்தை', kn: 'ಚರ್ಚೆ', ml: 'ചർച്ച' }),
];

export const quizzes = [
  {
    slug: 'quiz-greetings',
    lessonSlug: 'greetings-and-introductions',
    title: 'Greetings & Introductions Quiz',
    level: 'Beginner',
    questions: [
      { q: 'Choose the best greeting at 9 a.m.', options: ['Good night', 'Good morning', 'Good evening'], answer: 1, explain: 'Morning greetings are used until around noon.' },
      { q: 'Complete: "I ___ from Hyderabad."', options: ['am', 'is', 'are'], answer: 0, explain: 'Use "am" with I.' },
      { q: 'Someone says "How are you?" Best reply:', options: ['I am fine, thank you.', 'I am 22 years old.', 'Yes, I am.'], answer: 0, explain: 'Answer the question, then ask back.' },
      { q: 'Which is a polite introduction?', options: ['My name Anil.', 'My name is Anil.', 'Name is Anil.'], answer: 1, explain: 'English needs the verb "is".' },
      { q: 'Choose the correct sentence.', options: ['Nice to meet you.', 'Nice meet you.', 'Nice meeting to you.'], answer: 0, explain: '"Nice to meet you" is the standard phrase.' },
    ],
  },
  {
    slug: 'quiz-simple-sentences',
    lessonSlug: 'simple-sentences',
    title: 'Simple Sentences Quiz',
    level: 'Beginner',
    questions: [
      { q: 'Which sentence is correct?', options: ['Rice I eat daily.', 'I eat rice daily.', 'Eat I rice daily.'], answer: 1, explain: 'Subject comes before the verb in English.' },
      { q: 'Choose the correct negative.', options: ['He do not like tea.', 'He does not like tea.', 'He not likes tea.'], answer: 1, explain: 'Use "does not" with he/she/it.' },
      { q: 'Make a question:', options: ['You speak English?', 'Do you speak English?', 'Speak you English?'], answer: 1, explain: 'Questions need do/does at the start.' },
      { q: 'She ___ to college every day.', options: ['go', 'goes', 'going'], answer: 1, explain: 'Add -es for he/she/it in present simple.' },
      { q: 'Pick the correct plural.', options: ['These are my book.', 'This are my books.', 'These are my books.'], answer: 2, explain: 'Use "these" with plural nouns.' },
    ],
  },
  {
    slug: 'quiz-tenses',
    lessonSlug: 'present-simple-vs-continuous',
    title: 'Present Tenses Quiz',
    level: 'Elementary',
    questions: [
      { q: 'I ___ coffee every morning.', options: ['drink', 'am drinking', 'drinks'], answer: 0, explain: 'Habits use present simple.' },
      { q: 'Right now she ___ on the phone.', options: ['talks', 'is talking', 'talk'], answer: 1, explain: 'Actions happening now use present continuous.' },
      { q: 'Which word signals present continuous?', options: ['usually', 'at the moment', 'never'], answer: 1, explain: '"At the moment" means now.' },
      { q: 'He ___ to work by train.', options: ['go', 'goes', 'is go'], answer: 1, explain: 'Add -es with he.' },
      { q: 'They ___ outside at the moment.', options: ['wait', 'are waiting', 'waits'], answer: 1, explain: 'Plural subject + are + -ing.' },
    ],
  },
  {
    slug: 'quiz-interview',
    lessonSlug: 'interview-mastery',
    title: 'Interview English Quiz',
    level: 'Advanced',
    questions: [
      { q: 'What does STAR stand for?', options: ['Skill, Task, Aim, Result', 'Situation, Task, Action, Result', 'Story, Time, Answer, Review'], answer: 1, explain: 'STAR = Situation, Task, Action, Result.' },
      { q: 'Best answer to "What is your weakness?"', options: ['I have no weakness.', 'I sometimes speak too fast, so I now pause.', 'I am bad at everything.'], answer: 1, explain: 'Name a real weakness plus your action.' },
      { q: 'Which is a strong question to ask the interviewer?', options: ['Can I leave early?', 'What does success look like in 3 months?', 'How much holiday do I get?'], answer: 1, explain: 'Ask about impact and expectations.' },
      { q: 'Choose the professional closing.', options: ['Thanks, bye.', 'Thank you for your time. I look forward to hearing from you.', 'Ok done.'], answer: 1, explain: 'Professional closings are complete and polite.' },
      { q: 'Polite disagreement starts with:', options: ['You are wrong.', 'I see your point, however …', 'No, that is bad.'], answer: 1, explain: 'Acknowledge, then add your view.' },
    ],
  },
];

export const scenarios = [
  { id: 'introduce-yourself', title: 'Introduce Yourself', icon: '👋', level: 'Beginner', prompt: 'Introduce yourself in 4-5 sentences: your name, where you live, what you do, and why you are learning English.', tips: ['Start with a greeting', 'Add one detail to each sentence'] },
  { id: 'daily-routine', title: 'Daily Routine', icon: '⏰', level: 'Beginner', prompt: 'Describe your daily routine from morning to night using present simple.', tips: ['Use time words: first, then, after that', 'Use I wake up / I go / I study'] },
  { id: 'talking-with-friends', title: 'Talking with Friends', icon: '🧑‍🤝‍🧑', level: 'Beginner', prompt: 'Your friend invites you to a movie tonight. Accept, ask two questions, and suggest a time.', tips: ['Accept politely', 'Ask what time and where'] },
  { id: 'college-conversation', title: 'College Conversation', icon: '🎓', level: 'Elementary', prompt: 'Talk to a classmate about an assignment you did not understand. Ask for help and offer to help them in return.', tips: ['Explain the problem clearly', 'Offer something back'] },
  { id: 'shopping', title: 'Shopping', icon: '🛍️', level: 'Beginner', prompt: 'You are in a clothes shop. Ask for a size, the price, and a small discount.', tips: ['Use Could I / Do you have', 'Ask politely for a discount'] },
  { id: 'restaurant', title: 'At a Restaurant', icon: '🍽️', level: 'Elementary', prompt: 'Order a meal, ask about a vegetarian option, and ask for the bill.', tips: ['I would like …', 'Could I have the bill, please?'] },
  { id: 'travel', title: 'Travel & Airport', icon: '✈️', level: 'Elementary', prompt: 'You are at the airport. Ask where the gate is, whether your flight is delayed, and for a window seat.', tips: ['Excuse me, could you tell me …?', 'Ask about the delay politely'] },
  { id: 'workplace', title: 'Workplace', icon: '💼', level: 'Intermediate', prompt: 'Tell your manager that a task will be late and propose a new deadline.', tips: ['Give a reason', 'Offer a solution'] },
  { id: 'interview', title: 'Job Interview', icon: '🤝', level: 'Advanced', prompt: 'Answer: "Tell me about yourself and why you want this role."', tips: ['Present → past → future', 'Give one proof point'] },
  { id: 'public-speaking', title: 'Public Speaking', icon: '🎤', level: 'Advanced', prompt: 'Give a one-minute talk on "Why every student should learn English".', tips: ['Hook, three points, conclusion', 'Pause after key points'] },
];

export const readingPassages = [
  {
    slug: 'read-morning-routine',
    title: 'A Morning in Mysuru',
    level: 'Beginner',
    text: `Meera wakes up at six o'clock every morning. She drinks a glass of warm water and goes for a short walk near her house. At seven, she makes breakfast for her family. She usually cooks idli and chutney. After breakfast, she practises English for ten minutes with her phone. She reads one page aloud and records her voice. Then she takes the bus to her college. Meera says, "Ten minutes every day is better than two hours once a week."`,
    questions: [
      { q: 'What time does Meera wake up?', options: ['Five o’clock', 'Six o’clock', 'Seven o’clock'], answer: 1 },
      { q: 'How long does she practise English?', options: ['Ten minutes', 'Two hours', 'One hour'], answer: 0 },
      { q: 'What is her main idea?', options: ['Practice must be long', 'Small daily practice works best', 'Only grammar matters'], answer: 1 },
    ],
  },
  {
    slug: 'read-office-meeting',
    title: 'The Monday Meeting',
    level: 'Intermediate',
    text: `Every Monday at 9:30, the design team meets for twenty minutes. Each person shares one win, one problem and one plan. Last week, Arun reported that the client wanted the report earlier. The team agreed to move the deadline to Wednesday and to divide the work. Although the schedule was tight, nobody had to work on the weekend because the plan was clear. The manager said the short meeting saved them two hours of confusion.`,
    questions: [
      { q: 'How long is the meeting?', options: ['Twenty minutes', 'Two hours', 'All morning'], answer: 0 },
      { q: 'What does each person share?', options: ['A win, a problem and a plan', 'Only problems', 'Their salary'], answer: 0 },
      { q: 'Why did nobody work on the weekend?', options: ['The client cancelled', 'The plan was clear', 'The meeting was cancelled'], answer: 1 },
    ],
  },
  {
    slug: 'read-interview-story',
    title: 'Priya’s First Interview',
    level: 'Advanced',
    text: `Priya had prepared her answers, but her voice shook when she entered the room. Instead of rushing, she took one slow breath and greeted the panel. When they asked about teamwork, she used the STAR method: a situation from her college festival, the task she owned, the action she took and the result — two sponsors signed in five days. The panel nodded. Later she realised that structure, not perfect grammar, had carried her through the interview.`,
    questions: [
      { q: 'What helped Priya in the interview?', options: ['Perfect grammar', 'A clear structure', 'Speaking very fast'], answer: 1 },
      { q: 'What result did she mention?', options: ['Two sponsors signed', 'She won a prize', 'She got promoted'], answer: 0 },
      { q: 'What did she do before answering?', options: ['Took a slow breath', 'Left the room', 'Called her friend'], answer: 0 },
    ],
  },
];

export const listeningClips = [
  {
    slug: 'listen-coffee-order',
    title: 'Ordering Coffee',
    level: 'Beginner',
    script: 'Good morning. Could I have one medium coffee, please? No sugar. And one veg sandwich. How much is that? Thank you.',
    questions: [
      { q: 'What drink did the speaker order?', options: ['Tea', 'Coffee', 'Juice'], answer: 1 },
      { q: 'How much sugar?', options: ['One spoon', 'Two spoons', 'No sugar'], answer: 2 },
    ],
  },
  {
    slug: 'listen-bus-stand',
    title: 'At the Bus Stand',
    level: 'Beginner',
    script: 'Excuse me, is this the bus to the railway station? The next bus leaves at ten fifteen. It takes about twenty minutes. Thank you very much.',
    questions: [
      { q: 'Where is the bus going?', options: ['The airport', 'The railway station', 'The market'], answer: 1 },
      { q: 'When does the next bus leave?', options: ['Ten fifteen', 'Ten fifty', 'Nine fifteen'], answer: 0 },
    ],
  },
  {
    slug: 'listen-project-update',
    title: 'Project Update',
    level: 'Intermediate',
    script: 'Quick update on the client project. The design is finished, but testing is delayed by two days because one feature failed. We will fix it on Tuesday and share the report on Wednesday morning. Please let me know if you need anything else.',
    questions: [
      { q: 'What is delayed?', options: ['Design', 'Testing', 'Invoices'], answer: 1 },
      { q: 'When will the report be shared?', options: ['Tuesday evening', 'Wednesday morning', 'Friday'], answer: 1 },
    ],
  },
  {
    slug: 'listen-announcement',
    title: 'College Announcement',
    level: 'Intermediate',
    script: 'Attention students. The library will close at four today because of maintenance. Books can be returned at the front desk until five. The reading room reopens tomorrow at nine. Sorry for the inconvenience.',
    questions: [
      { q: 'Why is the library closing early?', options: ['A holiday', 'Maintenance', 'An exam'], answer: 1 },
      { q: 'When does the reading room reopen?', options: ['Tomorrow at nine', 'Today at five', 'Tomorrow at four'], answer: 0 },
    ],
  },
];

export const writingPrompts = [
  { slug: 'write-introduction', title: 'Introduce yourself', prompt: 'Write a short paragraph (60-80 words) introducing yourself: name, place, study or work, and one goal.', minWords: 60, level: 'Beginner', tips: ['Use present simple', 'Add one detail per sentence'] },
  { slug: 'write-daily-routine', title: 'My daily routine', prompt: 'Describe your weekday routine in 80-100 words. Use time words: first, then, after that, finally.', minWords: 80, level: 'Beginner', tips: ['Use present simple', 'Include times'] },
  { slug: 'write-email-leave', title: 'Email for leave', prompt: 'Write a short email to your manager asking for two days of leave. Include a reason, your plan for pending work and a polite closing.', minWords: 70, level: 'Intermediate', tips: ['Subject line', 'One clear request'] },
  { slug: 'write-opinion', title: 'Opinion paragraph', prompt: 'Should students learn English from class one? Write 100-120 words with your opinion and two reasons.', minWords: 100, level: 'Advanced', tips: ['State opinion', 'Two reasons', 'Conclusion'] },
];

export const achievementDefs = [
  { code: 'first_lesson', title: 'First Step', description: 'Complete your first lesson', icon: '🌱' },
  { code: 'five_lessons', title: 'Momentum', description: 'Complete 5 lessons', icon: '🚀' },
  { code: 'first_speaking', title: 'Brave Speaker', description: 'Finish your first speaking session', icon: '🎙️' },
  { code: 'ten_speaking', title: 'Voice Found', description: 'Finish 10 speaking sessions', icon: '🔊' },
  { code: 'streak_3', title: 'Three Day Streak', description: 'Learn three days in a row', icon: '🔥' },
  { code: 'streak_7', title: 'Week Warrior', description: 'Learn seven days in a row', icon: '🏆' },
  { code: 'vocab_10', title: 'Word Collector', description: 'Save 10 vocabulary words', icon: '📚' },
  { code: 'grammar_5', title: 'Grammar Fixer', description: 'Run 5 grammar corrections', icon: '✍️' },
];

export const tutorModes = [
  { id: 'friendly_teacher', title: 'Friendly Teacher', description: 'Patient explanations at your level', icon: '🧑‍🏫' },
  { id: 'speaking_partner', title: 'Speaking Partner', description: 'Natural chat, gentle corrections', icon: '💬' },
  { id: 'grammar_teacher', title: 'Grammar Teacher', description: 'Focused on rules and fixes', icon: '📐' },
  { id: 'interview_coach', title: 'Interview Coach', description: 'Practice real interview answers', icon: '💼' },
];
