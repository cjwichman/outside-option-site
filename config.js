// Public settings for the page. Both Supabase values are safe to publish:
// the anon key grants only what row-level security allows.
// With both left empty the page is read-only and shows no sign-in link.
window.OO_CONFIG = {
  supabaseUrl: "https://zyegcjzmbiedxfselcrp.supabase.co",
  supabaseAnonKey: "sb_publishable_AHRPvJJE9lzi7c9q9nVJgg_dikZQinv",
  // Play YouTube and Vimeo items inside the block. When false, play links open the publisher page.
  inlineEmbeds: true,
  // One of these shows under the wordmark, chosen at random on each load. Edit freely.
  taglines: [
    "outdoor information and inspiration",
    "just a bunch of outdoor stuff",
    "an outdoor listicle",
    "bringing the outside inside",
    "outside the internet",
    "the great outdoors, indoors",
    "a field guide to the web",
    "an online trailhead",
    "open access internet",
    "the web's wide world",
    "stay informed. stay outside.",
    "the digital environment",
    "nature is calling",
    "your outdoor vision board"
  ],
  // Blocks shown before the [older] link, not counting the lead.
  firstPage: 24,
  pageStep: 24
};
