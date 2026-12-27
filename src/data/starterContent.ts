import type {
  ClassItem,
  ClassLink,
  MockTest,
  NoteContent,
  StudyNote,
  TestPaper,
} from '../types/models';

export const HERO_IMAGE = '/src/assets/images/hero_classroom_math_1798386663271.jpg';
export const MENTOR_IMAGE = '/src/assets/images/teacher_mentor_portrait_1798386663220.jpg';
export const DEFENSE_IMAGE = '/src/assets/images/track_defense_exam_1798386663338.jpg';
export const SSC_BANKING_IMAGE = '/src/assets/images/track_ssc_banking_1798386664359.jpg';

export interface StarterClassBundle {
  meta: Omit<ClassItem, 'createdAt' | 'updatedAt' | 'createdBy'>;
  link: Omit<ClassLink, 'updatedAt'>;
}

export interface StarterNoteBundle {
  meta: Omit<StudyNote, 'createdAt' | 'updatedAt' | 'createdBy'>;
  content: Omit<NoteContent, 'updatedAt'>;
}

export interface StarterTestBundle {
  meta: Omit<MockTest, 'createdAt' | 'updatedAt' | 'createdBy'>;
  paper: Omit<TestPaper, 'updatedAt'>;
}

export const STARTER_CLASSES: StarterClassBundle[] = [
  {
    meta: {
      id: 'cls-cds-trig-free',
      title: 'Trigonometry Identities & Value Putting (CDS)',
      description: 'Learn how to solve lengthy CDS trigonometry questions in under 30 seconds using smart angle substitution and quadrant rules.',
      exam: 'CDS',
      subject: 'Maths',
      accessMode: 'free',
      price: 0,
      classType: 'live',
      scheduleText: 'Mon, Wed, Fri · 7:00 PM IST',
      durationMins: 60,
      topic: 'Trigonometry',
    },
    link: {
      classId: 'cls-cds-trig-free',
      accessMode: 'free',
      meetingUrl: 'https://meet.google.com/',
      recordingUrl: 'https://www.youtube.com/',
    },
  },
  {
    meta: {
      id: 'cls-ssc-ratio-free',
      title: 'Ratio, Proportion & Mixture Fast Methods',
      description: 'Foundation-to-Tier-2 lecture covering cross multiplication, equalizing ratios, and replacement formulas with bilingual examples.',
      exam: 'SSC',
      subject: 'Maths',
      accessMode: 'free',
      price: 0,
      classType: 'recorded',
      scheduleText: 'On-demand · Updated weekly',
      durationMins: 55,
      topic: 'Arithmetic',
    },
    link: {
      classId: 'cls-ssc-ratio-free',
      accessMode: 'free',
      meetingUrl: '',
      recordingUrl: 'https://www.youtube.com/',
    },
  },
  {
    meta: {
      id: 'cls-bank-syllogism-paid',
      title: 'Syllogism, Coding & Puzzles Mastery Batch',
      description: 'Complete IBPS & SBI PO Prelims + Mains reasoning workshop covering Only-a-Few cases, reverse syllogism, and circular seating.',
      exam: 'Banking',
      subject: 'Reasoning',
      accessMode: 'paid',
      price: 999,
      classType: 'live',
      scheduleText: 'Tue, Thu, Sat · 8:30 PM IST',
      durationMins: 75,
      topic: 'Logical Reasoning',
    },
    link: {
      classId: 'cls-bank-syllogism-paid',
      accessMode: 'paid',
      meetingUrl: 'https://meet.google.com/',
      recordingUrl: 'https://www.youtube.com/',
    },
  },
  {
    meta: {
      id: 'cls-nda-calculus-paid',
      title: 'NDA Complete Maths: Algebra, Matrices & Calculus',
      description: 'Structured live batch focused on high-weightage NDA Paper-I chapters with previous 10-year UPSC questions and doubt clearing.',
      exam: 'NDA',
      subject: 'Maths',
      accessMode: 'paid',
      price: 1299,
      classType: 'live',
      scheduleText: 'Mon to Fri · 6:00 PM IST',
      durationMins: 90,
      topic: 'Higher Maths',
    },
    link: {
      classId: 'cls-nda-calculus-paid',
      accessMode: 'paid',
      meetingUrl: 'https://meet.google.com/',
      recordingUrl: 'https://www.youtube.com/',
    },
  },
  {
    meta: {
      id: 'cls-rrb-number-free',
      title: 'Number Series, Analogy & Calendar Tricks (RRB)',
      description: 'Easy Hinglish session built for Railway NTPC and Group D aspirants to achieve 100% accuracy in Reasoning.',
      exam: 'Railway',
      subject: 'Reasoning',
      accessMode: 'free',
      price: 0,
      classType: 'recorded',
      scheduleText: 'On-demand · Self-paced',
      durationMins: 45,
      topic: 'Verbal Reasoning',
    },
    link: {
      classId: 'cls-rrb-number-free',
      accessMode: 'free',
      meetingUrl: '',
      recordingUrl: 'https://www.youtube.com/',
    },
  },
];

