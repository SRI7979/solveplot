import { domains, englishQuestions, type EnglishQuestion } from "./english";

const groups = [
  {
    id: "ideas",
    title: "Reading for meaning",
    description: "Identify the main idea and test it against the evidence.",
    lessons: [
      {
        slug: "central-ideas",
        title: "Central ideas",
        description: "Find the claim that covers the entire passage.",
        concept:
          "Name the subject, then ask what changed or what the author argues. Reject details that cover only one sentence.",
        passage:
          "A city planted shade trees on three streets. Summer pavement temperatures fell on two of them, while the third, already shaded by buildings, barely changed.",
        prompt: "Which summary captures the whole result?",
        choices: [
          "Trees cooled every street equally.",
          "The effect of new trees varied with existing shade.",
          "The city should stop planting trees.",
        ],
        correct: 1,
        explanation:
          "The third street is the exception. A strong summary accounts for it without inventing a policy recommendation.",
        activity: {
          task: "Which phrase tells you the third street had a different result?",
          target: "barely changed",
          phrases: ["barely changed", "shade trees", "temperatures fell"],
          reason:
            "A complete summary includes the result for the third street, too.",
        },
        hint: "A summary needs to account for the third street. How was it different?",
        practice: "rw01",
      },
      {
        slug: "evidence",
        title: "Evidence and inference",
        description: "Check exactly how far the evidence goes.",
        concept:
          "Underline the outcome and the comparison group. A result can support a claim without proving the only possible cause.",
        passage:
          "Researchers think striped shells help snails avoid detection on gravel. They place equal numbers of striped and plain model shells on identical gravel beds.",
        prompt: "Which finding best supports the claim?",
        choices: [
          "Birds pecked fewer striped models than plain ones.",
          "Most shells in nearby ponds were striped.",
          "Birds visited each bed equally often.",
        ],
        correct: 0,
        explanation:
          "The first comparison changes the stripe pattern and measures detection in the stated setting.",
        activity: {
          task: "What effect do the researchers predict?",
          target: "avoid detection",
          phrases: ["avoid detection", "striped shells", "equal numbers"],
          reason:
            "Fewer encounters with birds would support the idea that the stripes help snails stay hidden.",
        },
        hint: "What would you expect the birds to do if stripes made the shells harder to see?",
        practice: "rw02",
      },
    ],
    checkpoint: ["rw03", "rw04", "rw05", "rw06"],
  },
  {
    id: "craft",
    title: "Reading like a writer",
    description: "See how the author uses specific words and structures.",
    lessons: [
      {
        slug: "words-in-context",
        title: "Words in context",
        description: "Use a clue to predict the missing word.",
        concept:
          "Cover the options and paraphrase the sentence. Watch for a contrast or a restatement that narrows the meaning.",
        passage:
          "Though her first sketches were ornate, the architect’s final plan was spare, retaining only the essential forms.",
        prompt: "What does “spare” most nearly mean?",
        choices: ["Additional", "Available", "Minimal"],
        correct: 2,
        explanation:
          "The contrast with ornate and the phrase “only the essential forms” point to minimal.",
        activity: {
          task: "Which phrase defines what the architect kept?",
          target: "only the essential forms",
          phrases: ["only the essential forms", "first sketches", "final plan"],
          reason: "A plan with only the essentials has very little decoration.",
        },
        hint: "Try explaining what the architect kept in the design.",
        practice: "rw07",
      },
      {
        slug: "purpose",
        title: "Purpose and structure",
        description: "Describe the job a sentence performs.",
        concept:
          "Ask what the reader would lose if the sentence vanished. A sentence might give an example, add an exception, or challenge an earlier claim.",
        passage:
          "Early maps show the island as uninhabited. Yet a recent excavation uncovered cooking pots dating to the same period.",
        prompt: "What does the second sentence do?",
        choices: [
          "Explains how maps were printed",
          "Challenges an impression given by the maps",
          "Establishes the price of pottery",
        ],
        correct: 1,
        explanation:
          "The excavation gives evidence of human activity that the maps leave out.",
        activity: {
          task: "Which word signals a change in direction?",
          target: "Yet",
          phrases: ["Yet", "Early", "recent"],
          reason:
            "This word tells us to expect evidence that challenges the earlier impression.",
        },
        hint: "Which small word signals a change in direction?",
        practice: "rw09",
      },
    ],
    checkpoint: ["rw08", "rw10", "rw11", "rw12"],
  },
  {
    id: "expression",
    title: "Revising a draft",
    description: "Connect ideas and select the details that serve a goal.",
    lessons: [
      {
        slug: "transitions",
        title: "Transitions",
        description:
          "Choose a connector by identifying the logical relationship.",
        concept:
          "Predict whether the next idea is a result, contrast, addition or example. Then choose a word with that job.",
        passage:
          "The researchers expected the adhesive to weaken in water. _____ it held twice as much weight when wet.",
        prompt: "Which transition fits?",
        choices: ["Instead,", "Consequently,", "For instance,"],
        correct: 0,
        explanation:
          "The observation reverses the prediction. “Instead” signals that reversal.",
        activity: {
          task: "Which detail contradicts the prediction?",
          target: "twice as much weight",
          phrases: ["twice as much weight", "expected", "to weaken"],
          reason:
            "Supporting more weight means the adhesive grew stronger in water.",
        },
        hint: "Compare the prediction with the observation. Did the researchers get the result they expected?",
        practice: "rw13",
      },
      {
        slug: "synthesis",
        title: "Rhetorical synthesis",
        description: "Select notes that accomplish a specific goal.",
        concept:
          "Read the goal before the notes. Keep facts that serve the goal and check that the sentence states the requested relationship.",
        passage:
          "Notes: Both bridges cross the Elm River. East Bridge and West Bridge opened in 1920 and 1950, respectively. Both carry bicycles.",
        prompt: "Which choice emphasizes a difference in age?",
        choices: [
          "Both structures span the Elm River.",
          "Cyclists may use either bridge.",
          "East Bridge opened thirty years before West Bridge.",
        ],
        correct: 2,
        explanation:
          "The dates establish a difference of 30 years. The other choices state similarities.",
        activity: {
          task: "Which detail helps you compare the bridges’ ages?",
          target: "1920 and 1950",
          phrases: ["1920 and 1950", "Elm River", "carry bicycles"],
          reason:
            "The two opening years let you calculate how much older East Bridge is.",
        },
        hint: "Ignore everything except when each bridge opened.",
        practice: "rw15",
      },
    ],
    checkpoint: ["rw14", "rw16", "rw17", "rw18"],
  },
  {
    id: "conventions",
    title: "Editing for clarity",
    description:
      "Check how clauses fit together and match each verb to its subject.",
    lessons: [
      {
        slug: "boundaries",
        title: "Sentence boundaries",
        description: "Join two independent clauses correctly.",
        concept:
          "Check each side for a subject and a finite verb. Two complete clauses can meet at a period, a semicolon, or a comma with a coordinating conjunction.",
        passage:
          "The archive closes at five _____ researchers can request digital copies at any hour.",
        prompt: "Which choice completes the sentence?",
        choices: ["and,", ", but", ","],
        correct: 1,
        explanation:
          "Both sides are complete sentences. A comma and “but” connect them while showing contrast.",
        activity: {
          task: "Find the subject and verb that start the second complete thought.",
          target: "researchers can request",
          phrases: [
            "researchers can request",
            "archive closes",
            "digital copies",
          ],
          reason:
            "The second part has its own subject and verb, so it could stand alone.",
        },
        hint: "Read the second half by itself. Does it have a subject and a verb?",
        practice: "rw20",
      },
      {
        slug: "agreement",
        title: "Subject–verb agreement",
        description: "Find the subject before choosing a verb.",
        concept:
          "Bracket intervening phrases. A noun after “of” may sit closer to the verb than the actual subject does.",
        passage:
          "The collection of handwritten journals _____ a detailed record of the voyage.",
        prompt: "Which verb agrees with the subject?",
        choices: ["provide", "provides", "have provided"],
        correct: 1,
        explanation:
          "The singular noun “collection” controls the verb. Remove “of handwritten journals” to hear the agreement.",
        activity: {
          task: "Which words name the thing that provides the record?",
          target: "The collection",
          phrases: [
            "The collection",
            "handwritten journals",
            "a detailed record",
          ],
          reason:
            "The collection is the subject. The journals simply describe its contents.",
        },
        hint: "Try reading the sentence without the phrase beginning with “of.”",
        practice: "rw19",
      },
    ],
    checkpoint: ["rw21", "rw22", "rw23", "rw24"],
  },
];

