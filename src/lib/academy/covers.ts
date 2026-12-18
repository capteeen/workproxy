export const AI_TRAINING_COVER = {
  src: "/academy/covers/ai-training.jpg",
  alt: "A mint annotation box selects a shape beside two AI review cards",
  width: 1200,
  height: 675,
} as const;

export const DISPATCH_BIBLE_COVER = {
  src: "/academy/covers/dispatch-bible.jpg",
  alt: "A white semi-truck crosses a U.S. map marked with an amber freight route",
  width: 1200,
  height: 675,
} as const;

export function courseShareImage({ src, alt, width, height }: typeof AI_TRAINING_COVER | typeof DISPATCH_BIBLE_COVER) {
  return { url: src, alt, width, height };
}