export const STARTER_NOTES: StarterNoteBundle[] = [
  {
    meta: {
      id: 'note-pct-fraction-free',
      title: 'Percentage to Fraction Table & Quick Shortcuts',
      summary: 'Must-memorize fractions from 1/2 to 1/20 with successive percentage change formulas for SSC, Banking, and Railway.',
      exam: 'SSC',
      subject: 'Maths',
      topic: 'Percentage',
      accessMode: 'free',
      price: 0,
      pages: 8,
      readMins: 10,
      language: 'Bilingual',
    },
    content: {
      noteId: 'note-pct-fraction-free',
      accessMode: 'free',
      downloadUrl: '',
      bodyText: `1. Core Fraction Equivalents (Yaad rakhne layak table)
- 1/2 = 50%     |  1/3 = 33.33%  |  1/4 = 25%     |  1/5 = 20%
- 1/6 = 16.66%  |  1/7 = 14.28%  |  1/8 = 12.5%   |  1/9 = 11.11%
- 1/11 = 9.09%  |  1/12 = 8.33%  |  1/13 = 7.69%  |  1/14 = 7.14%
- 1/15 = 6.66%  |  1/16 = 6.25%  |  1/20 = 5%

2. Successive Change Formula (AB Rule)
Net % change = A + B + (A × B) / 100
- Use (+) for increase and (-) for decrease.
Example: Price increases by 20% then decreases by 20%.
Net change = 20 - 20 + (20 × -20) / 100 = -4% (4% decrease).

3. Expenditure Constant Rule (Price × Consumption = Expenditure)
If price rises by x/y, reduce consumption by x/(x+y) to keep expense same.
Example: Sugar price rises by 25% (1/4).
Reduction needed = 1/(4+1) = 1/5 = 20%.

4. Solved Exam Question (SSC CGL)
Q: If A's income is 16.66% more than B's income, by what % is B's income less than A's?
Solution: 16.66% = 1/6. So B = 6, A = 7.
Difference = 1. Required % = (1/7) × 100 = 14.28%.`,
    },
  },
  {
    meta: {
      id: 'note-syllogism-free',
      title: 'Syllogism Venn Diagram & Only-a-Few Rules',
      summary: 'Simple visual guide to All, Some, No, Some Not, and Either-Or conditions for Banking, SSC, and Railway exams.',
      exam: 'Banking',
      subject: 'Reasoning',
      topic: 'Syllogism',
      accessMode: 'free',
      price: 0,
      pages: 10,
      readMins: 12,
      language: 'Bilingual',
    },
    content: {
      noteId: 'note-syllogism-free',
      accessMode: 'free',
      downloadUrl: '',
      bodyText: `1. Basic Statement Rules
- All A are B: Definite inside circle. Note: "Some B are A" is always true.
- Some A are B: Overlapping circles. "Some B are A" is always true.
- No A is B: Completely separated circles. Neither can enter the other.
- Only A is B: Means "All B are A", and B cannot overlap with any element other than A.

2. "Only a few A are B" (IBPS / SBI Favourite)
This single statement combines TWO facts:
(a) Some A are B (definite positive)
(b) Some A are NOT B (definite negative)
Important: "All A are B" is FALSE here, but "All B are A" is a valid possibility.

3. Conditions for Either-Or (Complementary Pair)
All three conditions must hold:
1) Both conclusions must individually be false (uncertain).
2) Subject and Predicate must be the same pair (e.g., A & B).
3) One conclusion is Positive and one is Negative:
   - Some + No
   - Some + Some Not
   - All + Some Not

4. Quick Tip
Never assume negative conclusions from all-positive statements alone.`,
    },
  },
  {
    meta: {
      id: 'note-cds-geometry-paid',
      title: 'CDS & NDA Geometry Theorem Handbook (Complete)',
      summary: 'All 45 high-frequency circle, chord, tangent, triangle center, and cyclic quadrilateral theorems with solved UPSC examples.',
      exam: 'CDS',
      subject: 'Maths',
      topic: 'Geometry',
      accessMode: 'paid',
      price: 399,
      pages: 34,
      readMins: 30,
      language: 'English',
    },
    content: {
      noteId: 'note-cds-geometry-paid',
      accessMode: 'paid',
      downloadUrl: '',
      bodyText: `1. Triangle Centers — High-Yield CDS Results
- Incenter (I): Meeting point of internal angle bisectors.
  Angle BIC = 90° + A/2.
  Inradius r = Area / s = (a + b - c)/2 (for right triangle).
- Circumcenter (O): Meeting point of perpendicular bisectors.
  Angle BOC = 2A.
  Circumradius R = abc / (4 × Area). For right triangle, R = Hypotenuse / 2.
- Orthocenter (H): Meeting point of altitudes.
  Angle BHC = 180° - A.
- Centroid (G): Divides every median in 2:1 ratio from the vertex.

2. Circle Power Theorems
- Intersecting Chords (inside/outside): PA × PB = PC × PD.
- Tangent-Secant Theorem: PT² = PA × PB.
- Alternate Segment Theorem: Angle between tangent and chord equals angle in the alternate segment.

3. Direct Common Tangent (DCT) & Transverse Common Tangent (TCT)
- DCT = sqrt(d² - (R - r)²)
- TCT = sqrt(d² - (R + r)²)
Where d is distance between centers and R, r are radii.

4. Practice Reminder
In CDS exams, ~18–22 questions come directly from Geometry & Mensuration. Revise Angle BIC, PT² = PA × PB, and similar triangle area ratios (square of side ratio) every Sunday.`,
    },
  },
  {
    meta: {
      id: 'note-nda-matrices-paid',
      title: 'NDA Matrices, Determinants & Probability Sheet',
      summary: 'Concise formula booklet covering adjoint properties, Cramer rule, eigenvalues shortcut, and Bayes theorem.',
      exam: 'NDA',
      subject: 'Maths',
      topic: 'Algebra & Probability',
      accessMode: 'paid',
      price: 299,
      pages: 22,
      readMins: 20,
      language: 'Bilingual',
    },
    content: {
      noteId: 'note-nda-matrices-paid',
      accessMode: 'paid',
      downloadUrl: '',
      bodyText: `1. Key Determinant Properties (Order n × n)
- |kA| = k^n |A|
- |adj(A)| = |A|^(n-1)
- |adj(adj(A))| = |A|^((n-1)²)
- |A⁻¹| = 1 / |A| (when |A| ≠ 0)
- For skew-symmetric matrix of odd order: |A| = 0 always.

2. Matrix Traces & Powers
- Trace(A + B) = Trace(A) + Trace(B)
- Trace(AB) = Trace(BA)
- If A is idempotent (A² = A), then |A| = 0 or 1.

3. Probability Essentials
- P(A ∪ B) = P(A) + P(B) - P(A ∩ B)
- Independent events: P(A ∩ B) = P(A) × P(B)
- Conditional probability: P(A | B) = P(A ∩ B) / P(B)
- Binomial Mean = np, Variance = npq.`,
    },
  },
];

