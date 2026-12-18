/*
 * Playground designs come straight from src/assets/playground: drop an image in
 * and it appears in the strip. They play in file-name order, so start names with
 * a number (01-…, 02-…). Supported: .webp .png .jpg .jpeg .avif
 *
 * Optional: a description for screen readers, keyed by file name. Without one,
 * the file name is used ("03-hamely.webp" → "Hamely design").
 */
export const playgroundAlt: Record<string, string> = {
  '01-wellmetric.webp': 'Wellmetric healthcare analytics landing page',
  '02-luxora.webp': 'Luxora furniture store login screen',
  '03-hamely.webp': 'Hamely.ai onboarding cards, on a blurred photo and on white',
  '04-ai-workspace.webp': 'AI workspace welcome dialog with a dreamy photo',
  '05-kernwerk.webp': 'Kernwerk AI platform landing page',
};
