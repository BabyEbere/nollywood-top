// Seed catalog for Nollywood.top (used for initial seeding and preview fallback when BASE_API_KEY is unset).
// Every channel hub is explicitly labeled as an unofficial fan guide linking to official YouTube channels.

export const GENERATED_STILLS = {
  lagosTerrace: '/src/assets/images/hero_lagos_cinema_still_1798362503489.jpg',
  ikoyiEstate: '/src/assets/images/still_heir_of_ikoyi_1798362504510.jpg',
  lekkiCafe: '/src/assets/images/still_love_in_lekki_1798362505093.jpg',
  midnightVerdict: '/src/assets/images/still_midnight_verdict_1798362503585.jpg',
  villageCovenant: '/src/assets/images/still_village_covenant_1798362509249.jpg',
  secondChance: '/src/assets/images/still_second_chance_1798362506839.jpg',
};

export const INITIAL_CHANNELS = [
  {
    id: 1,
    slug: 'ruth-kadiri-tv',
    name: 'Ruth Kadiri TV',
    youtube_channel_id: '',
    handle: '@RuthKadiri247',
    description:
      'Unofficial fan guide and editorial release archive indexing contemporary romantic dramas, family stories, and full-length features published officially on RuthKadiri247.',
    is_active: true,
    updated_at: '2026-12-20T09:30:00Z',
  },
  {
    id: 2,
    slug: 'omoni-oboli-tv',
    name: 'Omoni Oboli TV',
    youtube_channel_id: '',
    handle: '@OmoniOboliTv',
    description:
      'Unofficial fan guide cataloging ensemble domestic dramas, Lagos society features, and serialized romantic releases from Omoni Oboli TV.',
    is_active: true,
    updated_at: '2026-12-21T14:15:00Z',
  },
  {
    id: 3,
    slug: 'maurice-sam-tv',
    name: 'Maurice Sam TV',
    youtube_channel_id: '',
    handle: '@mauricesamtv',
    description:
      'Unofficial fan guide tracking lead-driven romantic dramas, corporate rivalries, and comedy-drama releases published officially on Maurice Sam TV.',
    is_active: true,
    updated_at: '2026-12-22T11:00:00Z',
  },
  {
    id: 4,
    slug: 'uchenna-mbunabo-tv',
    name: 'Uchenna Mbunabo TV',
    youtube_channel_id: '',
    handle: '@UchennaMbunaboTV',
    description:
      'Unofficial fan guide indexing high-stakes family inheritance stories, moral dramas, and multi-part Nollywood features from Uchenna Mbunabo TV.',
    is_active: true,
    updated_at: '2026-12-19T16:40:00Z',
  },
  {
    id: 5,
    slug: 'bimbo-ademoye-tv',
    name: 'Bimbo Ademoye TV',
    youtube_channel_id: '',
    handle: '@BimboAdemoyeTV',
    description:
      'Unofficial fan guide documenting character-led romantic comedies, heartfelt family reconciliation stories, and acclaimed features from Bimbo Ademoye TV.',
    is_active: true,
    updated_at: '2026-12-23T08:20:00Z',
  },
  {
    id: 6,
    slug: 'uche-montana-tv',
    name: 'Uche Montana TV',
    youtube_channel_id: '',
    handle: '@UcheMontanaTV',
    description:
      'Unofficial fan guide indexing urban Lagos romance, career-versus-family dilemmas, and contemporary drama guides from Uche Montana TV.',
    is_active: true,
    updated_at: '2026-12-18T12:10:00Z',
  },
  {
    id: 7,
    slug: 'sonia-uche-tv',
    name: 'Sonia Uche TV',
    youtube_channel_id: '',
    handle: '@SoniaUcheTV',
    description:
      'Unofficial fan guide archiving emotional drama features, royal heritage narratives, and ensemble collaborations from Sonia Uche TV.',
    is_active: true,
    updated_at: '2026-12-24T10:05:00Z',
  },
];

