import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Headphones,
  ImagePlus,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Phone,
  Pin,
  PinOff,
  Play,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import type {
  Announcement,
  ChurchEvent,
  ChurchReport,
  PageRoute,
  Publication,
  Sermon,
} from './types/church';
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
import { BibleReader } from './components/BibleReader';
import { StewardshipHub } from './components/StewardshipHub';
import { MemberCareHub } from './components/MemberCareHub';
type ReportWithUrl = ChurchReport & { fileUrl?: string };

interface MemberProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  role: 'member' | 'clerk' | 'elder' | 'admin';
}

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'bible', label: 'Bible' },
  { id: 'stewardship', label: 'Stewardship' },
  { id: 'connect', label: 'Prayer & Care' },
  { id: 'announcements', label: 'Announcements' },
  { id: 'departments', label: 'Departments' },
  { id: 'reports', label: 'Reports' },
  { id: 'events', label: 'Events' },
  { id: 'publications', label: 'Publications' },
  { id: 'directory', label: 'Directory' },
  { id: 'sermons', label: 'Sermons' },
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function extractYouTubeId(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : trimmed;
}

async function compressImageFile(file: File, maxWidth = 1200, quality = 0.82): Promise<File> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const targetWidth = Math.round(img.width * scale);
      const targetHeight = Math.round(img.height * scale);

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }

      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const baseName = file.name.replace(/\.[^.]+$/, '');
          resolve(new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' }));
        },
        'image/jpeg',
        quality
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
}

async function uploadMediaPhoto(folder: 'announcements' | 'events', file: File): Promise<string> {
  const optimizedFile = await compressImageFile(file);
  const cleanName = optimizedFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
  const filePath = `${folder}/${Date.now()}-${cleanName}`;
  const { error } = await supabase.storage.from('church-media').upload(filePath, optimizedFile);
  if (error) {
    throw new Error(error.message);
  }
  const { data } = supabase.storage.from('church-media').getPublicUrl(filePath);
  return data.publicUrl;
}

async function deleteMediaPhotoByUrl(imageUrl?: string) {
  if (!imageUrl || !imageUrl.includes('/church-media/')) return;
  const storagePath = imageUrl.split('/church-media/')[1];
  if (storagePath) {
    await supabase.storage.from('church-media').remove([decodeURIComponent(storagePath)]);
  }
}

async function deleteDocFileByUrl(fileUrl?: string) {
  if (!fileUrl || !fileUrl.includes('/church-docs/')) return;
  const storagePath = fileUrl.split('/church-docs/')[1];
  if (storagePath) {
    await supabase.storage.from('church-docs').remove([decodeURIComponent(storagePath)]);
  }
}

