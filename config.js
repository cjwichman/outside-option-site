// Public settings for the page. Both Supabase values are safe to publish:
// the anon key grants only what row-level security allows.
// With both left empty the page is read-only and shows no sign-in link.
window.OO_CONFIG = {
  supabaseUrl: "https://zyegcjzmbiedxfselcrp.supabase.co",
  supabaseAnonKey: "sb_publishable_AHRPvJJE9lzi7c9q9nVJgg_dikZQinv",
  // Play YouTube and Vimeo items inside the block. When false, play links open the publisher page.
  inlineEmbeds: true,
  // Blocks shown before the [older] link, not counting the lead.
  firstPage: 14,
  pageStep: 12
};