export const INITIAL_CAST_MEMBERS = [
  {
    id: 1,
    slug: 'ruth-kadiri',
    name: 'Ruth Kadiri',
    role_notes:
      'Actor, screenwriter, and producer known for intimate Lagos relationship dramas and tightly structured emotional ensemble pieces.',
  },
  {
    id: 2,
    slug: 'maurice-sam',
    name: 'Maurice Sam',
    role_notes:
      'Lead actor frequently cast as ambitious executives, guarded heirs, and conflicted romantic leads across modern YouTube Nollywood cinema.',
  },
  {
    id: 3,
    slug: 'sonia-uche',
    name: 'Sonia Uche',
    role_notes:
      'Dramatic lead and producer recognized for layered performances in contemporary marriage dramas and heritage family conflicts.',
  },
  {
    id: 4,
    slug: 'omoni-oboli',
    name: 'Omoni Oboli',
    role_notes:
      'Director, producer, and actor whose catalog bridges theatrical Nollywood craft with high-retention digital YouTube premieres.',
  },
  {
    id: 5,
    slug: 'bimbo-ademoye',
    name: 'Bimbo Ademoye',
    role_notes:
      'Versatile lead acclaimed for sharp comedic timing and grounded dramatic turns in contemporary Nigerian domestic storytelling.',
  },
  {
    id: 6,
    slug: 'uche-montana',
    name: 'Uche Montana',
    role_notes:
      'Lead actor specializing in driven young professionals navigating loyalty, ambition, and modern Lagos relationships.',
  },
  {
    id: 7,
    slug: 'clinton-joshua',
    name: 'Clinton Joshua',
    role_notes:
      'Frequent romantic co-lead recognized for understated emotional restraint and strong ensemble chemistry.',
  },
  {
    id: 8,
    slug: 'ebube-obio',
    name: 'Ebube Obio',
    role_notes:
      'Character actor celebrated for scene-stealing comic relief and fierce household loyalty arcs.',
  },
  {
    id: 9,
    slug: 'ngozi-ezeonu',
    name: 'Ngozi Ezeonu',
    role_notes:
      'Veteran Nollywood matriarch figure whose presence anchors intergenerational family reckonings and royal compound narratives.',
  },
  {
    id: 10,
    slug: 'uzor-arukwe',
    name: 'Uzor Arukwe',
    role_notes:
      'Acclaimed actor noted for commanding corporate antagonists, protective brothers, and deeply textured dramatic leads.',
  },
  {
    id: 11,
    slug: 'chidi-dike',
    name: 'Chidi Dike',
    role_notes:
      'Rising leading man appearing across major Lagos romance and suspense features with measured screen poise.',
  },
  {
    id: 12,
    slug: 'sandra-okunzuwa',
    name: 'Sandra Okunzuwa',
    role_notes:
      'Legal and dramatic performer often portraying principled professionals caught inside high-stakes family secrets.',
  },
];

