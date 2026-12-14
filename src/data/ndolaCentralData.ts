import type {
  Announcement,
  ChurchEvent,
  ChurchReport,
  Department,
  ElderMember,
  Publication,
  Sermon,
  WorshipScheduleItem,
} from '../types/church';

export const CHURCH_PROFILE = {
  name: 'Ndola Central Seventh-day Adventist Church',
  shortName: 'Ndola Central SDA',
  district: 'Ndola Central District',
  establishedYear: 1970,
  originsYear: 1958,
  sanctuaryYear: 2001,
  districtStatusYear: 2022,
  slogan2026: 'Anchored in unity, advanced by the gospel',
  sloganScripture: 'Acts 2:42, 46–47',
  mission:
    'To proclaim the everlasting gospel of Jesus Christ, as embraced in the three angels’ message, and to make disciples of Christ’s soon coming in Ndola and beyond.',
  missionScripture: 'Matthew 28:19–20 (NKJV)',
  vision:
    'To be a vibrant Adventist family of the saved, faithfully and harmoniously living believers with relevance to the community, worshiping in an exemplary manner as we wait for the second coming of the Lord Jesus Christ.',
  address: 'Plot No. 9433 Independence Way, P.O. Box 71366, Town Center, Ndola, Zambia',
  phone: '0979722907',
  facebookUrl: 'https://www.facebook.com/photo/?fbid=122106485504303943&set=a.122106485366303943',
  pastor: 'Pastor Dr. Chibwabwa',
};

export const WORSHIP_SCHEDULE: WorshipScheduleItem[] = [
  {
    day: 'Saturday',
    time: '08:00 AM',
    title: "Sabbath School Teachers' Class",
    description: 'Weekly lesson study preparation and prayer for all Sabbath School teachers.',
  },
  {
    day: 'Saturday',
    time: '09:00 AM',
    title: 'Sabbath School',
    description: 'Song service, mission spotlight, and interactive Bible study classes for all ages.',
  },
  {
    day: 'Saturday',
    time: '11:00 AM',
    title: 'Divine Worship Service',
    description: 'Congregational worship, special music by church choirs, tithes & offerings, and the preached Word.',
  },
  {
    day: 'Saturday',
    time: '02:00 PM',
    title: 'Departmental & Council Meetings',
    description: 'AYM, AMM, Dorcas, Women’s Ministries, Children’s Ministries, and Church Council sessions.',
  },
  {
    day: 'Saturday',
    time: '03:00 PM',
    title: 'Afternoon Bible Study',
    description: 'Deep-dive doctrinal and prophetic scripture study open to members and visitors.',
  },
  {
    day: 'Wednesday',
    time: '05:30 PM – 06:30 PM',
    title: 'Mid-Week Vespers & Prayer',
    description: 'Mid-week spiritual renewal, testimonies, and intercessory prayer.',
  },
  {
    day: 'Friday',
    time: '05:30 PM – 06:30 PM',
    title: 'Sabbath Welcome Vespers',
    description: 'Welcoming the Sabbath hours together in praise, scripture reflection, and prayer.',
  },
];

export const INITIAL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'ann-1',
    title: 'Year-End Holy Communion & Ordinance of Humility',
    category: 'Board Notice',
    date: '2026-12-06',
    pinned: true,
    body: 'All baptized members and visiting believers in good and regular standing are invited to prepare spiritually for our Year-End Holy Communion service on Sabbath, 26 December 2026 during Divine Worship.',
    contact: 'Head Elder C. Kalumba — 0979722907',
  },
  {
    id: 'ann-2',
    title: 'Dorcas Community Care Drive — Town Center & Kalewa',
    category: 'Dorcas & Community',
    date: '2026-12-05',
    pinned: true,
    body: 'Dorcas Society is collecting non-perishable food items, gently used clothing, and school supplies every Wednesday (14:00–16:00), Saturday (14:00–15:00), and Sunday (14:00–16:00) for vulnerable families across Ndola.',
    contact: 'Elder Shimalukwe (Supervising Elder)',
  },
  {
    id: 'ann-3',
    title: 'AYM Youth Choir & Bible Bowl Rehearsals',
    category: 'Youth & AYM',
    date: '2026-12-04',
    body: 'All Adventist Youth, Ambassadors, and Pathfinders are reminded to attend Sabbath afternoon sessions (14:00–15:00) and Sunday afternoon rehearsals (14:00–16:00) at the main sanctuary.',
  },
];