export const STARTER_TESTS: StarterTestBundle[] = [
  {
    meta: {
      id: 'test-ssc-arith-free',
      title: 'SSC Maths Speed Test: Arithmetic Mix',
      description: 'Quick 5-question speed drill on Percentage, Profit-Loss, Time & Work, Ratio, and SI/CI with full explanations.',
      exam: 'SSC',
      subject: 'Maths',
      accessMode: 'free',
      price: 0,
      durationMins: 10,
      totalMarks: 10,
      negativeMark: 0.5,
      questionCount: 5,
    },
    paper: {
      testId: 'test-ssc-arith-free',
      accessMode: 'free',
      questions: [
        {
          id: 'q1',
          prompt: 'If the price of sugar increases by 25%, by what percentage must a household reduce its consumption so that the expenditure remains the same?',
          options: ['15%', '20%', '25%', '16.67%'],
          correctIndex: 1,
          marks: 2,
          explanation: '25% = 1/4. Price moves from 4 to 5, so consumption must move from 5 to 4. Reduction = (1/5) × 100 = 20%.',
        },
        {
          id: 'q2',
          prompt: 'A and B together can finish a work in 12 days. If A alone can finish it in 20 days, in how many days can B alone finish the work?',
          options: ['24 days', '28 days', '30 days', '32 days'],
          correctIndex: 2,
          marks: 2,
          explanation: 'LCM of 12 and 20 = 60 units. (A + B) rate = 5/day, A rate = 3/day. So B rate = 2/day. Time = 60 / 2 = 30 days.',
        },
        {
          id: 'q3',
          prompt: 'The ratio of two numbers is 3 : 5 and their HCF is 8. What is their LCM?',
          options: ['80', '120', '140', '160'],
          correctIndex: 1,
          marks: 2,
          explanation: 'Numbers are 3×8 = 24 and 5×8 = 40. LCM = HCF × 3 × 5 = 8 × 15 = 120.',
        },
        {
          id: 'q4',
          prompt: 'A shopkeeper sells an article at a gain of 10%. If he had sold it for ₹60 more, his gain would have been 16%. Find the cost price.',
          options: ['₹800', '₹900', '₹1,000', '₹1,200'],
          correctIndex: 2,
          marks: 2,
          explanation: 'Difference in profit = 16% - 10% = 6%. Given 6% of CP = ₹60, so 100% (CP) = ₹1,000.',
        },
        {
          id: 'q5',
          prompt: 'What is the difference between Compound Interest and Simple Interest on ₹5,000 for 2 years at 10% per annum?',
          options: ['₹40', '₹50', '₹60', '₹100'],
          correctIndex: 1,
          marks: 2,
          explanation: 'For 2 years, CI - SI = P × (r/100)² = 5000 × (10/100)² = 5000 × 0.01 = ₹50.',
        },
      ],
    },
  },
  {
    meta: {
      id: 'test-rrb-reason-free',
      title: 'Railway & Banking Reasoning Quick Mock',
      description: '5 exam-level questions covering Number Series, Analogy, Blood Relation, Coding-Decoding, and Direction Sense.',
      exam: 'Railway',
      subject: 'Reasoning',
      accessMode: 'free',
      price: 0,
      durationMins: 8,
      totalMarks: 5,
      negativeMark: 0.25,
      questionCount: 5,
    },
    paper: {
      testId: 'test-rrb-reason-free',
      accessMode: 'free',
      questions: [
        {
          id: 'q1',
          prompt: 'Find the next number in the series: 7, 11, 19, 35, 67, ?',
          options: ['99', '115', '131', '135'],
          correctIndex: 2,
          marks: 1,
          explanation: 'Differences double each step: +4, +8, +16, +32, +64. Next = 67 + 64 = 131.',
        },
        {
          id: 'q2',
          prompt: 'In a certain code language, MATH is written as OBVJ. How is TEST written in that code?',
          options: ['VGUV', 'UFUV', 'VGVU', 'UGTV'],
          correctIndex: 0,
          marks: 1,
          explanation: 'Each letter shifts forward by +2: T→V, E→G, S→U, T→V => VGUV.',
        },
        {
          id: 'q3',
          prompt: 'Pointing to a photograph, Ravi says, "He is the only son of my grandfather\'s only son." How is the boy related to Ravi?',
          options: ['Brother', 'Uncle', 'Cousin', 'Himself'],
          correctIndex: 3,
          marks: 1,
          explanation: 'Grandfather\'s only son = Ravi\'s father. His only son = Ravi himself.',
        },
        {
          id: 'q4',
          prompt: 'A person walks 12 m North, turns right and walks 5 m East. What is the shortest distance from the starting point?',
          options: ['17 m', '13 m', '15 m', '11 m'],
          correctIndex: 1,
          marks: 1,
          explanation: 'By Pythagoras theorem: sqrt(12² + 5²) = sqrt(144 + 25) = sqrt(169) = 13 m.',
        },
        {
          id: 'q5',
          prompt: 'Select the odd pair out: (3, 9), (4, 16), (5, 25), (6, 32).',
          options: ['(3, 9)', '(4, 16)', '(5, 25)', '(6, 32)'],
          correctIndex: 3,
          marks: 1,
          explanation: 'All other pairs follow (n, n²). Since 6² = 36 (not 32), (6, 32) is the odd one out.',
        },
      ],
    },
  },
  {
    meta: {
      id: 'test-cds-adv-paid',
      title: 'UPSC CDS Advanced Maths Sectional Test',
      description: 'Curated Pro test covering Trigonometry, Geometry, Algebra, and Mensuration with exact UPSC marking style.',
      exam: 'CDS',
      subject: 'Maths',
      accessMode: 'paid',
      price: 199,
      durationMins: 15,
      totalMarks: 10,
      negativeMark: 0.33,
      questionCount: 5,
    },
    paper: {
      testId: 'test-cds-adv-paid',
      accessMode: 'paid',
      questions: [
        {
          id: 'q1',
          prompt: 'If sin θ + cos θ = √2, what is the value of tan θ + cot θ?',
          options: ['1', '2', '√2', '4'],
          correctIndex: 1,
          marks: 2,
          explanation: 'Squaring gives 1 + 2 sin θ cos θ = 2 => sin θ cos θ = 1/2. Now tan θ + cot θ = 1 / (sin θ cos θ) = 2.',
        },
        {
          id: 'q2',
          prompt: 'If x + 1/x = 4, find the value of x³ + 1/x³.',
          options: ['48', '52', '64', '56'],
          correctIndex: 1,
          marks: 2,
          explanation: 'Formula: k³ - 3k = 4³ - 3(4) = 64 - 12 = 52.',
        },
        {
          id: 'q3',
          prompt: 'In triangle ABC, I is the incenter and angle A = 70°. What is angle BIC?',
          options: ['110°', '125°', '140°', '115°'],
          correctIndex: 1,
          marks: 2,
          explanation: 'Angle BIC = 90° + A/2 = 90° + 35° = 125°.',
        },
        {
          id: 'q4',
          prompt: 'A chord AB of length 16 cm is in a circle of radius 10 cm. What is its perpendicular distance from the center?',
          options: ['5 cm', '6 cm', '8 cm', '4 cm'],
          correctIndex: 1,
          marks: 2,
          explanation: 'Half chord = 8 cm. Distance = sqrt(10² - 8²) = sqrt(100 - 64) = 6 cm.',
        },
        {
          id: 'q5',
          prompt: 'If the radius of a right circular cylinder is doubled and its height is halved, what happens to its volume?',
          options: ['Remains same', 'Becomes double', 'Becomes half', 'Becomes four times'],
          correctIndex: 1,
          marks: 2,
          explanation: 'New volume = π (2r)² (h/2) = 2 π r² h, which is double the original volume.',
        },
      ],
    },
  },
];