export const INITIAL_MOVIES = [
  {
    id: 1,
    youtube_video_id: 'dQw4w9WgXcQ',
    channel_id: 1,
    slug: 'lanterns-over-victoria-island',
    title: 'Lanterns Over Victoria Island',
    release_date: '2026-12-18',
    duration_seconds: 6480,
    thumbnail_url: GENERATED_STILLS.lagosTerrace,
    synopsis:
      'When architectural restorer Amara returns to Lagos to oversee the sale of her late father’s waterfront hotel in Victoria Island, she discovers a ten-year silent equity agreement binding the property to Tunde, the investment director who walked out of her engagement without explanation. Over four tense evenings of contract audits and family dinners, old loyalties collide with an imminent corporate buyout that threatens to erase her family’s legacy.',
    ending_explained:
      'In the final terrace confrontation, Amara uncovers the original hand-signed ledger proving Tunde had quietly absorbed her father’s defaulted bank note to prevent foreclosure—sacrificing their wedding to keep her mother’s clinic solvent. Rather than signing the foreign acquisition deal, Amara restructures the hotel into a co-owned family trust. The ending underscores accountability over pride: forgiveness arrives not through grand declarations, but through transparent financial and emotional repair.',
    part_info: 'Full Feature',
    views_snapshot: 2840000,
    published_at: '2026-12-18T17:00:00Z',
    editorial_locked: true,
    updated_at: '2026-12-24T12:00:00Z',
  },
  {
    id: 2,
    youtube_video_id: 'M7lc1UVf-VE',
    channel_id: 4,
    slug: 'the-heir-of-ikoyi-estate',
    title: 'The Heir of Ikoyi Estate',
    release_date: '2026-12-15',
    duration_seconds: 7140,
    thumbnail_url: GENERATED_STILLS.ikoyiEstate,
    synopsis:
      'Following the sudden hospitalization of industrialist Chief Balogun, three estranged siblings gather at the family’s sandstone Ikoyi residence to contest trusteeship of his shipping conglomerate. As long-buried codicils emerge from the estate library, the matriarch confronts decades of quiet favoritism that pitted competence against birthright.',
    ending_explained:
      'Chief Balogun’s recovery reveals that the disputed codicil was a deliberate test of stewardship rather than a final transfer of power. The daughter who protected the dockworkers’ pension fund during the crisis is named managing chair, while the older brothers must earn board seats through regional turnaround assignments. The film argues that inheritance without character rapidly liquidates generational wealth.',
    part_info: 'Part 1 & 2 Complete',
    views_snapshot: 3420000,
    published_at: '2026-12-15T16:30:00Z',
    editorial_locked: true,
    updated_at: '2026-12-23T15:00:00Z',
  },
  {
    id: 3,
    youtube_video_id: 'aqz-KE-bpKQ',
    channel_id: 5,
    slug: 'rain-and-coffee-in-lekki',
    title: 'Rain and Coffee in Lekki',
    release_date: '2026-12-12',
    duration_seconds: 5820,
    thumbnail_url: GENERATED_STILLS.lekkiCafe,
    synopsis:
      'Two fiercely independent neighbors—an artisanal roastery owner trying to keep her Lekki lease alive and a newly relocated product architect mourning a broken engagement—are forced to share a commercial courtyard during Lagos’s peak rainy season. What begins as a dispute over generator noise and delivery vans softens into an unhurried afternoon ritual over single-origin coffee.',
    ending_explained:
      'When the landlord receives an unsolicited offer from a luxury retail chain, the architect uses his design studio’s capital to co-sign a five-year community courtyard renewal lease without demanding creative control. In the closing cafe scene, the pair trade their guarded routines for an honest fresh start, illustrating how everyday kindness rebuilds trust faster than theatrical romance.',
    part_info: 'Full Feature',
    views_snapshot: 2190000,
    published_at: '2026-12-12T15:00:00Z',
    editorial_locked: true,
    updated_at: '2026-12-22T10:15:00Z',
  },
  {
    id: 4,
    youtube_video_id: 'ScMzIvxBSi4',
    channel_id: 2,
    slug: 'midnight-verdict-lagos',
    title: 'Midnight Verdict',
    release_date: '2026-12-10',
    duration_seconds: 6900,
    thumbnail_url: GENERATED_STILLS.midnightVerdict,
    synopsis:
      'Senior commercial litigator Kemi Adeyemi is handed the defense of a prominent fintech founder accused of concealing municipal bond liabilities. Working past midnight in her Victoria Island chambers, she notices a forged signature date linking the fraud back to her own law firm’s senior partner—forcing her to choose between partnership elevation and judicial integrity.',
    ending_explained:
      'Kemi submits the authenticated metadata audit directly to the presiding commercial judge before the morning injunction hearing, triggering an immediate recusal of her senior partner and protecting minority retail investors. Though she resigns from the prestige firm, the final sequence shows her founding an independent compliance practice, affirming that reputation built on truth outlasts institutional patronage.',
    part_info: 'Full Feature',
    views_snapshot: 1875000,
    published_at: '2026-12-10T18:00:00Z',
    editorial_locked: true,
    updated_at: '2026-12-21T09:45:00Z',
  },
  {
    id: 5,
    youtube_video_id: 'ysz5S6PUM-U',
    channel_id: 7,
    slug: 'the-courtyard-covenant',
    title: 'The Courtyard Covenant',
    release_date: '2026-12-08',
    duration_seconds: 7380,
    thumbnail_url: GENERATED_STILLS.villageCovenant,
    synopsis:
      'Called home from Abuja to settle a boundary dispute between two allied royal houses in Anambra, young historian Chinedu uncovers an oral covenant sworn three generations earlier that forbids either clan from selling ancestral farmland to outside extractors. Navigating elder councils and ambitious cousins, he must prove that custom can protect modern livelihoods.',
    ending_explained:
      'During the full council assembly, Chinedu brings forward the surviving matriarch witness and the woven coral tally confirming the original shared stewardship pact. The elders reject the private land buyout and establish a joint agricultural cooperative led by younger townspeople from both houses. The moral center rests on continuity: tradition endures when it defends the vulnerable rather than serving narrow status.',
    part_info: 'Part 1 of 2',
    views_snapshot: 2630000,
    published_at: '2026-12-08T14:00:00Z',
    editorial_locked: true,
    updated_at: '2026-12-20T18:30:00Z',
  },
  {
    id: 6,
    youtube_video_id: 'jNQXAC9IVRw',
    channel_id: 6,
    slug: 'morning-tea-after-silence',
    title: 'Morning Tea After Silence',
    release_date: '2026-12-05',
    duration_seconds: 5640,
    thumbnail_url: GENERATED_STILLS.secondChance,
    synopsis:
      'After five years of polite distance following a family wedding fallout, textile curator Adaora moves back into her mother’s Surulere home for two weeks to prepare for an exhibition in Accra. Forced into close proximity over quiet morning tea, mother and daughter unpack decades of unspoken expectations, grief, and hard-won independence.',
    ending_explained:
      'Adaora discovers her mother had carefully archived every press clipping and sketch from her early career despite voicing doubts at the time. Their closing conversation moves past seeking retroactive permission into adult mutual respect—highlighting how intergenerational healing begins when parents and children listen without trying to rewrite the past.',
    part_info: 'Full Feature',
    views_snapshot: 1540000,
    published_at: '2026-12-05T13:15:00Z',
    editorial_locked: true,
    updated_at: '2026-12-19T14:20:00Z',
  },
  {
    id: 7,
    youtube_video_id: 'LXb3EKWsInQ',
    channel_id: 3,
    slug: 'the-reluctant-partner',
    title: 'The Reluctant Partner',
    release_date: '2026-12-02',
    duration_seconds: 6180,
    thumbnail_url: GENERATED_STILLS.lagosTerrace,
    synopsis:
      'When a boutique hospitality group merges with a stubborn family-run logistics firm, operations lead Emeka and marketing strategist Damilola are paired to salvage the flagship Abuja launch. Clashing over timelines, pride, and rival mentors, the two discover that the sabotage threatening their contract is coming from inside the executive steering committee.',
    ending_explained:
      'By pooling their separate vendor audits, Emeka and Damilola expose the inflated procurement invoices planted by a rival VP. The board validates their joint launch blueprint and promotes both leads as co-directors, closing with an understated agreement to stop treating vulnerability as weakness.',
    part_info: 'Full Feature',
    views_snapshot: 2950000,
    published_at: '2026-12-02T16:00:00Z',
    editorial_locked: true,
    updated_at: '2026-12-18T11:30:00Z',
  },
  {
    id: 8,
    youtube_video_id: 'tgbNymZ7vqY',
    channel_id: 1,
    slug: 'letters-to-maryland-crescent',
    title: 'Letters to Maryland Crescent',
    release_date: '2026-11-28',
    duration_seconds: 6300,
    thumbnail_url: GENERATED_STILLS.secondChance,
    synopsis:
      'While renovating her grandmother’s duplex on Maryland Crescent in Ikeja, newly single pediatrician Dr. Nneka finds an unopened bundle of 1994 correspondence addressed to a family friend no one ever mentions. Tracing the letters across Lagos introduces her to a widower architect whose own family history intersects with her grandmother’s quiet sacrifice.',
    ending_explained:
      'The letters reveal that Nneka’s grandmother anonymously funded the education of the architect’s late sister after a devastating fire. Returning the correspondence closes a thirty-year circle of gratitude and gives Nneka the courage to open her own life to companionship again.',
    part_info: 'Full Feature',
    views_snapshot: 1980000,
    published_at: '2026-11-28T17:30:00Z',
    editorial_locked: true,
    updated_at: '2026-12-17T10:00:00Z',
  },
  {
    id: 9,
    youtube_video_id: 'C0DPdy98e4c',
    channel_id: 3,
    slug: 'clause-seven-of-the-will',
    title: 'Clause Seven of the Will',
    release_date: '2026-11-24',
    duration_seconds: 6720,
    thumbnail_url: GENERATED_STILLS.ikoyiEstate,
    synopsis:
      'A celebrated Lagos restaurateur leaves his flagship Victoria Island dining room to two former apprentices who have not spoken in four years—on the strict condition in Clause Seven that they run the winter tasting season together without missing a single service.',
    ending_explained:
      'After an electrical outage nearly ruins the anniversary dinner, the two chefs improvise an open-courtyard menu that earns acclaim from food critics and regulars alike. Having outgrown the resentment over who deserved head chef years ago, they sign the partnership charter and expand the mentor’s culinary apprenticeship fund.',
    part_info: 'Part 1 & 2 Complete',
    views_snapshot: 2410000,
    published_at: '2026-11-24T15:45:00Z',
    editorial_locked: true,
    updated_at: '2026-12-16T08:00:00Z',
  },
  {
    id: 10,
    youtube_video_id: 'hY7m5jjJ9mM',
    channel_id: 2,
    slug: 'before-the-harmattan-clears',
    title: 'Before the Harmattan Clears',
    release_date: '2026-11-19',
    duration_seconds: 6060,
    thumbnail_url: GENERATED_STILLS.midnightVerdict,
    synopsis:
      'An investigative podcast producer returns to Enugu during peak harmattan to re-examine a closed municipal bridge collapse case from 2016. As retired engineers slowly break their silence, she realizes her own uncle signed off on the altered safety ledger under duress.',
    ending_explained:
      'Rather than publishing an ambush episode, the producer confronts her uncle privately and persuades him to deliver sworn testimony before the state oversight panel. The finale balances journalistic duty with compassion, showing that genuine accountability requires giving compromised witnesses a pathway to tell the truth.',
    part_info: 'Full Feature',
    views_snapshot: 1620000,
    published_at: '2026-11-19T16:10:00Z',
    editorial_locked: true,
    updated_at: '2026-12-15T12:40:00Z',
  },
];

