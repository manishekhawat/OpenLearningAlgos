export type Pointer = { index: number; label: string; color: string };

export type Step = {
  /** Values shown in the main row of cells. */
  cells: number[];
  /** Named pointers that sit under cells and slide between them. */
  pointers: Pointer[];
  /** Inclusive range to tint, e.g. a sliding window. */
  window?: [number, number];
  /** Indices that are ruled out and drawn faded. */
  dimmed?: number[];
  /** Indices drawn in the "answer" color. */
  found?: number[];
  /** Optional second row aligned under the cells (e.g. running totals). */
  row2?: { label: string; values: (number | null)[]; highlight?: number[] };
  /** Small variable chips shown above the explanation. */
  vars?: { label: string; value: string | number }[];
  /** Plain-language explanation of this step. */
  note: string;
};

export type LessonInput = {
  arr: number[];
  target?: number;
  k?: number;
  query?: [number, number];
};

export type Lesson = {
  id: string;
  number: number;
  title: string;
  tagline: string;
  color: string;
  idea: string[];
  whenToUse: string[];
  time: string;
  space: string;
  code: string;
  describeInput: (input: LessonInput) => string;
  makeInput: () => LessonInput;
  run: (input: LessonInput) => Step[];
};
