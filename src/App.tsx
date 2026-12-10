import { useEffect, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Headphones,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Phone,
  Pin,
  Play,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Unlock,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import type { Announcement, ChurchEvent, ChurchReport, PageRoute, Sermon } from './types/church';
import {
  CHURCH_PROFILE,
  DEPARTMENTS,
  INITIAL_ANNOUNCEMENTS,
  PAST_PASTORS,
  PUBLICATIONS,
  REPORTS,
  SERMONS_ARCHIVE,
  SERVING_ELDERS,
  UPCOMING_EVENTS,
  WORSHIP_SCHEDULE,
} from './data/ndolaCentralData';
import { supabase } from './lib/supabase';

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'announcements', label: 'Announcements' },
  { id: 'departments', label: 'Departments' },
  { id: 'reports', label: 'Reports' },
  { id: 'events', label: 'Events' },
  { id: 'publications', label: 'Publications' },
  { id: 'directory', label: 'Directory' },
  { id: 'sermons', label: 'Sermons' },
];

export function App() {
  const [activePage, setActivePage] = useState<PageRoute>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Live Supabase Auth & Role State
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<'guest' | 'member' | 'clerk' | 'admin'>('guest');
  const [userName, setUserName] = useState<string>('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');

  // Live Database State (seeded with local fallback for instant first paint)
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);
  const [events, setEvents] = useState<ChurchEvent[]>(UPCOMING_EVENTS);
  const [reports, setReports] = useState<ChurchReport[]>(REPORTS);
  const [sermons, setSermons] = useState<Sermon[]>(SERMONS_ARCHIVE);
  const [dbConnected, setDbConnected] = useState(false);

  // Announcement Admin Form State
  const [annFilter, setAnnFilter] = useState<string>('All');
  const [showNewAnnForm, setShowNewAnnForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<Announcement['category']>('General');
  const [newBody, setNewBody] = useState('');
  const [newContact, setNewContact] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Report PDF Upload Form State (Clerk/Admin)
  const [showUploadReport, setShowUploadReport] = useState(false);
  const [repTitle, setRepTitle] = useState('');
  const [repQuarter, setRepQuarter] = useState('Q4 2026');
  const [repCategory, setRepCategory] = useState<ChurchReport['category']>('Clerk Statistical');
  const [repRestricted, setRepRestricted] = useState(true);
  const [repSummary, setRepSummary] = useState('');
  const [repFile, setRepFile] = useState<File | null>(null);

  const [sermonQuery, setSermonQuery] = useState('');
  const [audioOnlyMode, setAudioOnlyMode] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const isMemberLoggedIn = Boolean(session);
  const isClerkAdmin = userRole === 'clerk' || userRole === 'admin';

  // Fetch user profile & role from public.profiles
  const loadUserProfile = async (currentSession: Session | null) => {
    if (!currentSession?.user) {
      setUserRole('guest');
      setUserName('');
      return;
    }
    const { data } = await supabase
      .from('profiles')
      .select('full_name, role')
      .eq('id', currentSession.user.id)
      .single();

    if (data) {
      setUserRole((data.role as 'member' | 'clerk' | 'admin') || 'member');
      setUserName(data.full_name || currentSession.user.email || 'Member');
    } else {
      setUserRole('member');
      setUserName(currentSession.user.email || 'Member');
    }
  };

  // Load live data from Supabase tables
  const fetchChurchData = async () => {
    try {
      const [annRes, evtRes, repRes, serRes] = await Promise.all([
        supabase.from('announcements').select('*').order('pinned', { ascending: false }).order('created_at', { ascending: false }),
        supabase.from('events').select('*').order('event_date', { ascending: true }),
        supabase.from('reports').select('*').order('created_at', { ascending: false }),
        supabase.from('sermons').select('*').order('sermon_date', { ascending: false }),
      ]);

      if (!annRes.error && annRes.data && annRes.data.length > 0) {
        setAnnouncements(
          annRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            category: row.category,
            date: row.created_at?.split('T')[0] || '',
            pinned: row.pinned,
            body: row.body,
            contact: row.contact || undefined,
          }))
        );
      }

      if (!evtRes.error && evtRes.data && evtRes.data.length > 0) {
        setEvents(
          evtRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            date: row.event_date,
            time: row.event_time,
            location: row.location,
            category: row.category,
            description: row.description,
          }))
        );
      }

      if (!repRes.error && repRes.data && repRes.data.length > 0) {
        setReports(
          repRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            quarter: row.quarter,
            category: row.category,
            restricted: row.restricted,
            summary: row.summary,
            fileSize: row.file_size || 'PDF Document',
            fileUrl: row.file_url || undefined,
          }))
        );
      }

      if (!serRes.error && serRes.data && serRes.data.length > 0) {
        setSermons(
          serRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            speaker: row.speaker,
            series: row.series,
            scripture: row.scripture,
            date: row.sermon_date,
            duration: row.duration,
            youtubeId: row.youtube_id || undefined,
            summary: row.summary,
          }))
        );
      }

      if (!annRes.error) {
        setDbConnected(true);
      }
    } catch {
      setDbConnected(false);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      loadUserProfile(initialSession);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      loadUserProfile(newSession);
      fetchChurchData();
    });

    fetchChurchData();

    return () => subscription.unsubscribe();
  }, []);

  const navigateTo = (page: PageRoute) => {
    setActivePage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthMessage('');

    if (authMode === 'signup') {
      const { error } = await supabase.auth.signUp({
        email: authEmail.trim(),
        password: authPassword,
        options: {
          data: { full_name: authFullName.trim() },
        },
      });
      if (error) {
        setAuthMessage(error.message);
      } else {
        setAuthMessage('Account created! Check your email to confirm or sign in now.');
        setAuthMode('signin');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail.trim(),
        password: authPassword,
      });
      if (error) {
        setAuthMessage(error.message);
      } else {
        setShowAuthModal(false);
        setAuthEmail('');
        setAuthPassword('');
      }
    }
    setAuthLoading(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUserRole('guest');
    setUserName('');
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    setSubmitting(true);

    const { error } = await supabase.from('announcements').insert({
      title: newTitle.trim(),
      category: newCategory,
      body: newBody.trim(),
      contact: newContact.trim() || 'Church Clerk Office',
      pinned: true,
    });

    if (error) {
      alert(`Error saving announcement: ${error.message}`);
    } else {
      setNewTitle('');
      setNewBody('');
      setNewContact('');
      setShowNewAnnForm(false);
      await fetchChurchData();
    }
    setSubmitting(false);
  };

  const handleUploadReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repTitle.trim() || !repFile) return;
    setSubmitting(true);

    const filePath = `reports/${Date.now()}-${repFile.name.replace(/\s+/g, '-')}`;
    const { error: uploadError } = await supabase.storage
      .from('church-docs')
      .upload(filePath, repFile);

    if (uploadError) {
      alert(`File upload failed: ${uploadError.message}`);
      setSubmitting(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage.from('church-docs').getPublicUrl(filePath);
    const sizeKb = Math.max(1, Math.round(repFile.size / 1024));

    const { error: dbError } = await supabase.from('reports').insert({
      title: repTitle.trim(),
      quarter: repQuarter,
      category: repCategory,
      restricted: repRestricted,
      summary: repSummary.trim(),
      file_url: publicUrlData.publicUrl,
      file_size: `${sizeKb} KB PDF`,
    });

    if (dbError) {
      alert(`Database insert failed: ${dbError.message}`);
    } else {
      setRepTitle('');
      setRepSummary('');
      setRepFile(null);
      setShowUploadReport(false);
      await fetchChurchData();
    }
    setSubmitting(false);
  };

  const shareOnWhatsApp = (ann: Announcement) => {
    const text = `*${CHURCH_PROFILE.shortName} Notice*\n*${ann.title}*\n${ann.body}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const downloadCalendarEvent = (title: string, date: string, location: string, description: string) => {
    const cleanDate = date.replace(/-/g, '');
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `DTSTART:${cleanDate}T090000`,
      `DTEND:${cleanDate}T120000`,
      `SUMMARY:${title} - Ndola Central SDA`,
      `LOCATION:${location}`,
      `DESCRIPTION:${description}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/\s+/g, '-')}.ics`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredAnnouncements =
    annFilter === 'All' ? announcements : announcements.filter((a) => a.category === annFilter);

  const filteredSermons = sermons.filter(
    (s) =>
      s.title.toLowerCase().includes(sermonQuery.toLowerCase()) ||
      s.speaker.toLowerCase().includes(sermonQuery.toLowerCase()) ||
      s.scripture.toLowerCase().includes(sermonQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800">
      {/* Top Access & District Bar */}
      <div className="bg-sda-green-dark text-white text-xs py-2 px-4 border-b border-sda-gold/40">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="font-medium text-sda-gold-light">{CHURCH_PROFILE.district} • Est. 1970</span>
            <span className="hidden md:inline text-emerald-100">
              Plot 9433 Independence Way, Ndola
            </span>
            {dbConnected && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-900/80 text-emerald-300 text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Live DB
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isMemberLoggedIn ? (
              <>
                <span className="text-emerald-100 hidden sm:inline">
                  Welcome, <strong>{userName}</strong> ({userRole.toUpperCase()})
                </span>
                <button
                  onClick={handleSignOut}
                  className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-white font-medium flex items-center gap-1 transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAuthMode('signin');
                  setAuthMessage('');
                  setShowAuthModal(true);
                }}
                className="px-3 py-1 rounded bg-sda-gold hover:bg-sda-gold-light text-sda-green-dark font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" /> Member / Clerk Sign In
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Header & Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b-2 border-sda-gold shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => navigateTo('home')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <div className="w-11 h-11 rounded-full bg-sda-green-dark border-2 border-sda-gold flex items-center justify-center text-sda-gold-light font-serif font-bold text-lg shrink-0">
              SDA
            </div>
            <div>
              <p className="font-serif font-bold text-sda-green-dark text-base sm:text-lg leading-tight">
                Ndola Central
              </p>
              <p className="text-xs font-semibold tracking-wider uppercase text-sda-gold">
                Seventh-day Adventist Church
              </p>
            </div>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
                  activePage === item.id
                    ? 'bg-sda-green-dark text-white'
                    : 'text-slate-700 hover:bg-sda-mint hover:text-sda-green-dark'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Mobile Hamburger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-sda-green-dark hover:bg-sda-mint"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-3 grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`px-3 py-2.5 rounded-lg text-sm font-semibold text-left ${
                  activePage === item.id
                    ? 'bg-sda-green-dark text-white'
                    : 'bg-sda-mint/60 text-sda-green-dark'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}
      </header>

      {/* Main Content Router */}
      <main className="flex-1">
        {activePage === 'home' && (
          <div>
            {/* Hero Section */}
            <section className="bg-gradient-to-br from-sda-green-dark via-sda-green to-sda-green-dark text-white py-16 px-4 border-b-4 border-sda-gold">
              <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-7 space-y-5">
                  <span className="inline-block px-3.5 py-1 rounded-full bg-sda-gold/20 border border-sda-gold text-sda-gold-light text-xs font-bold uppercase tracking-wider">
                    2026 Theme • {CHURCH_PROFILE.sloganScripture}
                  </span>
                  <h1 className="font-serif text-3xl sm:text-5xl font-bold leading-tight">
                    “{CHURCH_PROFILE.slogan2026}”
                  </h1>
                  <p className="text-emerald-100 text-base sm:text-lg max-w-2xl leading-relaxed">
                    Welcome to {CHURCH_PROFILE.name}. Worshiping together in Town Center, Ndola since 1970 as a vibrant family preparing for the soon return of Jesus Christ.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => navigateTo('announcements')}
                      className="px-5 py-3 rounded-xl bg-sda-gold hover:bg-sda-gold-light text-sda-green-dark font-bold text-sm transition cursor-pointer"
                    >
                      Sabbath Announcements
                    </button>
                    <button
                      onClick={() => navigateTo('sermons')}
                      className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/30 text-white font-semibold text-sm transition cursor-pointer"
                    >
                      Sermons Archive
                    </button>
                  </div>
                </div>

                {/* Next Worship Quick Card */}
                <div className="lg:col-span-5 bg-white text-slate-800 rounded-2xl p-6 shadow-xl border-t-4 border-sda-gold">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-sda-green">
                      Sabbath Worship Times
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-sda-gold-pale text-sda-gold text-xs font-bold">
                      Every Saturday
                    </span>
                  </div>
                  <ul className="space-y-3 text-sm">
                    <li className="flex justify-between">
                      <span className="font-medium text-slate-600">Teachers&apos; Class</span>
                      <span className="font-bold text-sda-green-dark">08:00 AM</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="font-medium text-slate-600">Sabbath School</span>
                      <span className="font-bold text-sda-green-dark">09:00 AM</span>
                    </li>
                    <li className="flex justify-between bg-sda-mint p-2.5 rounded-lg">
                      <span className="font-bold text-sda-green-dark">Divine Worship Service</span>
                      <span className="font-bold text-sda-green-dark">11:00 AM</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="font-medium text-slate-600">Departmental Meetings</span>
                      <span className="font-bold text-sda-green-dark">02:00 PM</span>
                    </li>
                    <li className="flex justify-between">
                      <span className="font-medium text-slate-600">Afternoon Bible Study</span>
                      <span className="font-bold text-sda-green-dark">03:00 PM</span>
                    </li>
                  </ul>
                  <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-sda-gold shrink-0" />
                    <span>{CHURCH_PROFILE.address}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Mission & Vision */}
            <section className="py-14 px-4 bg-sda-mint/60">
              <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-6">
                <div className="bg-white p-7 rounded-2xl border border-emerald-100 shadow-xs">
                  <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                    Our Mission • {CHURCH_PROFILE.missionScripture}
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-sda-green-dark mt-1 mb-3">
                    Proclaiming the Everlasting Gospel
                  </h2>
                  <p className="text-slate-600 leading-relaxed">{CHURCH_PROFILE.mission}</p>
                </div>
                <div className="bg-white p-7 rounded-2xl border border-emerald-100 shadow-xs">
                  <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                    Our Vision • Looking Ahead
                  </span>
                  <h2 className="font-serif text-2xl font-bold text-sda-green-dark mt-1 mb-3">
                    A Vibrant Adventist Family
                  </h2>
                  <p className="text-slate-600 leading-relaxed">{CHURCH_PROFILE.vision}</p>
                </div>
              </div>
            </section>

            {/* Full Weekly Schedule */}
            <section className="py-14 px-4 max-w-7xl mx-auto">
              <div className="mb-8">
                <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                  Weekly Fellowship
                </span>
                <h2 className="font-serif text-3xl font-bold text-sda-green-dark">
                  Complete Service &amp; Vespers Schedule
                </h2>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {WORSHIP_SCHEDULE.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-xl border border-slate-200 hover:border-sda-gold transition bg-white"
                  >
                    <div className="flex items-center justify-between text-xs font-bold mb-2">
                      <span className="px-2.5 py-1 rounded bg-sda-mint text-sda-green-dark">
                        {item.day}
                      </span>
                      <span className="text-sda-gold flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {item.time}
                      </span>
                    </div>
                    <h3 className="font-bold text-sda-green-dark text-base mb-1">{item.title}</h3>
                    <p className="text-sm text-slate-600">{item.description}</p>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {activePage === 'announcements' && (
          <section className="py-12 px-4 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                  Sabbath Bulletin &amp; Notices
                </span>
                <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                  Church Announcements
                </h1>
              </div>
              {isClerkAdmin && (
                <button
                  onClick={() => setShowNewAnnForm(!showNewAnnForm)}
                  className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Post New Notice
                </button>
              )}
            </div>

            {isClerkAdmin && showNewAnnForm && (
              <form
                onSubmit={handleAddAnnouncement}
                className="mb-8 p-6 rounded-2xl bg-sda-gold-pale border border-sda-gold space-y-4"
              >
                <h2 className="font-bold text-sda-green-dark flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-sda-gold" /> Publish Live Sabbath Announcement
                </h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="Announcement Title"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as Announcement['category'])}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value="General">General</option>
                    <option value="Board Notice">Board Notice</option>
                    <option value="Youth & AYM">Youth &amp; AYM</option>
                    <option value="Dorcas & Community">Dorcas &amp; Community</option>
                    <option value="Women & Family">Women &amp; Family</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Contact Person / Phone (Optional)"
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
                <textarea
                  rows={3}
                  placeholder="Write announcement details..."
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  required
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-sda-green-dark text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Publish to Database
                </button>
              </form>
            )}

            <div className="flex flex-wrap gap-2 mb-6">
              {['All', 'Board Notice', 'Dorcas & Community', 'Youth & AYM', 'Women & Family', 'General'].map(
                (cat) => (
                  <button
                    key={cat}
                    onClick={() => setAnnFilter(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                      annFilter === cat
                        ? 'bg-sda-green-dark text-white'
                        : 'bg-sda-mint text-sda-green-dark hover:bg-emerald-100'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="space-y-4">
              {filteredAnnouncements.map((ann) => (
                <article
                  key={ann.id}
                  className="p-6 rounded-2xl border border-slate-200 bg-white shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      {ann.pinned && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-sda-gold-pale text-sda-gold text-xs font-bold">
                          <Pin className="w-3 h-3" /> Pinned
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded bg-sda-mint text-sda-green-dark text-xs font-bold">
                        {ann.category}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">{ann.date}</span>
                  </div>
                  <h2 className="font-serif text-xl font-bold text-sda-green-dark mb-2">
                    {ann.title}
                  </h2>
                  <p className="text-slate-600 text-sm leading-relaxed mb-4">{ann.body}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                    <span className="text-slate-500 font-medium">
                      {ann.contact ? `Contact: ${ann.contact}` : 'Ndola Central Communication Dept.'}
                    </span>
                    <button
                      onClick={() => shareOnWhatsApp(ann)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-sda-green-dark font-semibold cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" /> Share to WhatsApp
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activePage === 'departments' && (
          <section className="py-12 px-4 max-w-7xl mx-auto">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                SDA Church Manual Ministries
              </span>
              <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                Church Departments &amp; Meeting Schedules
              </h1>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              {DEPARTMENTS.map((dept) => (
                <div
                  key={dept.id}
                  className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between"
                >
                  <div>
                    <h2 className="font-serif text-xl font-bold text-sda-green-dark mb-2">
                      {dept.name}
                    </h2>
                    {dept.supervisingElder && (
                      <p className="text-xs font-bold text-sda-gold mb-2">
                        Supervising Elder: {dept.supervisingElder}
                      </p>
                    )}
                    <p className="text-xs font-semibold text-sda-green bg-sda-mint px-3 py-1.5 rounded-lg inline-block mb-3">
                      Meetings: {dept.meetingTimes}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">{dept.manualRole}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-xs font-bold uppercase text-slate-400 mb-2">Key Activities</p>
                    <div className="flex flex-wrap gap-1.5">
                      {dept.activities.map((act, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium"
                        >
                          {act}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {activePage === 'reports' && (
          <section className="py-12 px-4 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                  Accountability &amp; Governance
                </span>
                <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                  Quarterly &amp; Annual Church Reports
                </h1>
              </div>
              <div className="flex items-center gap-2">
                {isClerkAdmin && (
                  <button
                    onClick={() => setShowUploadReport(!showUploadReport)}
                    className="px-4 py-2.5 rounded-xl bg-sda-gold text-sda-green-dark font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" /> Upload PDF Report
                  </button>
                )}
                {!isMemberLoggedIn && (
                  <button
                    onClick={() => setShowAuthModal(true)}
                    className="px-4 py-2.5 rounded-xl bg-sda-mint text-sda-green-dark font-bold text-xs flex items-center gap-2 cursor-pointer"
                  >
                    <Lock className="w-4 h-4 text-sda-gold" /> Sign In for Member Reports
                  </button>
                )}
              </div>
            </div>

            {isClerkAdmin && showUploadReport && (
              <form
                onSubmit={handleUploadReport}
                className="mb-8 p-6 rounded-2xl bg-sda-gold-pale border border-sda-gold space-y-4"
              >
                <h2 className="font-bold text-sda-green-dark">Upload Official PDF Report</h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="Report Title"
                    value={repTitle}
                    onChange={(e) => setRepTitle(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Quarter (e.g. Q4 2026)"
                    value={repQuarter}
                    onChange={(e) => setRepQuarter(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <select
                    value={repCategory}
                    onChange={(e) => setRepCategory(e.target.value as ChurchReport['category'])}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value="Clerk Statistical">Clerk Statistical</option>
                    <option value="Stewardship & Treasury">Stewardship &amp; Treasury</option>
                    <option value="Evangelism & Outreach">Evangelism &amp; Outreach</option>
                    <option value="Board Review">Board Review</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Brief summary of the report..."
                  value={repSummary}
                  onChange={(e) => setRepSummary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  required
                />
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setRepFile(e.target.files?.[0] || null)}
                    className="text-xs text-slate-700"
                    required
                  />
                  <label className="flex items-center gap-2 text-xs font-semibold text-sda-green-dark">
                    <input
                      type="checkbox"
                      checked={repRestricted}
                      onChange={(e) => setRepRestricted(e.target.checked)}
                    />
                    Restrict to Baptized Members Only
                  </label>
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-sda-green-dark text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Upload &amp; Publish Report
                </button>
              </form>
            )}

            <div className="space-y-4">
              {reports.map((rep) => {
                const locked = rep.restricted && !isMemberLoggedIn;
                return (
                  <div
                    key={rep.id}
                    className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="px-2.5 py-0.5 rounded bg-sda-mint text-sda-green-dark text-xs font-bold">
                          {rep.quarter}
                        </span>
                        <span className="text-xs font-semibold text-sda-gold">{rep.category}</span>
                      </div>
                      <h2 className="font-bold text-lg text-sda-green-dark">{rep.title}</h2>
                      <p className="text-sm text-slate-600 mt-1">{rep.summary}</p>
                    </div>
                    <div className="shrink-0">
                      {locked ? (
                        <button
                          onClick={() => setShowAuthModal(true)}
                          className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5 text-sda-gold" /> Members Only
                        </button>
                      ) : (rep as ChurchReport & { fileUrl?: string }).fileUrl ? (
                        <a
                          href={(rep as ChurchReport & { fileUrl?: string }).fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-xs inline-flex items-center gap-1.5"
                        >
                          <Download className="w-3.5 h-3.5" /> Download ({rep.fileSize})
                        </a>
                      ) : (
                        <span className="px-4 py-2.5 rounded-xl bg-sda-mint text-sda-green-dark font-semibold text-xs inline-flex items-center gap-1.5">
                          <Unlock className="w-3.5 h-3.5" /> Ready ({rep.fileSize})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {activePage === 'events' && (
          <section className="py-12 px-4 max-w-5xl mx-auto">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                Liturgical &amp; District Calendar
              </span>
              <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                Upcoming Church Events (Dec 2026 – Q1 2027)
              </h1>
            </div>
            <div className="space-y-4">
              {events.map((evt) => (
                <div
                  key={evt.id}
                  className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className="px-2.5 py-1 rounded bg-sda-green-dark text-white">
                        {evt.date}
                      </span>
                      <span className="px-2.5 py-1 rounded bg-sda-gold-pale text-sda-gold">
                        {evt.category}
                      </span>
                      <span className="text-slate-500">{evt.time}</span>
                    </div>
                    <h2 className="font-serif text-xl font-bold text-sda-green-dark">{evt.title}</h2>
                    <p className="text-sm text-slate-600">{evt.description}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-sda-gold" /> {evt.location}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      downloadCalendarEvent(evt.title, evt.date, evt.location, evt.description)
                    }
                    className="px-4 py-2.5 rounded-xl border border-sda-green-dark text-sda-green-dark hover:bg-sda-mint font-semibold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Calendar className="w-4 h-4" /> Save to Calendar
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {activePage === 'publications' && (
          <section className="py-12 px-4 max-w-5xl mx-auto">
            <div className="mb-8">
              <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                Reading Room &amp; Heritage
              </span>
              <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                Publications &amp; Study Guides
              </h1>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              {PUBLICATIONS.map((pub) => (
                <div
                  key={pub.id}
                  className={`p-6 rounded-2xl border flex flex-col justify-between ${
                    pub.isFeaturedHistory
                      ? 'border-sda-gold bg-sda-gold-pale/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-2">
                      <span className="text-sda-green">{pub.type}</span>
                      <span className="text-slate-500">{pub.issueDate}</span>
                    </div>
                    <h2 className="font-serif text-xl font-bold text-sda-green-dark mb-2">
                      {pub.title}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">{pub.summary}</p>
                  </div>
                  {pub.isFeaturedHistory ? (
                    <button
                      onClick={() => setShowHistoryModal(true)}
                      className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-xs inline-flex items-center gap-2 w-fit cursor-pointer"
                    >
                      <BookOpen className="w-4 h-4" /> Read Full Church History
                    </button>
                  ) : pub.externalUrl ? (
                    <a
                      href={pub.externalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-sda-mint text-sda-green-dark font-semibold text-xs inline-flex items-center gap-2 w-fit"
                    >
                      <ExternalLink className="w-4 h-4" /> Open Study Resource
                    </a>
                  ) : (
                    <button
                      onClick={() => alert(`Opening ${pub.title}`)}
                      className="px-4 py-2.5 rounded-xl bg-sda-mint text-sda-green-dark font-semibold text-xs inline-flex items-center gap-2 w-fit cursor-pointer"
                    >
                      <FileText className="w-4 h-4" /> Read Newsletter Issue
                    </button>
                  )}
                </div>
              ))}
            </div>

            {showHistoryModal && (
              <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                <div className="bg-white max-w-2xl w-full max-h-[85vh] overflow-y-auto rounded-2xl p-6 sm:p-8 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h3 className="font-serif text-2xl font-bold text-sda-green-dark">
                      A Historical Journey of Faith (1958–2026)
                    </h3>
                    <button
                      onClick={() => setShowHistoryModal(false)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Ndola Central Seventh-day Adventist Church began in <strong>1958</strong> when the family of the late <strong>Elder Henry Crosby</strong> accepted the Adventist faith. Worshiping across schools and the Jewish Synagogue, the congregation attained full church status in <strong>1970</strong> and became the mother church to <strong>Hillcrest, Northrise, and Kalewa</strong>.
                  </p>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    Following groundbreaking on Plot 9433 Independence Way in <strong>1991</strong>, members entered the present sanctuary in <strong>2001</strong>. In <strong>2022</strong>, Ndola Central was elevated to District status under first District Pastor Best Longwe, and today continues to grow under <strong>Pastor Dr. Chibwabwa</strong>.
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {activePage === 'directory' && (
          <section className="py-12 px-4 max-w-6xl mx-auto space-y-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                Shepherding &amp; Leadership
              </span>
              <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                Pastoral &amp; Elders Directory
              </h1>
            </div>

            <div className="p-6 rounded-2xl bg-sda-green-dark text-white border-l-4 border-sda-gold flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sda-gold-light">
                  District &amp; Church Pastor
                </span>
                <h2 className="font-serif text-2xl font-bold mt-1">{CHURCH_PROFILE.pastor}</h2>
                <p className="text-sm text-emerald-100 mt-1">{CHURCH_PROFILE.district}</p>
              </div>
              <a
                href={`tel:${CHURCH_PROFILE.phone}`}
                className="px-4 py-2.5 rounded-xl bg-sda-gold text-sda-green-dark font-bold text-sm inline-flex items-center gap-2 w-fit"
              >
                <Phone className="w-4 h-4" /> {CHURCH_PROFILE.phone}
              </a>
            </div>

            <div>
              <h2 className="font-serif text-xl font-bold text-sda-green-dark mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-sda-gold" /> Current Serving Elders (2026)
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {SERVING_ELDERS.map((elder, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 bg-white flex items-start gap-3"
                  >
                    <CheckCircle2 className="w-5 h-5 text-sda-green shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-sda-green-dark">{elder.name}</p>
                      <p className="text-xs font-semibold text-sda-gold">{elder.role}</p>
                      {elder.portfolios && (
                        <p className="text-xs text-slate-600 mt-1">{elder.portfolios}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-sda-mint/60 border border-emerald-100">
              <h2 className="font-serif text-lg font-bold text-sda-green-dark mb-3">
                Pastoral Leadership Roll Through the Years
              </h2>
              <div className="flex flex-wrap gap-2">
                {PAST_PASTORS.map((pastor, idx) => (
                  <span
                    key={idx}
                    className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-medium text-slate-700"
                  >
                    {pastor}
                  </span>
                ))}
              </div>
            </div>
          </section>
        )}

        {activePage === 'sermons' && (
          <section className="py-12 px-4 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                  Pulpit &amp; Media Library
                </span>
                <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                  Sermons Archive
                </h1>
              </div>
              <button
                onClick={() => setAudioOnlyMode(!audioOnlyMode)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
                  audioOnlyMode
                    ? 'bg-sda-gold text-sda-green-dark'
                    : 'bg-sda-mint text-sda-green-dark'
                }`}
              >
                <Headphones className="w-4 h-4" />
                {audioOnlyMode ? 'Low-Data Audio Mode: ON' : 'Enable Low-Data Audio Mode'}
              </button>
            </div>

            <div className="relative mb-6">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                placeholder="Search by sermon title, preacher, or scripture..."
                value={sermonQuery}
                onChange={(e) => setSermonQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="space-y-4">
              {filteredSermons.map((sermon) => (
                <div
                  key={sermon.id}
                  className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold mb-1">
                      <span className="text-sda-gold">{sermon.series}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-sda-green">{sermon.scripture}</span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-500">{sermon.date}</span>
                    </div>
                    <h2 className="font-serif text-xl font-bold text-sda-green-dark">
                      {sermon.title}
                    </h2>
                    <p className="text-xs font-semibold text-slate-700 mt-0.5">
                      Speaker: {sermon.speaker} ({sermon.duration})
                    </p>
                    <p className="text-sm text-slate-600 mt-2">{sermon.summary}</p>
                  </div>
                  <button
                    onClick={() =>
                      alert(
                        audioOnlyMode
                          ? `Playing lightweight MP3 audio for "${sermon.title}"`
                          : `Opening video stream for "${sermon.title}"`
                      )
                    }
                    className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {audioOnlyMode ? (
                      <>
                        <Headphones className="w-4 h-4" /> Listen Audio
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" /> Watch Sermon
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Live Supabase Authentication Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 sm:p-8 shadow-2xl border-t-4 border-sda-gold">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl font-bold text-sda-green-dark">
                {authMode === 'signin' ? 'Member & Officer Sign In' : 'Create Member Account'}
              </h2>
              <button
                onClick={() => setShowAuthModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {authMode === 'signup' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Elder C. Kalumba"
                    value={authFullName}
                    onChange={(e) => setAuthFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    required
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  placeholder="name@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>

              {authMessage && (
                <p className="text-xs font-medium text-sda-green-dark bg-sda-mint p-3 rounded-lg">
                  {authMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-sda-green-dark hover:bg-sda-green text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {authLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {authMode === 'signin' ? 'Sign In' : 'Register Account'}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
              {authMode === 'signin' ? (
                <>
                  First time here?{' '}
                  <button
                    onClick={() => {
                      setAuthMode('signup');
                      setAuthMessage('');
                    }}
                    className="font-bold text-sda-green-dark underline cursor-pointer"
                  >
                    Create a Member Account
                  </button>
                </>
              ) : (
                <>
                  Already registered?{' '}
                  <button
                    onClick={() => {
                      setAuthMode('signin');
                      setAuthMessage('');
                    }}
                    className="font-bold text-sda-green-dark underline cursor-pointer"
                  >
                    Sign In
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-sda-green-dark text-emerald-100 py-10 px-4 border-t-4 border-sda-gold mt-12">
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8 text-sm">
          <div>
            <p className="font-serif font-bold text-white text-lg">{CHURCH_PROFILE.name}</p>
            <p className="text-sda-gold-light text-xs font-semibold mt-1">
              “{CHURCH_PROFILE.slogan2026}” ({CHURCH_PROFILE.sloganScripture})
            </p>
            <p className="mt-3 text-xs leading-relaxed">{CHURCH_PROFILE.address}</p>
          </div>
          <div>
            <p className="font-bold text-white mb-2">Quick Navigation</p>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => navigateTo(item.id)}
                  className="text-left hover:text-sda-gold-light cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="font-bold text-white mb-2">Connect With Us</p>
            <p className="text-xs">Church Office Phone: {CHURCH_PROFILE.phone}</p>
            <a
              href={CHURCH_PROFILE.facebookUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 mt-3 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Ndola Central Facebook Page
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;