export const INITIAL_MOVIE_CAST = [
  { id: 1, movie_id: 1, cast_member_id: 1, character_name: 'Amara Okafor', credit_order: 1 },
  { id: 2, movie_id: 1, cast_member_id: 2, character_name: 'Tunde Williams', credit_order: 2 },
  { id: 3, movie_id: 1, cast_member_id: 9, character_name: 'Mrs. Okafor', credit_order: 3 },
  { id: 4, movie_id: 2, cast_member_id: 10, character_name: 'Nonso Balogun', credit_order: 1 },
  { id: 5, movie_id: 2, cast_member_id: 3, character_name: 'Chisom Balogun', credit_order: 2 },
  { id: 6, movie_id: 2, cast_member_id: 9, character_name: 'Lady Beatrice Balogun', credit_order: 3 },
  { id: 7, movie_id: 3, cast_member_id: 5, character_name: 'Tomiwa Adebola', credit_order: 1 },
  { id: 8, movie_id: 3, cast_member_id: 7, character_name: 'Ifeanyi Eze', credit_order: 2 },
  { id: 9, movie_id: 3, cast_member_id: 8, character_name: 'Bisi', credit_order: 3 },
  { id: 10, movie_id: 4, cast_member_id: 4, character_name: 'Kemi Adeyemi', credit_order: 1 },
  { id: 11, movie_id: 4, cast_member_id: 12, character_name: 'Barrister Ronke', credit_order: 2 },
  { id: 12, movie_id: 4, cast_member_id: 10, character_name: 'Gideon Coker', credit_order: 3 },
  { id: 13, movie_id: 5, cast_member_id: 3, character_name: 'Uloaku', credit_order: 1 },
  { id: 14, movie_id: 5, cast_member_id: 11, character_name: 'Chinedu', credit_order: 2 },
  { id: 15, movie_id: 5, cast_member_id: 9, character_name: 'Lolo Nkechi', credit_order: 3 },
  { id: 16, movie_id: 6, cast_member_id: 6, character_name: 'Adaora Nwosu', credit_order: 1 },
  { id: 17, movie_id: 6, cast_member_id: 9, character_name: 'Mummy Nwosu', credit_order: 2 },
  { id: 18, movie_id: 6, cast_member_id: 7, character_name: 'Seyi', credit_order: 3 },
  { id: 19, movie_id: 7, cast_member_id: 2, character_name: 'Emeka Obi', credit_order: 1 },
  { id: 20, movie_id: 7, cast_member_id: 6, character_name: 'Damilola Bankole', credit_order: 2 },
  { id: 21, movie_id: 7, cast_member_id: 8, character_name: 'Chuka', credit_order: 3 },
  { id: 22, movie_id: 8, cast_member_id: 1, character_name: 'Dr. Nneka', credit_order: 1 },
  { id: 23, movie_id: 8, cast_member_id: 11, character_name: 'Deji Fashola', credit_order: 2 },
  { id: 24, movie_id: 9, cast_member_id: 2, character_name: 'Chef Kola', credit_order: 1 },
  { id: 25, movie_id: 9, cast_member_id: 5, character_name: 'Chef Simi', credit_order: 2 },
  { id: 26, movie_id: 10, cast_member_id: 4, character_name: 'Zainab Bello', credit_order: 1 },
  { id: 27, movie_id: 10, cast_member_id: 12, character_name: 'Engr. Tolani', credit_order: 2 },
];