export function App() {
  const [activePage, setActivePage] = useState<PageRoute>('home');
  useEffect(() => {
  const tab = new URLSearchParams(window.location.search).get('tab') as PageRoute | null;
  if (tab && NAV_ITEMS.some((item) => item.id === tab)) {
    setActivePage(tab);
  }
}, []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string>('');
  const [logoError, setLogoError] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<{ url: string; title: string } | null>(null);

  // Live Supabase Auth & Role State
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<'guest' | 'member' | 'clerk' | 'elder' | 'admin'>('guest');
  const [userName, setUserName] = useState<string>('');
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authFullName, setAuthFullName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState('');

  // Password Recovery Modal State
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [newAccountPassword, setNewAccountPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Officer Role Management State
  const [showOfficersModal, setShowOfficersModal] = useState(false);
  const [memberProfiles, setMemberProfiles] = useState<MemberProfile[]>([]);
  const [loadingProfiles, setLoadingProfiles] = useState(false);
  const [officerSearch, setOfficerSearch] = useState('');

  // Live Database State
  const [announcements, setAnnouncements] = useState<Announcement[]>(INITIAL_ANNOUNCEMENTS);
  const [events, setEvents] = useState<ChurchEvent[]>(UPCOMING_EVENTS);
  const [reports, setReports] = useState<ReportWithUrl[]>(REPORTS);
  const [publications, setPublications] = useState<Publication[]>(PUBLICATIONS);
  const [sermons, setSermons] = useState<Sermon[]>(SERMONS_ARCHIVE);
  const [dbConnected, setDbConnected] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Announcement Form & Photo State
  const [annFilter, setAnnFilter] = useState<string>('All');
  const [annQuery, setAnnQuery] = useState('');
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [editingAnnImageUrl, setEditingAnnImageUrl] = useState<string | undefined>(undefined);
  const [removeExistingAnnPhoto, setRemoveExistingAnnPhoto] = useState(false);
  const [annPhotoFile, setAnnPhotoFile] = useState<File | null>(null);
  const [annPhotoPreview, setAnnPhotoPreview] = useState<string>('');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<Announcement['category']>('General');
  const [newBody, setNewBody] = useState('');
  const [newContact, setNewContact] = useState('');
  const [newPinned, setNewPinned] = useState(true);

  // Event Form & Photo State
  const [evtQuery, setEvtQuery] = useState('');
  const [showEvtForm, setShowEvtForm] = useState(false);
  const [editingEvtId, setEditingEvtId] = useState<string | null>(null);
  const [editingEvtImageUrl, setEditingEvtImageUrl] = useState<string | undefined>(undefined);
  const [removeExistingEvtPhoto, setRemoveExistingEvtPhoto] = useState(false);
  const [evtPhotoFile, setEvtPhotoFile] = useState<File | null>(null);
  const [evtPhotoPreview, setEvtPhotoPreview] = useState<string>('');
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState('');
  const [evtTime, setEvtTime] = useState('09:00 AM');
  const [evtLocation, setEvtLocation] = useState('Main Sanctuary, Ndola Central');
  const [evtCategory, setEvtCategory] = useState<ChurchEvent['category']>('Worship & Ordinance');
  const [evtDescription, setEvtDescription] = useState('');

  // Report PDF Upload Form State
  const [showUploadReport, setShowUploadReport] = useState(false);
  const [repTitle, setRepTitle] = useState('');
  const [repQuarter, setRepQuarter] = useState('Q4 2026');
  const [repCategory, setRepCategory] = useState<ChurchReport['category']>('Clerk Statistical');
  const [repRestricted, setRepRestricted] = useState(true);
  const [repSummary, setRepSummary] = useState('');
  const [repFile, setRepFile] = useState<File | null>(null);

  // Publication / Bulletin PDF Upload Form State
  const [showUploadPub, setShowUploadPub] = useState(false);
  const [pubTitle, setPubTitle] = useState('');
  const [pubType, setPubType] = useState<Publication['type']>('Sabbath Bulletin');
  const [pubIssueDate, setPubIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [pubSummary, setPubSummary] = useState('');
  const [pubFile, setPubFile] = useState<File | null>(null);

  // Sermon Form & Player State
  const [showSermonForm, setShowSermonForm] = useState(false);
  const [editingSerId, setEditingSerId] = useState<string | null>(null);
  const [serTitle, setSerTitle] = useState('');
  const [serSpeaker, setSerSpeaker] = useState('Pastor Dr. Chibwabwa');
  const [serSeries, setSerSeries] = useState('Anchored in Unity (2026)');
  const [serScripture, setSerScripture] = useState('');
  const [serDate, setSerDate] = useState(new Date().toISOString().split('T')[0]);
  const [serDuration, setSerDuration] = useState('45 mins');
  const [serYoutube, setSerYoutube] = useState('');
  const [serSummary, setSerSummary] = useState('');
  const [activeSermon, setActiveSermon] = useState<Sermon | null>(null);

  const [sermonQuery, setSermonQuery] = useState('');
  const [audioOnlyMode, setAudioOnlyMode] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  const isMemberLoggedIn = Boolean(session);
  const isOfficer = userRole === 'clerk' || userRole === 'elder' || userRole === 'admin';
  const churchYoutubeUrl =
    (CHURCH_PROFILE as { youtubeUrl?: string }).youtubeUrl ||
    'https://www.youtube.com/@Ndolacentralsdachurch-h8l';

  const notify = (message: string) => {
    setStatusBanner(message);
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev === message ? '' : prev));
    }, 4500);
  };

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
      setUserRole((data.role as 'member' | 'clerk' | 'elder' | 'admin') || 'member');
      setUserName(data.full_name || currentSession.user.email || 'Member');
    } else {
      setUserRole('member');
      setUserName(currentSession.user.email || 'Member');
    }
  };

  const fetchChurchData = async () => {
    try {
      const [annRes, evtRes, repRes, serRes, pubRes] = await Promise.all([
        supabase
          .from('announcements')
          .select('*')
          .order('pinned', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('events').select('*').order('event_date', { ascending: true }),
        supabase.from('reports').select('*').order('created_at', { ascending: false }),
        supabase.from('sermons').select('*').order('sermon_date', { ascending: false }),
        supabase.from('publications').select('*').order('created_at', { ascending: false }),
      ]);

      if (!annRes.error && annRes.data) {
        setDbConnected(true);
        setAnnouncements(
          annRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            category: row.category,
            date: row.created_at?.split('T')[0] || '',
            pinned: row.pinned,
            body: row.body,
            contact: row.contact || undefined,
            imageUrl: row.image_url || undefined,
          }))
        );
      }

      if (!evtRes.error && evtRes.data) {
        setEvents(
          evtRes.data.map((row) => ({
            id: row.id,
            title: row.title,
            date: row.event_date,
            time: row.event_time,
            location: row.location,
            category: row.category,
            description: row.description,
            imageUrl: row.image_url || undefined,
          }))
        );
      }

      if (!repRes.error && repRes.data) {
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

      if (!serRes.error && serRes.data) {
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

      if (!pubRes.error && pubRes.data) {
        const staticCore = PUBLICATIONS.filter((p) => p.isFeaturedHistory || p.externalUrl);
        const dynamicPubs: Publication[] = pubRes.data.map((row) => ({
          id: row.id,
          title: row.title,
          type: row.type,
          issueDate: row.issue_date,
          summary: row.summary,
          fileUrl: row.file_url || undefined,
          fileSize: row.file_size || undefined,
          externalUrl: row.external_url || undefined,
        }));
        setPublications([...dynamicPubs, ...staticCore]);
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
    } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      loadUserProfile(newSession);
      fetchChurchData();
      if (event === 'PASSWORD_RECOVERY') {
        setShowResetPasswordModal(true);
      }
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

    if (authMode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(authEmail.trim(), {
        redirectTo: window.location.origin,
      });
      if (error) {
        setAuthMessage(error.message);
      } else {
        setAuthMessage(
          'Password reset link sent! Please check your email inbox (and spam folder) to set a new password.'
        );
      }
    } else if (authMode === 'signup') {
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
        notify('Signed in successfully.');
      }
    }
    setAuthLoading(false);
  };

  const handleCompletePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newAccountPassword.length < 6) {
      alert('Please choose a password with at least 6 characters.');
      return;
    }
    setUpdatingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newAccountPassword });
    if (error) {
      alert(`Could not update password: ${error.message}`);
    } else {
      setShowResetPasswordModal(false);
      setNewAccountPassword('');
      notify('Your password has been updated.');
    }
    setUpdatingPassword(false);
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUserRole('guest');
    setUserName('');
    notify('Signed out.');
  };

  // --- OFFICER ROLE MANAGEMENT ---
  const openOfficersManager = async () => {
    setShowOfficersModal(true);
    setLoadingProfiles(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .order('full_name', { ascending: true });

    if (error) {
      alert(`Could not load member list: ${error.message}`);
    } else if (data) {
      setMemberProfiles(data as MemberProfile[]);
    }
    setLoadingProfiles(false);
  };

  const handleChangeMemberRole = async (
    memberId: string,
    newRole: 'member' | 'clerk' | 'elder' | 'admin'
  ) => {
    const { error } = await supabase
      .from('profiles')
      .update({ role: newRole })
      .eq('id', memberId);

    if (error) {
      alert(`Error updating role: ${error.message}`);
    } else {
      setMemberProfiles((prev) =>
        prev.map((m) => (m.id === memberId ? { ...m, role: newRole } : m))
      );
      notify(`Member role updated to ${newRole.toUpperCase()}.`);
    }
  };

  // --- ANNOUNCEMENT CRUD + PHOTO ---
  const handleSelectAnnPhoto = (file: File | null) => {
    if (annPhotoPreview) URL.revokeObjectURL(annPhotoPreview);
    setAnnPhotoFile(file);
    setAnnPhotoPreview(file ? URL.createObjectURL(file) : '');
    if (file) setRemoveExistingAnnPhoto(false);
  };

  const resetAnnForm = () => {
    if (annPhotoPreview) URL.revokeObjectURL(annPhotoPreview);
    setEditingAnnId(null);
    setEditingAnnImageUrl(undefined);
    setRemoveExistingAnnPhoto(false);
    setAnnPhotoFile(null);
    setAnnPhotoPreview('');
    setNewTitle('');
    setNewCategory('General');
    setNewBody('');
    setNewContact('');
    setNewPinned(true);
    setShowAnnForm(false);
  };

  const startEditAnnouncement = (ann: Announcement) => {
    if (annPhotoPreview) URL.revokeObjectURL(annPhotoPreview);
    setEditingAnnId(ann.id);
    setEditingAnnImageUrl(ann.imageUrl);
    setRemoveExistingAnnPhoto(false);
    setAnnPhotoFile(null);
    setAnnPhotoPreview('');
    setNewTitle(ann.title);
    setNewCategory(ann.category);
    setNewBody(ann.body);
    setNewContact(ann.contact || '');
    setNewPinned(Boolean(ann.pinned));
    setShowAnnForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBody.trim()) return;
    setSubmitting(true);

    try {
      let finalImageUrl: string | null = editingAnnImageUrl || null;

      if (annPhotoFile) {
        finalImageUrl = await uploadMediaPhoto('announcements', annPhotoFile);
        if (editingAnnImageUrl) {
          await deleteMediaPhotoByUrl(editingAnnImageUrl);
        }
      } else if (removeExistingAnnPhoto) {
        if (editingAnnImageUrl) {
          await deleteMediaPhotoByUrl(editingAnnImageUrl);
        }
        finalImageUrl = null;
      }

      const payload = {
        title: newTitle.trim(),
        category: newCategory,
        body: newBody.trim(),
        contact: newContact.trim() || 'Church Clerk Office',
        pinned: newPinned,
        image_url: finalImageUrl,
      };

      if (editingAnnId && UUID_REGEX.test(editingAnnId)) {
        const { error } = await supabase
          .from('announcements')
          .update(payload)
          .eq('id', editingAnnId);

        if (error) {
          alert(`Error updating announcement: ${error.message}`);
        } else {
          resetAnnForm();
          await fetchChurchData();
          notify('Announcement updated.');
        }
      } else {
        const { error } = await supabase.from('announcements').insert(payload);

        if (error) {
          alert(`Error saving announcement: ${error.message}`);
        } else {
          resetAnnForm();
          await fetchChurchData();
          notify('Announcement published to the live website.');
        }
      }
    } catch (err) {
      alert(`Photo upload error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
    setSubmitting(false);
  };

  const handleTogglePinAnnouncement = async (ann: Announcement) => {
    if (!UUID_REGEX.test(ann.id)) {
      setAnnouncements((prev) =>
        prev.map((item) => (item.id === ann.id ? { ...item, pinned: !item.pinned } : item))
      );
      return;
    }

    const { error } = await supabase
      .from('announcements')
      .update({ pinned: !ann.pinned })
      .eq('id', ann.id);

    if (error) {
      alert(`Could not update pin status: ${error.message}`);
    } else {
      await fetchChurchData();
      notify(ann.pinned ? 'Announcement unpinned.' : 'Announcement pinned to top.');
    }
  };

  const handleDeleteAnnouncement = async (ann: Announcement) => {
    if (!window.confirm(`Delete announcement "${ann.title}"? This cannot be undone.`)) return;

    if (!UUID_REGEX.test(ann.id)) {
      setAnnouncements((prev) => prev.filter((item) => item.id !== ann.id));
      notify('Sample announcement removed.');
      return;
    }

    const { error } = await supabase.from('announcements').delete().eq('id', ann.id);
    if (error) {
      alert(`Error deleting announcement: ${error.message}`);
    } else {
      await deleteMediaPhotoByUrl(ann.imageUrl);
      setAnnouncements((prev) => prev.filter((item) => item.id !== ann.id));
      notify('Announcement deleted.');
    }
  };

  // --- EVENT CRUD + PHOTO ---
  const handleSelectEvtPhoto = (file: File | null) => {
    if (evtPhotoPreview) URL.revokeObjectURL(evtPhotoPreview);
    setEvtPhotoFile(file);
    setEvtPhotoPreview(file ? URL.createObjectURL(file) : '');
    if (file) setRemoveExistingEvtPhoto(false);
  };

  const resetEvtForm = () => {
    if (evtPhotoPreview) URL.revokeObjectURL(evtPhotoPreview);
    setEditingEvtId(null);
    setEditingEvtImageUrl(undefined);
    setRemoveExistingEvtPhoto(false);
    setEvtPhotoFile(null);
    setEvtPhotoPreview('');
    setEvtTitle('');
    setEvtDate('');
    setEvtTime('09:00 AM');
    setEvtLocation('Main Sanctuary, Ndola Central');
    setEvtCategory('Worship & Ordinance');
    setEvtDescription('');
    setShowEvtForm(false);
  };

  const startEditEvent = (evt: ChurchEvent) => {
    if (evtPhotoPreview) URL.revokeObjectURL(evtPhotoPreview);
    setEditingEvtId(evt.id);
    setEditingEvtImageUrl(evt.imageUrl);
    setRemoveExistingEvtPhoto(false);
    setEvtPhotoFile(null);
    setEvtPhotoPreview('');
    setEvtTitle(evt.title);
    setEvtDate(evt.date);
    setEvtTime(evt.time);
    setEvtLocation(evt.location);
    setEvtCategory(evt.category);
    setEvtDescription(evt.description);
    setShowEvtForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim() || !evtDate.trim()) return;
    setSubmitting(true);

    try {
      let finalImageUrl: string | null = editingEvtImageUrl || null;

      if (evtPhotoFile) {
        finalImageUrl = await uploadMediaPhoto('events', evtPhotoFile);
        if (editingEvtImageUrl) {
          await deleteMediaPhotoByUrl(editingEvtImageUrl);
        }
      } else if (removeExistingEvtPhoto) {
        if (editingEvtImageUrl) {
          await deleteMediaPhotoByUrl(editingEvtImageUrl);
        }
        finalImageUrl = null;
      }

      const payload = {
        title: evtTitle.trim(),
        event_date: evtDate,
        event_time: evtTime.trim() || '09:00 AM',
        location: evtLocation.trim() || 'Main Sanctuary, Ndola Central',
        category: evtCategory,
        description: evtDescription.trim(),
        image_url: finalImageUrl,
      };

      if (editingEvtId && UUID_REGEX.test(editingEvtId)) {
        const { error } = await supabase.from('events').update(payload).eq('id', editingEvtId);
        if (error) {
          alert(`Error updating event: ${error.message}`);
        } else {
          resetEvtForm();
          await fetchChurchData();
          notify('Church event updated.');
        }
      } else {
        const { error } = await supabase.from('events').insert(payload);
        if (error) {
          alert(`Error saving event: ${error.message}`);
        } else {
          resetEvtForm();
          await fetchChurchData();
          notify('New event added to church calendar.');
        }
      }
    } catch (err) {
      alert(`Photo upload error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
    setSubmitting(false);
  };

  const handleDeleteEvent = async (evt: ChurchEvent) => {
    if (!window.confirm(`Delete event "${evt.title}"? This cannot be undone.`)) return;

    if (!UUID_REGEX.test(evt.id)) {
      setEvents((prev) => prev.filter((item) => item.id !== evt.id));
      notify('Sample event removed.');
      return;
    }

    const { error } = await supabase.from('events').delete().eq('id', evt.id);
    if (error) {
      alert(`Error deleting event: ${error.message}`);
    } else {
      await deleteMediaPhotoByUrl(evt.imageUrl);
      setEvents((prev) => prev.filter((item) => item.id !== evt.id));
      notify('Event deleted.');
    }
  };

  // --- REPORT UPLOAD & DELETE ---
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
      notify('Official PDF report uploaded and published.');
    }
    setSubmitting(false);
  };

  const handleDeleteReport = async (rep: ReportWithUrl) => {
    if (!window.confirm(`Delete report "${rep.title}"? This cannot be undone.`)) return;

    if (!UUID_REGEX.test(rep.id)) {
      setReports((prev) => prev.filter((item) => item.id !== rep.id));
      notify('Sample report removed.');
      return;
    }

    const { error } = await supabase.from('reports').delete().eq('id', rep.id);
    if (error) {
      alert(`Error deleting report: ${error.message}`);
      return;
    }

    await deleteDocFileByUrl(rep.fileUrl);
    setReports((prev) => prev.filter((item) => item.id !== rep.id));
    notify('Report and PDF file deleted.');
  };

  // --- PUBLICATION / SABBATH BULLETIN UPLOAD & DELETE ---
  const handleUploadPublication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pubTitle.trim() || !pubFile) return;
    setSubmitting(true);

    const filePath = `publications/${Date.now()}-${pubFile.name.replace(/\s+/g, '-')}`;
    const { error: uploadError } = await supabase.storage
      .from('church-docs')
      .upload(filePath, pubFile);

    if (uploadError) {
      alert(`Bulletin upload failed: ${uploadError.message}`);
      setSubmitting(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage.from('church-docs').getPublicUrl(filePath);
    const sizeKb = Math.max(1, Math.round(pubFile.size / 1024));

    const { error: dbError } = await supabase.from('publications').insert({
      title: pubTitle.trim(),
      type: pubType,
      issue_date: pubIssueDate,
      summary: pubSummary.trim(),
      file_url: publicUrlData.publicUrl,
      file_size: `${sizeKb} KB PDF`,
    });

    if (dbError) {
      alert(`Could not save publication: ${dbError.message}`);
    } else {
      setPubTitle('');
      setPubSummary('');
      setPubFile(null);
      setShowUploadPub(false);
      await fetchChurchData();
      notify('Publication / Sabbath Bulletin uploaded and published.');
    }
    setSubmitting(false);
  };

  const handleDeletePublication = async (pub: Publication) => {
    if (!window.confirm(`Delete "${pub.title}"? This cannot be undone.`)) return;

    if (!UUID_REGEX.test(pub.id)) {
      setPublications((prev) => prev.filter((item) => item.id !== pub.id));
      return;
    }

    const { error } = await supabase.from('publications').delete().eq('id', pub.id);
    if (error) {
      alert(`Error deleting publication: ${error.message}`);
      return;
    }

    await deleteDocFileByUrl(pub.fileUrl);
    setPublications((prev) => prev.filter((item) => item.id !== pub.id));
    notify('Publication deleted.');
  };

  // --- SERMON ADD, EDIT & DELETE ---
  const resetSermonForm = () => {
    setEditingSerId(null);
    setSerTitle('');
    setSerSpeaker('Pastor Dr. Chibwabwa');
    setSerSeries('Anchored in Unity (2026)');
    setSerScripture('');
    setSerDate(new Date().toISOString().split('T')[0]);
    setSerDuration('45 mins');
    setSerYoutube('');
    setSerSummary('');
    setShowSermonForm(false);
  };

  const startEditSermon = (sermon: Sermon) => {
    setEditingSerId(sermon.id);
    setSerTitle(sermon.title);
    setSerSpeaker(sermon.speaker);
    setSerSeries(sermon.series);
    setSerScripture(sermon.scripture);
    setSerDate(sermon.date);
    setSerDuration(sermon.duration);
    setSerYoutube(sermon.youtubeId || '');
    setSerSummary(sermon.summary);
    setShowSermonForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveSermon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serTitle.trim() || !serSpeaker.trim()) return;
    setSubmitting(true);

    const cleanYoutubeId = extractYouTubeId(serYoutube);
    const payload = {
      title: serTitle.trim(),
      speaker: serSpeaker.trim(),
      series: serSeries.trim() || 'Sabbath Divine Service',
      scripture: serScripture.trim() || 'Acts 2:42',
      sermon_date: serDate,
      duration: serDuration.trim() || '45 mins',
      youtube_id: cleanYoutubeId || null,
      summary: serSummary.trim(),
    };

    if (editingSerId && UUID_REGEX.test(editingSerId)) {
      const { error } = await supabase.from('sermons').update(payload).eq('id', editingSerId);
      if (error) {
        alert(`Error updating sermon: ${error.message}`);
      } else {
        resetSermonForm();
        await fetchChurchData();
        notify('Sermon details updated.');
      }
    } else {
      const { error } = await supabase.from('sermons').insert(payload);
      if (error) {
        alert(`Error saving sermon: ${error.message}`);
      } else {
        resetSermonForm();
        await fetchChurchData();
        notify('Sermon added to the archive.');
      }
    }
    setSubmitting(false);
  };

  const handleDeleteSermon = async (sermon: Sermon) => {
    if (!window.confirm(`Delete sermon "${sermon.title}"? This cannot be undone.`)) return;

    if (!UUID_REGEX.test(sermon.id)) {
      setSermons((prev) => prev.filter((item) => item.id !== sermon.id));
      notify('Sample sermon removed.');
      return;
    }

    const { error } = await supabase.from('sermons').delete().eq('id', sermon.id);
    if (error) {
      alert(`Error deleting sermon: ${error.message}`);
    } else {
      setSermons((prev) => prev.filter((item) => item.id !== sermon.id));
      if (activeSermon?.id === sermon.id) setActiveSermon(null);
      notify('Sermon deleted.');
    }
  };

  const shareTextOnWhatsApp = (title: string, details: string) => {
    const text = `*${CHURCH_PROFILE.shortName}*\n*${title}*\n${details}\n\n${window.location.origin}`;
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

  const filteredAnnouncements = announcements.filter((a) => {
    const matchesCat = annFilter === 'All' || a.category === annFilter;
    const matchesSearch =
      !annQuery.trim() ||
      a.title.toLowerCase().includes(annQuery.toLowerCase()) ||
      a.body.toLowerCase().includes(annQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const filteredEvents = events.filter(
    (evt) =>
      !evtQuery.trim() ||
      evt.title.toLowerCase().includes(evtQuery.toLowerCase()) ||
      evt.description.toLowerCase().includes(evtQuery.toLowerCase()) ||
      evt.location.toLowerCase().includes(evtQuery.toLowerCase())
  );

  const filteredSermons = sermons.filter(
    (s) =>
      s.title.toLowerCase().includes(sermonQuery.toLowerCase()) ||
      s.speaker.toLowerCase().includes(sermonQuery.toLowerCase()) ||
      s.scripture.toLowerCase().includes(sermonQuery.toLowerCase())
  );

  const filteredProfiles = memberProfiles.filter(
    (m) =>
      !officerSearch.trim() ||
      (m.full_name || '').toLowerCase().includes(officerSearch.toLowerCase()) ||
      (m.email || '').toLowerCase().includes(officerSearch.toLowerCase())
  );

  const renderBrandLogo = () => {
    if (!logoError) {
      return (
        <img
          src="/logo.jpg?v=3"
          alt="Ndola Central SDA Church Logo"
          onError={() => setLogoError(true)}
          className="w-12 h-12 rounded-full object-contain bg-white border-2 border-sda-gold p-0.5 shrink-0"
        />
      );
    }
    return (
      <div className="w-11 h-11 rounded-full bg-sda-green-dark border-2 border-sda-gold flex items-center justify-center text-sda-gold-light font-serif font-bold text-lg shrink-0">
        SDA
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-800">
      {/* Top Access & District Bar */}
      <div className="bg-sda-green-dark text-white text-xs py-2 px-4 border-b border-sda-gold/40">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="font-medium text-sda-gold-light">
              {CHURCH_PROFILE.district} • Est. 1970
            </span>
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
            {renderBrandLogo()}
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
            className="lg:hidden p-2 rounded-lg text-sda-green-dark hover:bg-sda-mint cursor-pointer"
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
                className={`px-3 py-2.5 rounded-lg text-sm font-semibold text-left cursor-pointer ${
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

      {/* Appointed Church Officer Quick-Actions Bar */}
      {isOfficer && (
        <div className="bg-sda-gold-pale border-b border-sda-gold/50 px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-sda-green-dark">
              <ShieldCheck className="w-4 h-4 text-sda-gold shrink-0" />
              <span>Church Admin Controls:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => {
                  resetAnnForm();
                  setShowAnnForm(true);
                  navigateTo('announcements');
                }}
                className="px-3 py-1.5 rounded-lg bg-sda-green-dark hover:bg-sda-green text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Post Announcement
              </button>
              <button
                onClick={() => {
                  resetEvtForm();
                  setShowEvtForm(true);
                  navigateTo('events');
                }}
                className="px-3 py-1.5 rounded-lg bg-sda-green-dark hover:bg-sda-green text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Event
              </button>
              <button
                onClick={() => {
                  setShowUploadPub(true);
                  navigateTo('publications');
                }}
                className="px-3 py-1.5 rounded-lg bg-sda-green-dark hover:bg-sda-green text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Upload Bulletin
              </button>
              <button
                onClick={() => {
                  setShowUploadReport(true);
                  navigateTo('reports');
                }}
                className="px-3 py-1.5 rounded-lg bg-sda-gold hover:bg-sda-gold-light text-sda-green-dark text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" /> Upload Report
              </button>
              <button
                onClick={() => {
                  resetSermonForm();
                  setShowSermonForm(true);
                  navigateTo('sermons');
                }}
                className="px-3 py-1.5 rounded-lg bg-white border border-sda-green-dark text-sda-green-dark hover:bg-sda-mint text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Sermon
              </button>
              <button
                onClick={openOfficersManager}
                className="px-3 py-1.5 rounded-lg bg-white border border-sda-gold text-sda-green-dark hover:bg-amber-50 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-sda-gold" /> Manage Officers
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Action Confirmation Toast Banner */}
      {statusBanner && (
        <div className="bg-emerald-900 text-white px-4 py-2.5 text-xs font-semibold">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              {statusBanner}
            </span>
            <button
              onClick={() => setStatusBanner('')}
              className="p-1 hover:bg-white/10 rounded cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

 {/* Main Content Router */}
      <main className="flex-1">
        {activePage === 'home' && (
          <>
            {/* Church Sanctuary Photo Banner */}
            <div className="max-w-6xl mx-auto px-4 pt-6">
              <div className="overflow-hidden rounded-3xl border-2 border-sky-200 bg-sda-green-dark shadow-lg">
                <img
                  src="/church.jpeg?v=1"
                  alt="Ndola Central Seventh-day Adventist Church"
                  className="w-full h-64 sm:h-80 md:h-[420px] object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="bg-gradient-to-r from-sda-green-dark via-sda-green to-sda-green-dark text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-sda-gold-light">
                      Welcome to Our Sanctuary
                    </p>
                    <h2 className="font-serif text-lg sm:text-xl font-bold">
                      Ndola Central Seventh-day Adventist Church
                    </h2>
                  </div>
                  <span className="text-xs text-sky-100 font-medium">
                    Sabbath School: 08:30 HRS • Divine Service: 11:00 HRS
                  </span>
                </div>
              </div>
            </div>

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
                      onClick={() => navigateTo('events')}
                      className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/30 text-white font-semibold text-sm transition cursor-pointer"
                    >
                      Upcoming Events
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

            {/* Live Sabbath Highlights (Latest Notices & Next Events) */}
            <section className="py-12 px-4 max-w-7xl mx-auto">
              <div className="grid lg:grid-cols-2 gap-8">
                {/* Latest Announcements Preview */}
                <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-serif text-xl font-bold text-sda-green-dark flex items-center gap-2">
                      <Bell className="w-5 h-5 text-sda-gold" /> Latest Sabbath Notices
                    </h2>
                    <button
                      onClick={() => navigateTo('announcements')}
                      className="text-xs font-bold text-sda-green hover:text-sda-green-dark inline-flex items-center gap-1 cursor-pointer"
                    >
                      View All <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {announcements.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center bg-slate-50 rounded-xl">
                      No Sabbath announcements posted yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {announcements.slice(0, 2).map((ann) => (
                        <div
                          key={ann.id}
                          className="p-4 rounded-xl bg-sda-mint/50 border border-emerald-100 flex items-start gap-3"
                        >
                          {ann.imageUrl && (
                            <img
                              src={ann.imageUrl}
                              alt={ann.title}
                              className="w-16 h-16 rounded-lg object-cover shrink-0 border border-emerald-200"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-bold text-sda-gold">{ann.category}</span>
                              <span className="text-slate-500">{ann.date}</span>
                            </div>
                            <p className="font-bold text-sda-green-dark text-sm">{ann.title}</p>
                            <p className="text-xs text-slate-600 mt-1 line-clamp-2">{ann.body}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Next Events Preview */}
                <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="font-serif text-xl font-bold text-sda-green-dark flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-sda-gold" /> Next on Church Calendar
                    </h2>
                    <button
                      onClick={() => navigateTo('events')}
                      className="text-xs font-bold text-sda-green hover:text-sda-green-dark inline-flex items-center gap-1 cursor-pointer"
                    >
                      Full Calendar <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {events.length === 0 ? (
                    <p className="text-sm text-slate-500 py-6 text-center bg-slate-50 rounded-xl">
                      No upcoming events scheduled yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {events.slice(0, 2).map((evt) => (
                        <div
                          key={evt.id}
                          className="p-4 rounded-xl bg-sda-gold-pale/40 border border-sda-gold/30 flex items-start gap-3"
                        >
                          {evt.imageUrl && (
                            <img
                              src={evt.imageUrl}
                              alt={evt.title}
                              className="w-16 h-16 rounded-lg object-cover shrink-0 border border-sda-gold/40"
                            />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-bold text-sda-green-dark">{evt.date}</span>
                              <span className="text-sda-gold font-semibold">{evt.time}</span>
                            </div>
                            <p className="font-bold text-sda-green-dark text-sm">{evt.title}</p>
                            <p className="text-xs text-slate-600 mt-1">{evt.location}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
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
          </>
        )}

        {activePage === 'bible' && <BibleReader />}
{activePage === 'stewardship' && <StewardshipHub />}
{activePage === 'connect' && <MemberCareHub isOfficer={Boolean(isOfficer)} />}
          <section className="py-12 px-4 max-w-5xl mx-auto"></section>
        {activePage === 'announcements' && (
          <section className="py-12 px-4 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                  Sabbath Bulletin &amp; Notices
                </span>
                <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                  Church Announcements
                </h1>
              </div>
              {isOfficer && (
                <button
                  onClick={() => {
                    if (showAnnForm) {
                      resetAnnForm();
                    } else {
                      resetAnnForm();
                      setShowAnnForm(true);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {showAnnForm ? 'Close Form' : 'Post New Notice'}
                </button>
              )}
            </div>

            {isOfficer && showAnnForm && (
              <form
                onSubmit={handleSaveAnnouncement}
                className="mb-8 p-6 rounded-2xl bg-sda-gold-pale border border-sda-gold space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sda-green-dark flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-sda-gold" />
                    {editingAnnId ? 'Edit Church Announcement' : 'Publish Live Sabbath Announcement'}
                  </h2>
                  <button
                    type="button"
                    onClick={resetAnnForm}
                    className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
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

                {/* Optional Announcement Photo Upload */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sda-mint hover:bg-emerald-100 text-sda-green-dark font-semibold text-xs cursor-pointer">
                        <ImagePlus className="w-4 h-4 text-sda-green" />
                        <span>
                          {annPhotoFile || (editingAnnImageUrl && !removeExistingAnnPhoto)
                            ? 'Change Photo'
                            : 'Attach Photo / Flyer (Optional)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSelectAnnPhoto(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[11px] text-slate-500">
                        Auto-optimized for fast mobile data loading
                      </span>
                    </div>
                    {(annPhotoPreview || (editingAnnImageUrl && !removeExistingAnnPhoto)) && (
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectAnnPhoto(null);
                          setRemoveExistingAnnPhoto(true);
                        }}
                        className="text-xs text-red-600 hover:underline font-semibold cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>

                  {(annPhotoPreview || (editingAnnImageUrl && !removeExistingAnnPhoto)) && (
                    <img
                      src={annPhotoPreview || editingAnnImageUrl}
                      alt="Announcement preview"
                      className="max-h-48 rounded-lg object-cover border border-slate-200"
                    />
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <label className="flex items-center gap-2 text-xs font-semibold text-sda-green-dark cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newPinned}
                      onChange={(e) => setNewPinned(e.target.checked)}
                    />
                    Pin this notice to the top of Announcements
                  </label>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-lg bg-sda-green-dark text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingAnnId ? 'Save Changes' : 'Publish to Website'}
                  </button>
                </div>
              </form>
            )}

            {/* Search & Category Filter */}
            <div className="relative mb-4">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search announcements..."
                value={annQuery}
                onChange={(e) => setAnnQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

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

            {filteredAnnouncements.length === 0 ? (
              <div className="p-10 rounded-2xl border border-dashed border-slate-300 text-center text-sm text-slate-500">
                No announcements found matching your view.
              </div>
            ) : (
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
                    {ann.imageUrl && (
                      <img
                        src={ann.imageUrl}
                        alt={ann.title}
                        onClick={() => setLightboxImage({ url: ann.imageUrl!, title: ann.title })}
                        className="w-full max-h-80 object-cover rounded-xl mb-4 border border-slate-100 cursor-zoom-in"
                        loading="lazy"
                      />
                    )}
                    <p className="text-slate-600 text-sm leading-relaxed mb-4">{ann.body}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                      <span className="text-slate-500 font-medium">
                        {ann.contact ? `Contact: ${ann.contact}` : 'Ndola Central Communication Dept.'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {isOfficer && (
                          <>
                            <button
                              onClick={() => handleTogglePinAnnouncement(ann)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer"
                              title={ann.pinned ? 'Unpin notice' : 'Pin notice to top'}
                            >
                              {ann.pinned ? (
                                <>
                                  <PinOff className="w-3.5 h-3.5" /> Unpin
                                </>
                              ) : (
                                <>
                                  <Pin className="w-3.5 h-3.5" /> Pin
                                </>
                              )}
                            </button>
                            <button
                              onClick={() => startEditAnnouncement(ann)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" /> Edit
                            </button>
                            <button
                              onClick={() => handleDeleteAnnouncement(ann)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 font-semibold cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => shareTextOnWhatsApp(ann.title, ann.body)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-sda-green-dark font-semibold cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" /> Share to WhatsApp
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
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
                {isOfficer && (
                  <button
                    onClick={() => setShowUploadReport(!showUploadReport)}
                    className="px-4 py-2.5 rounded-xl bg-sda-gold text-sda-green-dark font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    {showUploadReport ? 'Close Form' : 'Upload PDF Report'}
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

            {isOfficer && showUploadReport && (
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
                  <label className="flex items-center gap-2 text-xs font-semibold text-sda-green-dark cursor-pointer">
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

            {reports.length === 0 ? (
              <div className="p-10 rounded-2xl border border-dashed border-slate-300 text-center text-sm text-slate-500">
                No quarterly or annual reports uploaded yet.
              </div>
            ) : (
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
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {locked ? (
                          <button
                            onClick={() => setShowAuthModal(true)}
                            className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                          >
                            <Lock className="w-3.5 h-3.5 text-sda-gold" /> Members Only
                          </button>
                        ) : rep.fileUrl ? (
                          <a
                            href={rep.fileUrl}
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
                        {isOfficer && (
                          <button
                            onClick={() => handleDeleteReport(rep)}
                            className="px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activePage === 'events' && (
          <section className="py-12 px-4 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                  Liturgical &amp; District Calendar
                </span>
                <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                  Upcoming Church Events
                </h1>
              </div>
              {isOfficer && (
                <button
                  onClick={() => {
                    if (showEvtForm) {
                      resetEvtForm();
                    } else {
                      resetEvtForm();
                      setShowEvtForm(true);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-sm flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {showEvtForm ? 'Close Form' : 'Add Church Event'}
                </button>
              )}
            </div>

            {isOfficer && showEvtForm && (
              <form
                onSubmit={handleSaveEvent}
                className="mb-8 p-6 rounded-2xl bg-sda-gold-pale border border-sda-gold space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sda-green-dark">
                    {editingEvtId ? 'Edit Church Event' : 'Add Event to Church Calendar'}
                  </h2>
                  <button
                    type="button"
                    onClick={resetEvtForm}
                    className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="Event Title"
                    value={evtTitle}
                    onChange={(e) => setEvtTitle(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <input
                    type="date"
                    value={evtDate}
                    onChange={(e) => setEvtDate(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Time (e.g. 09:00 AM)"
                    value={evtTime}
                    onChange={(e) => setEvtTime(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    placeholder="Location (e.g. Main Sanctuary)"
                    value={evtLocation}
                    onChange={(e) => setEvtLocation(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <select
                    value={evtCategory}
                    onChange={(e) => setEvtCategory(e.target.value as ChurchEvent['category'])}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value="Worship & Ordinance">Worship &amp; Ordinance</option>
                    <option value="Prayer & Revival">Prayer &amp; Revival</option>
                    <option value="Community Outreach">Community Outreach</option>
                    <option value="Youth & AYM">Youth &amp; AYM</option>
                    <option value="Business">Business</option>
                  </select>
                </div>
                <textarea
                  rows={2}
                  placeholder="Event description and instructions..."
                  value={evtDescription}
                  onChange={(e) => setEvtDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  required
                />

                {/* Optional Event Photo / Poster Upload */}
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sda-mint hover:bg-emerald-100 text-sda-green-dark font-semibold text-xs cursor-pointer">
                        <ImagePlus className="w-4 h-4 text-sda-green" />
                        <span>
                          {evtPhotoFile || (editingEvtImageUrl && !removeExistingEvtPhoto)
                            ? 'Change Event Photo'
                            : 'Attach Event Photo / Poster (Optional)'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleSelectEvtPhoto(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                      <span className="text-[11px] text-slate-500">
                        Auto-optimized for fast mobile data loading
                      </span>
                    </div>
                    {(evtPhotoPreview || (editingEvtImageUrl && !removeExistingEvtPhoto)) && (
                      <button
                        type="button"
                        onClick={() => {
                          handleSelectEvtPhoto(null);
                          setRemoveExistingEvtPhoto(true);
                        }}
                        className="text-xs text-red-600 hover:underline font-semibold cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>

                  {(evtPhotoPreview || (editingEvtImageUrl && !removeExistingEvtPhoto)) && (
                    <img
                      src={evtPhotoPreview || editingEvtImageUrl}
                      alt="Event preview"
                      className="max-h-48 rounded-lg object-cover border border-slate-200"
                    />
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-sda-green-dark text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingEvtId ? 'Save Event Changes' : 'Publish Event'}
                </button>
              </form>
            )}

            <div className="relative mb-6">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search upcoming events..."
                value={evtQuery}
                onChange={(e) => setEvtQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            {filteredEvents.length === 0 ? (
              <div className="p-10 rounded-2xl border border-dashed border-slate-300 text-center text-sm text-slate-500">
                No upcoming events scheduled yet.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className="p-6 rounded-2xl border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex flex-col sm:flex-row items-start gap-4 flex-1">
                      {evt.imageUrl && (
                        <img
                          src={evt.imageUrl}
                          alt={evt.title}
                          onClick={() => setLightboxImage({ url: evt.imageUrl!, title: evt.title })}
                          className="w-full sm:w-44 h-36 object-cover rounded-xl border border-slate-100 shrink-0 cursor-zoom-in"
                          loading="lazy"
                        />
                      )}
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
                        <h2 className="font-serif text-xl font-bold text-sda-green-dark">
                          {evt.title}
                        </h2>
                        <p className="text-sm text-slate-600">{evt.description}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-sda-gold" /> {evt.location}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isOfficer && (
                        <>
                          <button
                            onClick={() => startEditEvent(evt)}
                            className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteEvent(evt)}
                            className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </>
                      )}
                      <button
                        onClick={() =>
                          shareTextOnWhatsApp(
                            evt.title,
                            `${evt.date} at ${evt.time} (${evt.location})\n${evt.description}`
                          )
                        }
                        className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-sda-green-dark font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" /> WhatsApp
                      </button>
                      <button
                        onClick={() =>
                          downloadCalendarEvent(evt.title, evt.date, evt.location, evt.description)
                        }
                        className="px-3.5 py-2 rounded-xl border border-sda-green-dark text-sda-green-dark hover:bg-sda-mint font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Calendar className="w-3.5 h-3.5" /> Calendar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activePage === 'publications' && (
          <section className="py-12 px-4 max-w-5xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-sda-gold">
                  Reading Room &amp; Heritage
                </span>
                <h1 className="font-serif text-3xl font-bold text-sda-green-dark">
                  Publications &amp; Sabbath Bulletins
                </h1>
              </div>
              {isOfficer && (
                <button
                  onClick={() => setShowUploadPub(!showUploadPub)}
                  className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  {showUploadPub ? 'Close Form' : 'Upload Bulletin / PDF'}
                </button>
              )}
            </div>

            {isOfficer && showUploadPub && (
              <form
                onSubmit={handleUploadPublication}
                className="mb-8 p-6 rounded-2xl bg-sda-gold-pale border border-sda-gold space-y-4"
              >
                <h2 className="font-bold text-sda-green-dark">
                  Upload Weekly Sabbath Bulletin or Newsletter (PDF)
                </h2>
                <div className="grid sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="Title (e.g. Sabbath Bulletin - Dec 12)"
                    value={pubTitle}
                    onChange={(e) => setPubTitle(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <select
                    value={pubType}
                    onChange={(e) => setPubType(e.target.value as Publication['type'])}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  >
                    <option value="Sabbath Bulletin">Sabbath Bulletin</option>
                    <option value="Newsletter">Newsletter</option>
                    <option value="Study Guide">Study Guide</option>
                  </select>
                  <input
                    type="date"
                    value={pubIssueDate}
                    onChange={(e) => setPubIssueDate(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                </div>
                <textarea
                  rows={2}
                  placeholder="Brief summary of this bulletin or issue..."
                  value={pubSummary}
                  onChange={(e) => setPubSummary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  required
                />
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => setPubFile(e.target.files?.[0] || null)}
                    className="text-xs text-slate-700"
                    required
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2.5 rounded-lg bg-sda-green-dark text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    Publish Bulletin
                  </button>
                </div>
              </form>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              {publications.map((pub) => (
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
                  <div className="flex flex-wrap items-center gap-2">
                    {pub.isFeaturedHistory ? (
                      <button
                        onClick={() => setShowHistoryModal(true)}
                        className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4" /> Read Full Church History
                      </button>
                    ) : pub.fileUrl ? (
                      <a
                        href={pub.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-xs inline-flex items-center gap-2"
                      >
                        <Download className="w-4 h-4" /> Download PDF ({pub.fileSize || 'PDF'})
                      </a>
                    ) : pub.externalUrl ? (
                      <a
                        href={pub.externalUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2.5 rounded-xl bg-sda-mint text-sda-green-dark font-semibold text-xs inline-flex items-center gap-2"
                      >
                        <ExternalLink className="w-4 h-4" /> Open Study Resource
                      </a>
                    ) : (
                      <button
                        onClick={() => navigateTo('announcements')}
                        className="px-4 py-2.5 rounded-xl bg-sda-mint text-sda-green-dark font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
                      >
                        <FileText className="w-4 h-4" /> View Sabbath Notices
                      </button>
                    )}

                    {isOfficer && UUID_REGEX.test(pub.id) && (
                      <button
                        onClick={() => handleDeletePublication(pub)}
                        className="px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    )}
                  </div>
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
                href={`tel:${CHURCH_PROFILE.phone.replace(/\s+/g, '')}`}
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
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={churchYoutubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Video className="w-4 h-4" /> Official YouTube
                </a>
                {isOfficer && (
                  <button
                    onClick={() => {
                      if (showSermonForm) {
                        resetSermonForm();
                      } else {
                        resetSermonForm();
                        setShowSermonForm(true);
                      }
                    }}
                    className="px-4 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    {showSermonForm ? 'Close Form' : 'Add Sermon'}
                  </button>
                )}
                <button
                  onClick={() => setAudioOnlyMode(!audioOnlyMode)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer ${
                    audioOnlyMode
                      ? 'bg-sda-gold text-sda-green-dark'
                      : 'bg-sda-mint text-sda-green-dark'
                  }`}
                >
                  <Headphones className="w-4 h-4" />
                  {audioOnlyMode ? 'Low-Data Audio Mode: ON' : 'Low-Data Audio Mode'}
                </button>
              </div>
            </div>

            {isOfficer && showSermonForm && (
              <form
                onSubmit={handleSaveSermon}
                className="mb-8 p-6 rounded-2xl bg-sda-gold-pale border border-sda-gold space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sda-green-dark">
                    {editingSerId ? 'Edit Sermon Details' : 'Add Sermon to Archive'}
                  </h2>
                  <button
                    type="button"
                    onClick={resetSermonForm}
                    className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="Sermon Title"
                    value={serTitle}
                    onChange={(e) => setSerTitle(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Preacher / Speaker"
                    value={serSpeaker}
                    onChange={(e) => setSerSpeaker(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                    required
                  />
                  <input
                    type="text"
                    placeholder="Scripture (e.g. Acts 2:42)"
                    value={serScripture}
                    onChange={(e) => setSerScripture(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <input
                    type="text"
                    placeholder="Series Name"
                    value={serSeries}
                    onChange={(e) => setSerSeries(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <input
                    type="date"
                    value={serDate}
                    onChange={(e) => setSerDate(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Duration (e.g. 45 mins)"
                    value={serDuration}
                    onChange={(e) => setSerDuration(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  />
                </div>
                <input
                  type="text"
                  placeholder="YouTube Video Link or ID (Optional)"
                  value={serYoutube}
                  onChange={(e) => setSerYoutube(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                />
                <textarea
                  rows={2}
                  placeholder="Key sermon message / notes..."
                  value={serSummary}
                  onChange={(e) => setSerSummary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm"
                  required
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-lg bg-sda-green-dark text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editingSerId ? 'Save Sermon Changes' : 'Publish Sermon'}
                </button>
              </form>
            )}

            {/* Inline Sermon Player */}
            {activeSermon && (
              <div className="mb-6 p-6 rounded-2xl bg-sda-green-dark text-white border-2 border-sda-gold space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold uppercase text-sda-gold-light">
                      Now Viewing • {activeSermon.scripture}
                    </span>
                    <h2 className="font-serif text-xl font-bold">{activeSermon.title}</h2>
                    <p className="text-xs text-emerald-100">
                      {activeSermon.speaker} • {activeSermon.date} ({activeSermon.duration})
                    </p>
                  </div>
                  <button
                    onClick={() => setActiveSermon(null)}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {!audioOnlyMode && activeSermon.youtubeId ? (
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
                    <iframe
                      className="w-full h-full"
                      src={`https://www.youtube.com/embed/${activeSermon.youtubeId}`}
                      title={activeSermon.title}
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <p className="text-sm text-emerald-50 bg-white/10 p-4 rounded-xl leading-relaxed">
                    {activeSermon.summary}
                  </p>
                )}
              </div>
            )}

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

            {filteredSermons.length === 0 ? (
              <div className="p-10 rounded-2xl border border-dashed border-slate-300 text-center text-sm text-slate-500">
                No sermons posted yet.
              </div>
            ) : (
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
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {isOfficer && (
                        <>
                          <button
                            onClick={() => startEditSermon(sermon)}
                            className="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteSermon(sermon)}
                            className="px-3 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-semibold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => setActiveSermon(sermon)}
                        className="px-4 py-2.5 rounded-xl bg-sda-green-dark text-white font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        {audioOnlyMode ? (
                          <>
                            <Headphones className="w-4 h-4" /> Listen / Notes
                          </>
                        ) : (
                          <>
                            <Play className="w-4 h-4" /> Watch Sermon
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Full-Size Photo Viewer Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden shadow-2xl"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
              <p className="font-bold text-sm text-sda-green-dark">{lightboxImage.title}</p>
              <button
                onClick={() => setLightboxImage(null)}
                className="p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={lightboxImage.url}
              alt={lightboxImage.title}
              className="w-full max-h-[80vh] object-contain bg-slate-950"
            />
          </div>
        </div>
      )}

      {/* Manage Church Officers Modal */}
      {showOfficersModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white max-w-2xl w-full max-h-[85vh] flex flex-col rounded-2xl p-6 shadow-2xl border-t-4 border-sda-gold">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h2 className="font-serif text-2xl font-bold text-sda-green-dark">
                  Manage Church Officers &amp; Roles
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Assign Clerk, Elder, or Admin permissions to registered church members.
                </p>
              </div>
              <button
                onClick={() => setShowOfficersModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative mb-4">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search registered members by name or email..."
                value={officerSearch}
                onChange={(e) => setOfficerSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {loadingProfiles ? (
                <div className="py-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading registered accounts...
                </div>
              ) : filteredProfiles.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">
                  No matching member accounts found.
                </p>
              ) : (
                filteredProfiles.map((member) => {
                  const isSelf = member.id === session?.user?.id;
                  return (
                    <div
                      key={member.id}
                      className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-sm text-sda-green-dark">
                          {member.full_name || 'Church Member'}{' '}
                          {isSelf && (
                            <span className="text-xs font-normal text-slate-400">(You)</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">{member.email || 'Registered user'}</p>
                      </div>
                      <select
                        value={member.role}
                        disabled={isSelf}
                        onChange={(e) =>
                          handleChangeMemberRole(
                            member.id,
                            e.target.value as 'member' | 'clerk' | 'elder' | 'admin'
                          )
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-sda-green-dark disabled:opacity-60"
                      >
                        <option value="member">Member (View Reports)</option>
                        <option value="clerk">Church Clerk (Full Edit)</option>
                        <option value="elder">Serving Elder (Full Edit)</option>
                        <option value="admin">Website Admin (Full Edit)</option>
                      </select>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Password Recovery Modal (Opened from Reset Email Link) */}
      {showResetPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 sm:p-8 shadow-2xl border-t-4 border-sda-gold">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl font-bold text-sda-green-dark flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-sda-gold" /> Set New Password
              </h2>
              <button
                onClick={() => setShowResetPasswordModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCompletePasswordReset} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  New Password (Minimum 6 characters)
                </label>
                <input
                  type="password"
                  placeholder="Enter your new password"
                  value={newAccountPassword}
                  onChange={(e) => setNewAccountPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={updatingPassword}
                className="w-full py-3 rounded-xl bg-sda-green-dark hover:bg-sda-green text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {updatingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
                Save New Password
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Live Supabase Authentication Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 sm:p-8 shadow-2xl border-t-4 border-sda-gold">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl font-bold text-sda-green-dark">
                {authMode === 'signin'
                  ? 'Member & Officer Sign In'
                  : authMode === 'signup'
                    ? 'Create Member Account'
                    : 'Reset Your Password'}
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

              {authMode !== 'forgot' && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">Password</label>
                    {authMode === 'signin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('forgot');
                          setAuthMessage('');
                        }}
                        className="text-xs font-semibold text-sda-green hover:underline cursor-pointer"
                      >
                        Forgot Password?
                      </button>
                    )}
                  </div>
                  <input
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    required
                  />
                </div>
              )}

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
                {authMode === 'signin'
                  ? 'Sign In'
                  : authMode === 'signup'
                    ? 'Register Account'
                    : 'Send Password Reset Link'}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-slate-100 text-center text-xs text-slate-600 space-y-1.5">
              {authMode === 'signin' ? (
                <p>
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
                </p>
              ) : (
                <p>
                  Remembered your password?{' '}
                  <button
                    onClick={() => {
                      setAuthMode('signin');
                      setAuthMessage('');
                    }}
                    className="font-bold text-sda-green-dark underline cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-sda-green-dark text-emerald-100 py-10 px-4 border-t-4 border-sda-gold mt-12">
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-8 text-sm">
          <div>
            <div className="flex items-center gap-3">
              {renderBrandLogo()}
              <div>
                <p className="font-serif font-bold text-white text-lg">{CHURCH_PROFILE.name}</p>
                <p className="text-sda-gold-light text-xs font-semibold">
                  “{CHURCH_PROFILE.slogan2026}” ({CHURCH_PROFILE.sloganScripture})
                </p>
              </div>
            </div>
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
            <div className="flex flex-wrap gap-2 mt-3">
              <a
                href={CHURCH_PROFILE.facebookUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Facebook Page
              </a>
              <a
                href={churchYoutubeUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold"
              >
                <Video className="w-3.5 h-3.5 text-red-300" /> YouTube Channel
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;