export const DEPARTMENTS: Department[] = [
  {
    id: 'sabbath-school',
    name: 'Sabbath School & Personal Ministries',
    shortName: 'Sabbath School & PM',
    supervisingElder: 'Elder Shimalukwe (VOP & Personal Ministries)',
    meetingTimes: 'Saturdays 08:00 AM (Teachers) & 09:00 AM (Main School)',
    manualRole:
      'Serves as the primary religious education system of the local church—fostering fellowship, community outreach, systematic Bible study, and world mission support.',
    activities: ['Adult & Youth Lesson Classes', 'Voice of Prophecy (VOP) Bible School', 'Neighborhood Care Groups'],
  },
  {
    id: 'aym',
    name: 'Adventist Youth Ministries (AYM)',
    shortName: 'AYM',
    meetingTimes: 'Saturdays 14:00 – 15:00 & Sundays 14:00 – 16:00',
    manualRole:
      'Equips youth, Ambassadors, Pathfinders, and Adventurers to save youth from sin and guide them into active Christian service and leadership.',
    activities: ['Pathfinder & Adventurer Clubs', 'Youth Bible Bowl', 'Campus & City Outreach'],
  },
  {
    id: 'dorcas',
    name: 'Adventist Community Services (Dorcas Society)',
    shortName: 'Dorcas / ACS',
    supervisingElder: 'Elder Shimalukwe',
    meetingTimes: 'Wednesdays 14:00 – 16:00, Saturdays 14:00 – 15:00 & Sundays 14:00 – 16:00',
    manualRole:
      'Demonstrates Christ’s compassion by relieving poverty, assisting disaster-affected families, and running practical community uplift programs.',
    activities: ['Welfare & Food Distribution', 'Hospital & Prison Visitation', 'Skills & Literacy Support'],
  },
  {
    id: 'amm',
    name: 'Adventist Men’s Ministries (AMO)',
    shortName: 'AMM / AMO',
    supervisingElder: 'Elder Shimalukwe',
    meetingTimes: 'Saturdays 14:00 – 15:00',
    manualRole:
      'Mentors men in spiritual leadership, Christ-centered family life, personal evangelism, and stewardship of church facilities.',
    activities: ['Men’s Prayer Breakfasts', 'Sanctuary Maintenance Drives', 'Personal Evangelism Teams'],
  },
  {
    id: 'womens',
    name: "Women's Ministries",
    shortName: "Women's Ministries",
    meetingTimes: 'Saturdays 14:00 – 16:00',
    manualRole:
      'Uplifts, encourages, and challenges Adventist women in their daily walk as disciples of Jesus Christ and mentors to younger generations.',
    activities: ['Women’s Prayer & Mentorship Circles', 'Home & Family Enrichment', 'Community Health Visits'],
  },
  {
    id: 'childrens',
    name: "Children's Ministries",
    shortName: "Children's Ministries",
    meetingTimes: 'Saturdays 09:00 AM (Cradle Roll–Juniors) & 14:00 – 16:00',
    manualRole:
      'Nurtures the faith of children from birth through age fourteen, leading them into a loving, serving relationship with Jesus.',
    activities: ['Cradle Roll, Kindergarten & Primary Classes', 'Children’s Sabbath Programs', 'Vacation Bible School'],
  },
];