export const PRICING_PLANS = [
  {
    id: 'plan-free',
    name: 'Free Learner',
    price: 0,
    period: 'Forever free',
    examScope: 'CDS, NDA, SSC, Banking, Railway',
    highlight: false,
    description: 'Start immediately with selected live demo classes, bilingual formula sheets, and free weekly speed tests.',
    features: [
      'Access to all free recorded & demo live classes',
      'Free chapter-wise bilingual study notes',
      'Attempt free mock tests with instant explanations',
      'Track your test score history in your dashboard',
    ],
  },
  {
    id: 'plan-pro-all',
    name: 'All-Access Pro Pass',
    price: 1499,
    period: '12 months access',
    examScope: 'All competitive exams',
    highlight: true,
    description: 'Complete Maths & Reasoning preparation for students targeting multiple government exams in one year.',
    features: [
      'Every live & recorded Paid class included',
      'Complete Geometry, Algebra, DI & Puzzle note library',
      'All sectional & full-length Pro mock tests',
      'Priority doubt clearing directly with the teacher',
    ],
  },
  {
    id: 'plan-defense',
    name: 'CDS & NDA Special Batch',
    price: 999,
    period: '6 months access',
    examScope: 'UPSC CDS & NDA',
    highlight: false,
    description: 'Focused higher mathematics preparation covering Trigonometry, Calculus, Matrices, and previous 10-year papers.',
    features: [
      'Full Paid class links & recordings for CDS/NDA',
      'Theorem handbook & formula revision PDFs',
      'Sectional UPSC-pattern negative marking mocks',
      'Weekly revision strategy & error review',
    ],
  },
];
