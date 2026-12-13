import { BadRequestException, ConflictException } from '@nestjs/common';

/** Snapshot milik server, bukan DTO dari browser. Nomor soal mengikuti urutan snapshot. */
export type Question = {
  prompt: string;
  weight: number;
  explanation?: string;
  image?: string;
} & (
  | {
      type: 'single_choice' | 'true_false';
      options: string[];
      correctIndex: number;
    }
  | { type: 'multiple_choice'; options: string[]; correctIndices: number[] }
  | { type: 'short_answer'; correctAnswer: string }
  | { type: 'essay' }
);

export type Exam = {
  title: string;
  durationMinutes: number;
  timer: 'package' | 'subtest';
  autoAdvance: boolean;
  sections: { title: string; durationMinutes: number; questions: Question[] }[];
};
export type Answers = Record<number, string | number | number[]>;

const positive = (n: number) => Number.isSafeInteger(n) && n > 0;
const validIndex = (value: unknown, options: string[]): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= 0 &&
  value < options.length;

/** Tolak paket yang belum siap dinilai sebelum membuat attempt. */
export function validateExam(exam: Exam) {
  const invalid = () => {
    throw new ConflictException('Paket belum siap diujikan.');
  };
  if (
    !exam.title ||
    !['package', 'subtest'].includes(exam.timer) ||
    !positive(exam.durationMinutes) ||
    !exam.sections.length
  )
    invalid();
  for (const section of exam.sections) {
    if (!positive(section.durationMinutes) || !section.questions.length)
      invalid();
    for (const q of section.questions) {
      if (!q.prompt || !Number.isFinite(q.weight) || q.weight <= 0) invalid();
      switch (q.type) {
        case 'single_choice':
        case 'true_false':
          if (!validIndex(q.correctIndex, q.options)) invalid();
          break;
        case 'multiple_choice':
          if (
            !q.correctIndices.length ||
            new Set(q.correctIndices).size !== q.correctIndices.length ||
            !q.correctIndices.every((i) => validIndex(i, q.options))
          )
            invalid();
          break;
        case 'short_answer':
          if (!q.correctAnswer.trim()) invalid();
          break;
        case 'essay':
          break;
        default:
          invalid();
      }
    }
  }
}

export function normalizeAnswer(
  q: Question,
  value: unknown,
): Answers[number] | null {
  if (value === null) return null;
  if ('correctIndex' in q && validIndex(value, q.options)) return value;
  if (
    q.type === 'multiple_choice' &&
    Array.isArray(value) &&
    value.length <= q.options.length &&
    new Set(value).size === value.length &&
    value.every((i) => validIndex(i, q.options))
  ) {
    return value.length ? [...value].sort((a, b) => a - b) : null;
  }
  if (
    (q.type === 'short_answer' || q.type === 'essay') &&
    typeof value === 'string' &&
    value.length <= (q.type === 'essay' ? 20000 : 500)
  )
    return value.trim() || null;
  throw new BadRequestException('Jawaban tidak sesuai tipe soal.');
}

export function questions(exam: Exam) {
  return exam.sections.flatMap((section, index) =>
    section.questions.map((q) => ({ q, section: index })),
  );
}

/** Skala 0–100; soal pilihan majemuk memakai kecocokan penuh. */
export function result(
  exam: Exam,
  answers: Answers,
  essayScores: Record<number, number>,
) {
  let earned = 0,
    possible = 0,
    pending = 0;
  const objective = { correct: 0, wrong: 0, empty: 0 };
  const review = questions(exam).map(({ q }, i) => {
    const answer = answers[i + 1] ?? null;
    let points: number | null;
    if (q.type === 'essay') {
      points = essayScores[i + 1] ?? null;
    } else {
      const correct =
        'correctIndex' in q
          ? answer === q.correctIndex
          : q.type === 'multiple_choice'
            ? Array.isArray(answer) &&
              answer.length === q.correctIndices.length &&
              q.correctIndices.every((n) => answer.includes(n))
            : typeof answer === 'string' &&
              answer.toLowerCase() === q.correctAnswer.trim().toLowerCase();
      points = correct ? q.weight : 0;
      objective[answer === null ? 'empty' : correct ? 'correct' : 'wrong']++;
    }
    if (points === null) pending++;
    else {
      earned += points;
      possible += q.weight;
    }
    return { ...q, number: i + 1, answer, points };
  });
  return {
    score: possible ? Math.round((100 * earned) / possible) : null,
    pending,
    objective,
    review,
  };
}