export const UPCOMING_EVENTS: ChurchEvent[] = [
  {
    id: 'evt-1',
    title: 'End-of-Year Week of Spiritual Emphasis',
    date: '2026-12-13',
    time: '17:30 – 19:00 Daily',
    location: 'Main Sanctuary, Plot 9433 Independence Way',
    category: 'Prayer & Revival',
    description: 'Evening revival messages reflecting on God’s faithfulness in 2026 and preparing hearts for the new year.',
  },
  {
    id: 'evt-2',
    title: 'Year-End Holy Communion & Ordinance of Humility',
    date: '2026-12-26',
    time: '11:00 AM',
    location: 'Ndola Central SDA Sanctuary',
    category: 'Worship & Ordinance',
    description: 'Quarterly foot-washing service and celebration of the Lord’s Supper.',
  },
  {
    id: 'evt-3',
    title: 'New Year Consecration & Thanksgiving Sabbath',
    date: '2027-01-02',
    time: '09:00 AM – 04:00 PM',
    location: 'Ndola Central SDA Sanctuary',
    category: 'Worship & Ordinance',
    description: 'Dedicated Sabbath of family consecration, testimonies, and district mission launch for 2027.',
  },
  {
    id: 'evt-4',
    title: 'Ten Days of Prayer',
    date: '2027-01-06',
    time: '05:30 PM – 06:30 PM',
    location: 'Main Sanctuary & Care Groups',
    category: 'Prayer & Revival',
    description: 'Global Seventh-day Adventist united prayer initiative seeking the outpouring of the Holy Spirit.',
  },
  {
    id: 'evt-5',
    title: 'Q1 Church Business Meeting',
    date: '2027-01-24',
    time: '09:00 AM',
    location: 'Fellowship Hall',
    category: 'Business',
    description: 'Review of Q4 2026 Clerk and Treasury reports and approval of 2027 departmental budgets.',
  },
];

export const REPORTS: ChurchReport[] = [
  {
    id: 'rep-1',
    title: '2026 Annual Evangelism & Baptismal Summary',
    quarter: 'Q4 2026',
    category: 'Evangelism & Outreach',
    restricted: false,
    summary: 'Overview of baptisms, Voice of Prophecy graduates, and daughter church outreach across Ndola Central District.',
    fileSize: '1.2 MB PDF',
  },
  {
    id: 'rep-2',
    title: 'Church Clerk Membership & Attendance Statistical Report',
    quarter: 'Q4 2026',
    category: 'Clerk Statistical',
    restricted: true,
    summary: 'Official membership roll updates, transfers, and Sabbath School attendance trends (Members Only).',
    fileSize: '840 KB PDF',
  },
  {
    id: 'rep-3',
    title: 'Stewardship, Tithe & Local Church Budget Statement',
    quarter: 'Q4 2026',
    category: 'Stewardship & Treasury',
    restricted: true,
    summary: 'Detailed income and departmental expenditure statement presented to the Church Business Meeting (Members Only).',
    fileSize: '1.5 MB PDF',
  },
];

export const PUBLICATIONS: Publication[] = [
  {
    id: 'pub-1',
    title: 'A Historical Journey of Faith: The Story of Ndola Central Church',
    type: 'History Booklet',
    issueDate: 'November 2025 Edition',
    summary:
      'Chronicles Ndola Central’s heritage from Elder Henry Crosby’s family in 1958, organization in 1970, planting Hillcrest, Northrise, and Kalewa, moving into the Independence Way sanctuary in 2001, to District elevation in 2022.',
    isFeaturedHistory: true,
  },
  {
    id: 'pub-2',
    title: 'Journey of Faith — Quarterly Parish Newsletter',
    type: 'Newsletter',
    issueDate: 'Q4 2026 Issue',
    summary: 'Congregational testimonies, department highlights, family milestones, and pastoral reflections from Dr. Chibwabwa.',
  },
  {
    id: 'pub-3',
    title: 'Adult Sabbath School Bible Study Guide',
    type: 'Study Guide',
    issueDate: 'Current Quarter',
    summary: 'Daily Bible study lessons and teacher helps for personal and class study.',
    externalUrl: 'https://www.sabbath.school/',
  },
  {
    id: 'pub-4',
    title: 'Ellen G. White Complete Published Writings',
    type: 'Study Guide',
    issueDate: 'Official Archive',
    summary: 'Searchable Spirit of Prophecy library including Steps to Christ, The Desire of Ages, and The Great Controversy.',
    externalUrl: 'https://m.egwwritings.org/',
  },
];
export const PASTORAL_LEADERSHIP = {
  title: 'District & Church Pastor',
  name: 'Pastor Dr. Chibwabwa',
  district: 'Ndola Central District',
  phone: '+260 976855924',
  phoneHref: 'tel:+260976855924',
};

