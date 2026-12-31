import type { PracticeQuestion } from './types';
import { elearnPublic } from '@/lib/elearnApi';

export interface AiLink {
  label: string;
  to: string;
}

export interface AiReply {
  text: string;
  links?: AiLink[];
  /** Quiz question waiting for the pupil's answer, or null when none is pending. */
  nextQuiz: PracticeQuestion | null;
}

interface TopicRule {
  pattern: RegExp;
  text: string;
  links?: AiLink[];
}

const QUIZ_REQUEST =
  /\b(quiz me|start (a )?quiz|give me (a )?(quick )?quiz|test me|ask me (a )?question|practice question|another question)\b/i;

const quizText = (question: PracticeQuestion) => {
  const options = question.options
    .map((option, index) => `   ${String.fromCharCode(65 + index)}. ${option}`)
    .join('\n');
  return (
    `🧠 Quick quiz — ${question.subjectName ?? question.subjectSlug} · ${question.topic}\n\n` +
    `${question.question}\n\n${options}\n\n` +
    `Reply with A, B, C or D. Say “skip” for another question or “stop quiz” to finish.`
  );
};

/** Returns the zero-based option index if the pupil's message answers the quiz, else null. */
const pickAnswer = (input: string, question: PracticeQuestion): number | null => {
  const trimmed = input.trim().toLowerCase();
  const letter = trimmed.match(/^(?:option\s+|answer\s+|it(?:'s| is)\s+)?([a-d])(?:\s*[).\-:]|\s|$)/);
  if (letter) return letter[1].charCodeAt(0) - 97;
  const exact = question.options.findIndex(
    (option) => option.trim().toLowerCase() === trimmed.replace(/[.?!]+$/, ''),
  );
  return exact >= 0 ? exact : null;
};

const TOPICS: TopicRule[] = [
  {
    pattern: /simultaneous|substitution method|elimination method/,
    text:
      'Here is a simple routine for simultaneous equations:\n\n' +
      '1. Rearrange both equations into the form ax + by = c.\n' +
      '2. If one equation already has x or y alone (like y = 2x + 1), use substitution: replace that letter in the other equation.\n' +
      '3. Otherwise look for matching coefficients and add or subtract the equations to eliminate a letter.\n' +
      '4. Solve for the remaining letter, then substitute back to find the other.\n' +
      '5. Check both values in the original equations.\n\n' +
      'Worked example: x + y = 10 and x − y = 2. Add the equations: 2x = 12 → x = 6. Then y = 10 − 6 = 4.',
    links: [
      { label: '🎬 Video: Solving simultaneous equations', to: '/elearning/videos/solving-simultaneous-equations-substitution' },
      { label: '💬 Pupil Q&A on this topic', to: '/elearning/questions/how-do-i-solve-simultaneous-equations-quickly' },
    ],
  },
  {
    pattern: /photosynthesis|chlorophyll|light reaction|dark reaction|calvin cycle/,
    text:
      'Photosynthesis is how green plants make their own food:\n\n' +
      '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (using light energy and chlorophyll).\n\n' +
      '• Light-dependent stage (thylakoid): light splits water — photolysis — releasing oxygen and producing ATP and NADPH.\n' +
      '• Light-independent stage / Calvin cycle (stroma): CO₂ is fixed using ATP and NADPH to form glucose.\n\n' +
      'Exam tip: the oxygen released comes from water, not from carbon dioxide.',
    links: [
      { label: '🎬 Video: Photosynthesis light & dark reactions', to: '/elearning/videos/photosynthesis-light-and-dark-reactions' },
      { label: '🧪 Practise Biology questions', to: '/elearning/practice/neco-biology-drill' },
    ],
  },
  {
    pattern: /osmosis|diffusion/,
    text:
      'Think of it this way:\n\n' +
      '• Diffusion = movement of ANY particles (gas or liquid) from a region of higher concentration to lower concentration. Example: perfume spreading across a room.\n' +
      '• Osmosis = a special case of diffusion — ONLY water moves through a semi-permeable membrane from a dilute solution to a concentrated one. Example: water entering a root hair cell.\n\n' +
      'Memory hook: osmosis is “water only, through a membrane”.',
    links: [
      { label: '💬 Osmosis vs diffusion explained', to: '/elearning/questions/difference-between-osmosis-and-diffusion' },
      { label: '📘 Lesson: Cell structure & functions', to: '/elearning/lessons/cell-structure-and-functions' },
    ],
  },
  {
    pattern: /algebra|like terms|simplif|expression/,
    text:
      'Simplifying algebraic expressions is all about like terms:\n\n' +
      '1. Like terms have exactly the same letter part — 4x and −7x are like terms, but 4x and 4y are not.\n' +
      '2. Group the like terms together.\n' +
      '3. Add or subtract their coefficients.\n\n' +
      'Example: 6x + 4y − 2x + 3y = (6x − 2x) + (4y + 3y) = 4x + 7y.\n\n' +
      'To evaluate an expression, replace each letter with its value and follow BODMAS: for x = 4, 3x − 5 = 3(4) − 5 = 7.',
    links: [
      { label: '📘 Lesson: Algebraic expressions', to: '/elearning/lessons/algebraic-expressions-notation-and-simplification' },
      { label: '🧪 WAEC Mathematics drill', to: '/elearning/practice/waec-maths-drill' },
    ],
  },
  {
    pattern: /linear equation|solve for x|one variable/,
    text:
      'Golden rule: whatever you do to one side of an equation, do exactly the same to the other side.\n\n' +
      'Example: solve 3(x − 2) = 15.\n' +
      '1. Expand the bracket: 3x − 6 = 15.\n' +
      '2. Add 6 to both sides: 3x = 21.\n' +
      '3. Divide both sides by 3: x = 7.\n' +
      '4. Check: 3(7 − 2) = 3 × 5 = 15 ✓.',
    links: [
      { label: '📘 Lesson: Linear equations in one variable', to: '/elearning/lessons/linear-equations-in-one-variable' },
    ],
  },
  {
    pattern: /balanc\w* .*equation|chemical equation|stoichiometr/,
    text:
      'Try the inspection method to balance chemical equations:\n\n' +
      '1. Write the correct formulae for reactants and products.\n' +
      '2. Balance metals first, then non-metals (other than H and O).\n' +
      '3. Balance hydrogen next, and oxygen last.\n' +
      '4. Count every atom on both sides after each change.\n\n' +
      'Example: H₂ + O₂ → H₂O becomes 2H₂ + O₂ → 2H₂O.',
    links: [
      { label: '🎬 Video: Balancing chemical equations easily', to: '/elearning/videos/balancing-chemical-equations' },
      { label: '💬 Pupil Q&A: balancing equations', to: '/elearning/questions/how-to-balance-chemical-equations' },
    ],
  },
  {
    pattern: /\bacids?\b|\bbases?\b|\bph\b|neutralis|neutraliz|\bsalts?\b/,
    text:
      'Quick summary of acids, bases and salts:\n\n' +
      '• An acid donates a proton (H⁺); in water it produces H₃O⁺. A base accepts H⁺; an alkali produces OH⁻ in water.\n' +
      '• pH: below 7 is acidic, 7 is neutral, above 7 is basic (at 25 °C).\n' +
      '• Neutralisation: acid + base → salt + water. Example: HCl + NaOH → NaCl + H₂O.\n' +
      '• Soluble salts: acid + base / carbonate / metal. Insoluble salts (e.g. PbSO₄): precipitation.',
    links: [
      { label: '📘 Lesson: Acids, bases and salts', to: '/elearning/lessons/acids-bases-and-salts' },
    ],
  },
  {
    pattern: /demand|supply|equilibrium|market price/,
    text:
      'Demand and supply in a nutshell:\n\n' +
      '• Law of demand: as price rises, quantity demanded falls (downward-sloping curve).\n' +
      '• Law of supply: as price rises, quantity supplied rises (upward-sloping curve).\n' +
      '• A change in price moves you ALONG the curve; a change in income, tastes or technology SHIFTS the whole curve.\n' +
      '• Equilibrium is where quantity demanded = quantity supplied. Above it → surplus; below it → shortage.',
    links: [
      { label: '📘 Lesson: Demand, supply & equilibrium', to: '/elearning/lessons/demand-and-supply' },
      { label: '🎬 Video: Demand & supply graphs', to: '/elearning/videos/demand-supply-graphs-explained' },
    ],
  },
  {
    pattern: /summary|summaris|summariz|comprehension/,
    text:
      'How to score full marks on summary and comprehension questions:\n\n' +
      '1. Read the question first, then skim the passage for the main idea.\n' +
      '2. Underline only the sections the question asks about.\n' +
      '3. Write each point as a short, complete sentence in your own words — no lifting whole sentences.\n' +
      '4. Give exactly the number of points requested, with no repetition.\n\n' +
      'For comprehension vocabulary, choose the option that fits the passage’s context — not just the most common dictionary meaning.',
    links: [
      { label: '📘 Lesson: Comprehension strategies', to: '/elearning/lessons/detailed-reading-comprehension-strategies' },
      { label: '🎬 Video: Writing a good summary answer', to: '/elearning/videos/how-to-write-a-good-summary' },
      { label: '📰 Guide: Summary questions in English', to: '/elearning/news/how-to-answer-summary-questions-in-english' },
    ],
  },
  {
    pattern: /\bcells?\b|mitochondri|organelle|ribosome|cell membrane/,
    text:
      'Key facts about cells:\n\n' +
      '• Mitochondria release energy through respiration (ATP).\n' +
      '• Ribosomes synthesise proteins.\n' +
      '• Plant cells have a cellulose cell wall, chloroplasts and a large central vacuole; animal cells do not.\n' +
      '• Diffusion = any particles, high → low concentration. Osmosis = water only, through a semi-permeable membrane, dilute → concentrated. Active transport uses ATP to move substances against the gradient.',
    links: [
      { label: '📘 Lesson: Cell structure and functions', to: '/elearning/lessons/cell-structure-and-functions' },
    ],
  },
  {
    pattern: /newton|inertia|\bforce\b|\bf\s*=\s*ma\b|free[- ]body/,
    text:
      'Forces made simple:\n\n' +
      '• Force is a push or pull, measured in newtons (N). It is a vector.\n' +
      '• Newton’s first law: a body stays at rest or in uniform motion in a straight line unless a net external force acts on it. This resistance to change in motion is inertia, and mass measures inertia.\n' +
      '• Newton’s second law: F = ma. Example: a 5 kg mass accelerating at 2 m/s² needs F = 5 × 2 = 10 N.\n' +
      '• Balanced forces → zero net force → constant velocity.',
    links: [
      { label: '📘 Lesson: Force & Newton’s first law', to: '/elearning/lessons/force-and-newton-first-law' },
    ],
  },
  {
    pattern: /computer|hardware|input device|output device|\bcpu\b|software/,
    text:
      'Computer fundamentals at a glance:\n\n' +
      '• Input devices send data in: keyboard, mouse, scanner, microphone, joystick.\n' +
      '• Output devices present results: monitor, printer, speaker, projector.\n' +
      '• The CPU processes data — it is the “brain” of the computer. RAM is temporary (volatile) memory; the hard disk and flash drive are non-volatile storage.\n' +
      '• Hardware = physical parts you can touch. Software = programs/instructions that tell the hardware what to do.',
    links: [
      { label: '📘 Lesson: Introduction to computer hardware', to: '/elearning/lessons/introduction-to-computer-hardware' },
      { label: '🎬 Video: Input & output devices', to: '/elearning/videos/computer-input-and-output-devices' },
    ],
  },
  {
    pattern: /\bcitizen|human right|civic|fundamental right/,
    text:
      'Citizenship and human rights:\n\n' +
      '• A citizen is a lawful member of a state who enjoys full constitutional rights and owes duties to that state.\n' +
      '• Fundamental human rights include the right to life, dignity, personal liberty, fair hearing, freedom of expression and freedom from discrimination.\n' +
      '• Rights come with duties: obey the law, pay taxes, respect others’ rights and protect public property.',
    links: [
      { label: '📘 Lesson: Citizenship & human rights', to: '/elearning/lessons/citizenship-and-human-rights' },
    ],
  },
  {
    pattern: /\bsoil\b|crop production|loamy|humus|agricultur/,
    text:
      'Soil and crop production essentials:\n\n' +
      '• Soil is made of mineral particles, air, water and humus (organic matter).\n' +
      '• Sandy soil drains fast, clayey soil holds water and is heavy, loamy soil is best for most crops — it balances water, air and nutrients.\n' +
      '• The soil profile runs from the O and A horizons (topsoil, rich in humus) down to the R horizon (rock).\n' +
      '• Crop growth depends on soil fertility, water, sunlight, pest control and good farm practice.',
    links: [
      { label: '📘 Lesson: Soil and crop production', to: '/elearning/lessons/soil-and-crop-production' },
    ],
  },
  {
    pattern: /classif\w*|living things|five kingdoms|mrs gren/,
    text:
      'Living things and classification:\n\n' +
      '• Characteristics of living things — MRS GREN: Movement, Respiration, Sensitivity, Growth, Reproduction, Excretion, Nutrition.\n' +
      '• The five kingdoms are Monera, Protista, Fungi, Plantae and Animalia.\n' +
      '• Fungi are not plants — they feed heterotrophically.\n' +
      '• Viruses are not placed in any kingdom because they are non-living outside a host cell.',
    links: [
      { label: '📘 Lesson: Classification of living things', to: '/elearning/lessons/classification-of-living-things' },
    ],
  },
  {
    pattern: /jamb|utme|waec|neco|bece/,
    text:
      'Here is a practical exam preparation routine:\n\n' +
      '1. Start with a diagnostic CBT to see your baseline per subject.\n' +
      '2. Focus on high-yield topics first — comprehension, summary, algebra, geometry, cell biology and electricity.\n' +
      '3. Do 20–30 past questions daily and review every mistake; mistakes are your study plan.\n' +
      '4. Take one full timed mock each weekend to build speed and stamina.\n' +
      '5. In the hall: answer easy questions first, flag long ones and never leave a blank.',
    links: [
      { label: '🧪 JAMB CBT Mock', to: '/elearning/practice/jamb-mock-1' },
      { label: '📜 Past questions library', to: '/elearning/past-questions' },
      { label: '📰 Guide: Score above 300 in JAMB', to: '/elearning/news/how-to-score-above-300-in-the-2027-jamb-utme' },
    ],
  },
  {
    pattern: /study plan|timetable|study habit|procrastinat|stay focused|\bfocus\b|how (do|can) i study/,
    text:
      'Let’s build a study routine that actually sticks:\n\n' +
      '• Study in short, focused blocks — 25–40 minutes of deep focus, then a 5-minute break.\n' +
      '• Use active recall: close the book and write what you remember, then check for gaps.\n' +
      '• Plan one subject per day and rotate: lesson → practice questions → review mistakes.\n' +
      '• Teach a topic aloud to a classmate (or to me!) to expose what you don’t really understand.\n' +
      '• Sleep well — memory is consolidated during sleep.\n\n' +
      'Tell me your class and subjects if you want a one-week plan.',
    links: [
      { label: '📰 Guide: 5 study habits that work', to: '/elearning/news/5-study-habits-that-actually-work-for-secondary-school-students' },
      { label: '🧪 Turn it into practice', to: '/elearning/practice' },
    ],
  },
  {
    pattern: /nervous|anxiety|anxious|afraid|scared|stress|panic/,
    text:
      'Exam nerves are normal — here is how to calm them:\n\n' +
      '• Breathe slowly: in for 4 counts, hold for 4, out for 6. Repeat five times.\n' +
      '• Prepare with timed practice so the exam hall feels familiar.\n' +
      '• Start with a question you know — early wins build confidence.\n' +
      '• Remind yourself: one hard question does not decide your result. Move on and come back.\n' +
      '• Sleep early the night before; a rested brain beats a cramming one.',
    links: [
      { label: '🧪 Build confidence with a short CBT', to: '/elearning/practice' },
      { label: '📰 Guide: Study habits that work', to: '/elearning/news/5-study-habits-that-actually-work-for-secondary-school-students' },
    ],
  },
];

const buildQuizReply = async (_current: PracticeQuestion | null): Promise<AiReply> => {
  try {
    const res = await elearnPublic.get<PracticeQuestion>('/ai/quiz');
    const question = res.data;
    if (!question?.question || !Array.isArray(question.options)) throw new Error('Bad quiz payload');
    return { text: quizText(question), nextQuiz: question };
  } catch {
    return {
      text: 'I could not load a quiz question right now. Please try again in a moment, or open the practice centre to choose a CBT set.',
      links: [{ label: '🧪 Open practice centre', to: '/elearning/practice' }],
      nextQuiz: null,
    };
  }
};

const STOPWORDS = new Set([
  'what', 'how', 'why', 'when', 'where', 'which', 'who', 'please', 'explain', 'tell', 'about',
  'with', 'this', 'that', 'from', 'have', 'does', 'mean', 'meaning', 'difference', 'between',
  'solve', 'find', 'calculate', 'help', 'question', 'answer', 'can', 'you', 'the', 'and', 'for',
  'are', 'was', 'were', 'will', 'would', 'should', 'could', 'into', 'than', 'then', 'them',
  'they', 'your', 'our', 'its', 'but', 'not', 'all', 'any', 'use', 'using', 'used', 'make',
  'made', 'want', 'need', 'know', 'more', 'some', 'give', 'example', 'examples', 'short',
  'simple', 'better', 'best', 'good', 'understand', 'topic', 'topics', 'subject', 'subjects',
  'class', 'school', 'student', 'students', 'learn', 'learning', 'teach', 'study',
]);

const findLibraryMatches = async (input: string) => {
  const words = Array.from(
    new Set(
      input
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((word) => word.length >= 4 && !STOPWORDS.has(word)),
    ),
  ).slice(0, 6);

  const links: AiLink[] = [];
  const seen = new Set<string>();
  const notes: string[] = [];
  const addLink = (label: string, to: string) => {
    if (seen.has(to) || links.length >= 4) return;
    seen.add(to);
    links.push({ label, to });
  };

  for (const word of words) {
    let found: any = null;
    try {
      const res = await elearnPublic.get<any>('/search', { q: word });
      found = res.data;
    } catch {
      found = null;
    }
    if (!found) continue;
    for (const lesson of (found.lessons ?? []).slice(0, 2)) {
      if (links.length < 4 && !seen.has(`/elearning/lessons/${lesson.slug}`)) {
        notes.push(`📘 ${lesson.title} — ${lesson.summary}`);
      }
      addLink(`📘 ${lesson.title}`, `/elearning/lessons/${lesson.slug}`);
    }
    for (const video of (found.videos ?? []).slice(0, 1)) {
      addLink(`🎬 ${video.title}`, `/elearning/videos/${video.slug}`);
    }
    for (const thread of (found.threads ?? []).slice(0, 1)) {
      addLink(`💬 ${thread.title}`, `/elearning/questions/${thread.slug}`);
    }
    for (const article of (found.articles ?? []).slice(0, 1)) {
      addLink(`📰 ${article.title}`, `/elearning/news/${article.slug}`);
    }
    for (const subject of (found.subjects ?? []).slice(0, 1)) {
      addLink(`${subject.emoji} ${subject.name} study notes`, `/elearning/study/${subject.slug}`);
    }
    if (links.length >= 4) break;
  }

  return { links, notes: notes.slice(0, 2) };
};

/**
 * Rule-based preview of the AI Study Buddy. Uses the live Elearn API for
 * quiz questions and library search — no external AI provider required.
 */
export const buildAiReply = async (
  rawInput: string,
  quiz: PracticeQuestion | null,
): Promise<AiReply> => {
  const input = rawInput.trim();
  const lower = input.toLowerCase();

  // 1. Answering a pending quiz.
  if (quiz) {
    const answerIndex = pickAnswer(input, quiz);
    if (answerIndex !== null) {
      const correctIndex = Number(quiz.answer ?? 0);
      const correct = answerIndex === correctIndex;
      const correctLetter = String.fromCharCode(65 + correctIndex);
      const correctOption = quiz.options[correctIndex] ?? '';
      const intro = correct
        ? `🎉 Correct! ${correctLetter}. ${correctOption}.`
        : `Not quite — the correct answer is ${correctLetter}. ${correctOption}.`;
      return {
        text:
          `${intro}\n\n${quiz.explanation ?? ''}\n\n` +
          (correct
            ? 'You’re on a roll — say “quiz me” for another question.'
            : 'Mistakes are how we learn. Say “quiz me” to try another one, or ask me to explain this topic.'),
        nextQuiz: null,
      };
    }
    if (/^(stop|quit|cancel|exit)\b/.test(lower)) {
      return {
        text: 'No problem — quiz stopped. Ask me anything else whenever you are ready.',
        nextQuiz: null,
      };
    }
    if (/^(skip|pass|next|another|new question|next question|different question)\b/.test(lower)) {
      return buildQuizReply(quiz);
    }
  }

  // 2. Starting a quiz (also works mid-quiz after a non-answer message).
  if (QUIZ_REQUEST.test(lower)) {
    return buildQuizReply(quiz);
  }

  // 3. Greetings and thanks.
  if (/^(hi|hello|hey|good (morning|afternoon|evening)|hi there|hello there)\b/.test(lower)) {
    return {
      text:
        'Hello! 👋 I’m your AI Study Buddy. I can explain topics step by step, quiz you, ' +
        'or point you to the right lesson, video or past question.\n\n' +
        'What would you like to work on today?',
      links: [
        { label: '📘 Browse study notes', to: '/elearning/study' },
        { label: '🧪 Try a quick CBT', to: '/elearning/practice' },
      ],
      nextQuiz: quiz,
    };
  }
  if (/^(thanks|thank you|thank u|got it|i understand|understood|ok|okay)\b/.test(lower)) {
    return {
      text: 'You’re welcome! 😊 Keep the momentum going — a short practice drill is a great way to lock in what you just learned.',
      links: [
        { label: '🧪 Practice now', to: '/elearning/practice' },
        { label: '📜 Past questions', to: '/elearning/past-questions' },
      ],
      nextQuiz: quiz,
    };
  }
  if (/what can you do|how do you work|how can you help|^help$/.test(lower)) {
    return {
      text:
        'Here’s how I can help:\n\n' +
        '• Explain any JSS or SSS topic simply, with examples.\n' +
        '• Give step-by-step solutions to problems.\n' +
        '• Quiz you with practice questions and instant explanations.\n' +
        '• Suggest lessons, videos and past questions from the library.\n' +
        '• Share study and exam tips.\n\n' +
        'Try “Explain photosynthesis”, “Quiz me” or “Give me a JAMB study plan”.',
      nextQuiz: quiz,
    };
  }

  // 4. Curated topic explanations.
  const topic = TOPICS.find((rule) => rule.pattern.test(lower));
  if (topic) {
    return {
      text: topic.text,
      ...(topic.links?.length ? { links: topic.links } : {}),
      nextQuiz: quiz,
    };
  }

  // 5. Search the Elearning library for related material.
  const { links, notes } = await findLibraryMatches(input);
  if (links.length > 0) {
    const intro = notes.length
      ? `Great question! Here’s what I found in your Elearning library:\n\n${notes.map((note) => `• ${note}`).join('\n')}`
      : 'Great question! Here are the closest resources in your Elearning library:';
    return {
      text:
        `${intro}\n\n` +
        'Open a resource below for the full notes or video. For a specific worked solution, ' +
        'try rephrasing with the topic name — for example “Explain quadratic equations” — or post your question for a teacher.',
      links,
      nextQuiz: quiz,
    };
  }

  // 6. Generic coaching fallback.
  return {
    text:
      'That’s a good question! In preview mode my answers come from the Elearning library, and ' +
      'I couldn’t find an exact match for that yet.\n\n' +
      'Try telling me the subject and topic (for example “Explain linear equations” or ' +
      '“Quiz me on Biology”), or ask for a study plan. You can also post the question in Ask & Answer ' +
      'so a teacher or classmate can help.',
    links: [
      { label: '❓ Ask the community', to: '/elearning/questions/ask' },
      { label: '📘 Browse study notes', to: '/elearning/study' },
    ],
    nextQuiz: quiz,
  };
};
