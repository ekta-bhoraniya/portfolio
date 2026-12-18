/*
 * Playground designs come straight from src/assets/playground: drop an image in
 * and it appears in the strip. They play in file-name order, so start names with
 * a number (01-…, 02-…). Supported: .webp .png .jpg .jpeg .avif
 *
 * Optional: a description for screen readers, keyed by file name. Without one,
 * the file name is used ("05-taskzen.webp" → "Taskzen design").
 */
export const playgroundAlt: Record<string, string> = {
  '01-wellmetric.webp': 'Wellmetric healthcare analytics landing page',
  '02-team-dashboard.webp': 'Team dashboard kanban feature card',
  '03-congratulations.webp': 'Conference invite card on lime slices',
  '04-wellmetric-insights.webp': 'Wellmetric health insights page with a step-count chart',
  '05-taskzen.webp': 'TaskZen project management landing page',
  '06-creatorsnexus.webp': 'CreatorsNexus Web3 creator rewards landing page',
  '07-omelletto.webp': 'Omelletto influencer discovery dashboard',
  '08-skincare-app.webp': 'Skincare shopping app screens',
  '09-nomad-noble.webp': 'Nomad & Noble backpack store hero',
  '10-luxora.webp': 'Luxora furniture store login screen',
  '11-thrive-wellness.webp': 'Thrive Wellness nutrition landing page',
};