export const SERVING_ELDERS: ElderMember[] = [
  {
    name: 'Elder Preston Hangulu',
    role: 'First Elder',
    portfolios: 'Clerical and Treasury',
  },
  {
    name: 'Elder Dominic Banda',
    role: 'Secretary',
    portfolios: 'Children and Youth Ministries',
  },
  {
    name: 'Elder Kennedy Sakala',
    role: 'Secretary',
    portfolios: 'Deacons, Communication and Education',
  },
  {
    name: 'Elder Remmy Mulambo',
    role: 'Church Elder',
    portfolios: 'Family Life, Stewardship and Church Building',
  },
  {
    name: 'Elder Haggai Moono',
    role: 'Church Elder',
    portfolios: 'Health/Women Ministries and Interest Coordinator',
  },
  {
    name: 'Elder Matafwali',
    role: 'Church Elder',
    portfolios: 'Music, Religious Liberty and Prayer Ministries',
  },
  {
    name: 'Elder Edgar Shimalukwa',
    role: 'Church Elder',
    portfolios: 'VOP, Dorcas, AMO and Personal Ministries',
  },
  {
    name: 'Elder Oscar Mwanakampwe',
    role: 'Church Elder',
    portfolios: 'Possibilities Ministries, Sabbath School, SOP & Publishing',
  },
];export const PAST_PASTORS: string[] = [
  'Pastor R.P. Goma',
  'Pastor Sinyangwe (late)',
  'Pastor D. Chende (late)',
  'Pastor Mwinga (late)',
  'Pastor Lupambo',
  'Pastor C. Kabanje',
  'Pastor Poso',
  'Pastor C. Malemuna (now Chief Nkambo)',
  'Pastor J. Chapuswike (late)',
  'Pastor A. Nchepeshi',
  'Pastor M. Kauseni',
  'Pastor J. Chitebeta',
  'Pastor Best Longwe (First District Pastor, 2022)',
  'Pastor W. Zemba',
  'Pastor Mesa',
];

export const SERMONS_ARCHIVE: Sermon[] = [
  {
    id: 'ser-1',
    title: 'Anchored in Unity, Advanced by the Gospel',
    speaker: 'Pastor Dr. Chibwabwa',
    series: '2026 Annual Theme Series',
    scripture: 'Acts 2:42, 46–47',
    date: '2026-11-28',
    duration: '44 mins',
    summary: 'How apostolic fellowship, doctrinal steadfastness, and united prayer propel Ndola Central into mission.',
  },
  {
    id: 'ser-2',
    title: 'Remembering the Way the Lord Has Led Us',
    speaker: 'Elder C. Kalumba',
    series: 'Heritage & Faithfulness',
    scripture: 'Psalm 127:1 & Matthew 16:18',
    date: '2026-11-14',
    duration: '38 mins',
    summary: 'Lessons of perseverance from six decades of Adventist witness in Ndola.',
  },
  {
    id: 'ser-3',
    title: 'Disciples of the Three Angels’ Message',
    speaker: 'Pastor Dr. Chibwabwa',
    series: 'Everlasting Gospel',
    scripture: 'Revelation 14:6–12 & Matthew 28:19–20',
    date: '2026-10-31',
    duration: '47 mins',
    summary: 'Living out the three angels’ message with compassion and urgency across our neighborhoods.',
  },
];