export const INITIAL_SYNC_RUNS = [
  {
    id: 1,
    source: 'cron_webhook',
    status: 'success',
    items_imported: 10,
    error_message: '',
    ran_at: '2026-12-26T06:00:00Z',
  },
  {
    id: 2,
    source: 'cli_seed',
    status: 'success',
    items_imported: 7,
    error_message: '',
    ran_at: '2026-12-20T09:00:00Z',
  },
];

export const CURATED_LISTS = [
  {
    slug: 'trending-this-week',
    title: 'Trending Nollywood Releases',
    subtitle: 'Most talked-about official YouTube premieres indexed across our seven creator channel hubs.',
    criteria: 'recent',
  },
  {
    slug: 'most-viewed',
    title: 'Most-Viewed YouTube Features',
    subtitle: 'Full-length Nollywood releases ranked by recorded YouTube view snapshots.',
    criteria: 'views',
  },
  {
    slug: 'essential-dramas',
    title: 'Essential Lagos & Family Dramas',
    subtitle: 'Editorial picks with complete cast credit tables, plot breakdowns, and ending analyses.',
    criteria: 'editorial',
  },
  {
    slug: 'multi-part-sagas',
    title: 'Multi-Part Sagas & Complete Editions',
    subtitle: 'Extended two-part family epics and complete editions indexed with clear part guides.',
    criteria: 'multipart',
  },
];