type Exercise = Pick<
  EnglishQuestion,
  | "passage"
  | "prompt"
  | "choices"
  | "correct"
  | "hint"
  | "explanation"
  | "table"
>;
export type EnglishExercise = Omit<Exercise, "choices"> & {
  choices: string[];
  activity?: {
    task: string;
    target: string;
    phrases: string[];
    reason: string;
  };
};
export type EnglishUnit = {
  slug: string;
  domain: string;
  title: string;
  description: string;
  concept?: string;
  checkpoint: boolean;
  questions: EnglishExercise[];
};
function question(id: string) {
  const item = englishQuestions.find((q) => q.id === id);
  if (!item) throw new Error("Unknown English lesson exercise " + id);
  return item;
}

export const englishGroups = groups.map((group, i) => {
  const domain = domains[i];
  const lessons: EnglishUnit[] = group.lessons.map(
    ({ slug, title, description, concept, practice, ...example }) => ({
      slug,
      domain,
      title,
      description,
      concept,
      checkpoint: false,
      questions: [example, question(practice)],
    }),
  );
  const checkpoint: EnglishUnit = {
    slug: group.id + "-checkpoint",
    domain,
    title: domain + " checkpoint",
    description: "4 questions",
    checkpoint: true,
    questions: group.checkpoint.map(question),
  };
  return {
    id: group.id,
    title: group.title,
    description: group.description,
    domain,
    lessons,
    checkpoint,
  };
});

export const englishLessons = englishGroups.flatMap((g) => g.lessons);
export const englishUnits = englishGroups.flatMap((g) => [
  ...g.lessons,
  g.checkpoint,
]);
export function englishHref(unit: EnglishUnit) {
  return "/learn/english/" + unit.slug;
}
