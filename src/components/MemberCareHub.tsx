import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Heart,
  Loader2,
  MessageSquare,
  PhoneCall,
  QrCode,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { ChurchSubmission } from '../types/church';

const SITE_URL = 'https://ndola-central-sda.temboyeletsani49.workers.dev';
const PRAYER_HOTLINE_LOCAL = '+260 976855924';
const PRAYER_HOTLINE_INTL = '+260976855924';
function buildQrImageUrl(data: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&color=003B5C&bgcolor=FFFFFF&data=${encodeURIComponent(
    data
  )}`;
}

interface MemberCareHubProps {
  isOfficer: boolean;
}

export function MemberCareHub({ isOfficer }: MemberCareHubProps) {
  const [activeTab, setActiveTab] = useState<'prayer' | 'membership' | 'feedback'>('prayer');

  // Prayer Request Form State
  const [prayerName, setPrayerName] = useState('');
  const [prayerPhone, setPrayerPhone] = useState('');
  const [prayerCategory, setPrayerCategory] = useState('Healing & Health');
  const [prayerDetails, setPrayerDetails] = useState('');
  const [prayerConfidential, setPrayerConfidential] = useState(false);
  const [submittingPrayer, setSubmittingPrayer] = useState(false);
  const [prayerSuccess, setPrayerSuccess] = useState(false);

  // Membership Request Form State
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRequestType, setMemberRequestType] = useState(
    'Membership Transfer (From Another SDA Church)'
  );
  const [previousChurch, setPreviousChurch] = useState('');
  const [memberNotes, setMemberNotes] = useState('');
  const [submittingMember, setSubmittingMember] = useState(false);
  const [memberSuccess, setMemberSuccess] = useState(false);

  // Feedback Form State
  const [feedbackName, setFeedbackName] = useState('');
  const [feedbackPhone, setFeedbackPhone] = useState('');
  const [feedbackCategory, setFeedbackCategory] = useState('Worship Service & Sabbath Experience');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  // Officer Submissions Inbox State
  const [submissions, setSubmissions] = useState<ChurchSubmission[]>([]);
  const [loadingInbox, setLoadingInbox] = useState(false);
  const [inboxFilter, setInboxFilter] = useState<string>('all');

  const prayerHotlineQr = buildQrImageUrl(`tel:${PRAYER_HOTLINE_INTL}`);
  const membershipQr = buildQrImageUrl(`${SITE_URL}/?tab=connect&form=membership`);
  const feedbackQr = buildQrImageUrl(`${SITE_URL}/?tab=connect&form=feedback`);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const formParam = params.get('form');
    if (formParam === 'membership') setActiveTab('membership');
    if (formParam === 'feedback') setActiveTab('feedback');
  }, []);

  useEffect(() => {
    if (!isOfficer) return;
    const fetchSubmissions = async () => {
      setLoadingInbox(true);
      const { data } = await supabase
        .from('church_submissions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (data) setSubmissions(data as ChurchSubmission[]);
      setLoadingInbox(false);
    };
    fetchSubmissions();
  }, [isOfficer]);

  const handlePrayerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prayerDetails.trim()) return;
    setSubmittingPrayer(true);

    await supabase.from('church_submissions').insert({
      submission_type: 'prayer',
      full_name: prayerName.trim() || 'Anonymous Member',
      phone: prayerPhone.trim() || null,
      category: prayerCategory,
      details: prayerDetails.trim(),
      is_confidential: prayerConfidential,
    });

    setSubmittingPrayer(false);
    setPrayerSuccess(true);
    setPrayerDetails('');
  };

  const handleMembershipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim() || !memberPhone.trim()) return;
    setSubmittingMember(true);

    const combinedDetails = [
      previousChurch.trim() ? `Previous Church / Conference: ${previousChurch.trim()}` : '',
      memberNotes.trim(),
    ]
      .filter(Boolean)
      .join(' | ');

    await supabase.from('church_submissions').insert({
      submission_type: 'membership',
      full_name: memberName.trim(),
      phone: memberPhone.trim(),
      email: memberEmail.trim() || null,
      category: memberRequestType,
      details: combinedDetails || null,
    });

    setSubmittingMember(false);
    setMemberSuccess(true);
    setMemberName('');
    setMemberPhone('');
    setMemberEmail('');
    setPreviousChurch('');
    setMemberNotes('');
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMessage.trim()) return;
    setSubmittingFeedback(true);

    await supabase.from('church_submissions').insert({
      submission_type: 'feedback',
      full_name: feedbackName.trim() || 'Congregation Member / Visitor',
      phone: feedbackPhone.trim() || null,
      category: feedbackCategory,
      details: feedbackMessage.trim(),
    });

    setSubmittingFeedback(false);
    setFeedbackSuccess(true);
    setFeedbackMessage('');
  };

  const handleMarkHandled = async (id: string) => {
    await supabase.from('church_submissions').update({ status: 'Handled' }).eq('id', id);
    setSubmissions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'Handled' } : item))
    );
  };

  const filteredSubmissions =
    inboxFilter === 'all'
      ? submissions
      : submissions.filter((s) => s.submission_type === inboxFilter);

  return (
    <section className="py-12 px-4 max-w-6xl mx-auto space-y-10">
      {/* Top Banner + Prominent Prayer Hotline 0977966574 */}
      <div className="rounded-3xl bg-gradient-to-br from-sda-green-dark via-sda-green to-sda-green-dark text-white p-8 sm:p-10 shadow-lg">
        <div className="grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-sda-gold-light">
              Pastoral Care, Clerk Desk & Congregation Voice
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold">
              Prayer Requests, Membership & Feedback
            </h1>
            <p className="text-sky-100 text-sm sm:text-base max-w-2xl">
              Need urgent prayer, transferring your church membership, registering your family, or
              sharing feedback with church leadership? Reach us directly below.
            </p>
          </div>
{/* Direct Prayer Hotline Box */}
        <div className="lg:col-span-4 p-5 rounded-2xl bg-white text-sda-green-dark shadow-md space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-sda-gold">
            <PhoneCall className="w-4 h-4" /> Prayer Hotline (Call / WhatsApp)
          </div>
          <p className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
            Pastor Dr. Chibwabwa • District & Church Pastor
            {PRAYER_HOTLINE_LOCAL}
          </p>
          <p className="text-xs font-semibold text-slate-600">
            Pastor Dr. Chibwabwa • District &amp; Church Pastor
          </p>
          <div className="flex gap-2">
              <a
                href={`tel:${PRAYER_HOTLINE_INTL}`}
                className="flex-1 py-2.5 px-3 rounded-xl bg-sda-green-dark text-white text-xs font-bold text-center hover:bg-sda-green transition"
              >
                Call Now
              </a>
              <a
               href={`https://wa.me/260976855924?text=${encodeURIComponent(
                  'Hello Ndola Central SDA Prayer Team, I would like to share a prayer request.'
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2.5 px-3 rounded-xl bg-sda-mint text-sda-green-dark border border-sky-200 text-xs font-bold text-center hover:bg-sky-100 transition"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* Section Switcher Buttons */}
        <div className="flex flex-wrap gap-3 mt-7">
          <button
            onClick={() => setActiveTab('prayer')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'prayer'
                ? 'bg-white text-sda-green-dark shadow-md'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Heart className="w-4 h-4" /> Prayer Requests & Hotline
          </button>
          <button
            onClick={() => setActiveTab('membership')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'membership'
                ? 'bg-white text-sda-green-dark shadow-md'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <UserPlus className="w-4 h-4" /> Request for Membership
          </button>
          <button
            onClick={() => setActiveTab('feedback')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              activeTab === 'feedback'
                ? 'bg-white text-sda-green-dark shadow-md'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Feedback & Suggestions
          </button>
        </div>
      </div>

      {/* TAB 1: PRAYER REQUESTS & HOTLINE QR */}
      {activeTab === 'prayer' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 p-6 rounded-2xl border-2 border-sda-gold/40 bg-sda-mint/60 text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sda-green-dark">
              <QrCode className="w-4 h-4 text-sda-gold" /> Scan to Call Prayer Hotline
            </div>
            <div className="bg-white p-3 rounded-2xl inline-block shadow-xs border border-sky-100">
              <img
                src={prayerHotlineQr}
                alt="Scan QR code to dial Prayer Hotline+260 976855924 (Pastor Dr. Chibwabwa)"
                className="w-44 h-44 mx-auto"
              />
            </div>
            <p className="text-xs font-bold text-sda-green-dark">Hotline: {PRAYER_HOTLINE_LOCAL}</p>
            <p className="text-xs text-slate-600">
              Scan with any phone camera to dial the Ndola Central SDA Prayer Line immediately.
            </p>
            <a
              href={prayerHotlineQr}
              target="_blank"
              rel="noreferrer"
              download="ndola-central-prayer-hotline-qr.png"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" /> Open / Print QR Code
            </a>
          </div>

          <div className="lg:col-span-8 p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
            <h2 className="font-serif text-2xl font-bold text-sda-green-dark mb-1">
              Submit a Prayer Request
            </h2>
            <p className="text-xs text-slate-600 mb-6">
              Our Pastoral Team and Elders intercede weekly for every request submitted here.
            </p>

            {prayerSuccess ? (
              <div className="p-6 rounded-2xl bg-sda-mint border border-sky-200 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-sda-green-dark mx-auto" />
                <h3 className="font-serif text-xl font-bold text-sda-green-dark">
                  Prayer Request Received
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  We are standing with you in prayer. For urgent pastoral support, call{' '}
                  <strong>{PRAYER_HOTLINE_LOCAL}</strong> anytime.
                </p>
                <button
                  onClick={() => setPrayerSuccess(false)}
                  className="px-4 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold cursor-pointer"
                >
                  Send Another Prayer Request
                </button>
              </div>
            ) : (
              <form onSubmit={handlePrayerSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Your Name (Optional — leave blank to stay anonymous)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Chileshe Mulenga"
                      value={prayerName}
                      onChange={(e) => setPrayerName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number (If you would like a call/visit)
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 0977..."
                      value={prayerPhone}
                      onChange={(e) => setPrayerPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Prayer Category
                  </label>
                  <select
                    value={prayerCategory}
                    onChange={(e) => setPrayerCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="Healing & Health">Healing & Health</option>
                    <option value="Family & Marriage">Family & Marriage</option>
                    <option value="Bereavement & Comfort">Bereavement & Comfort</option>
                    <option value="Spiritual Growth & Deliverance">
                      Spiritual Growth & Deliverance
                    </option>
                    <option value="Thanksgiving & Praise">Thanksgiving & Praise</option>
                    <option value="Hospital / Home Visitation">Hospital / Home Visitation</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Prayer Request Details *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Share how our church prayer team can pray with you..."
                    value={prayerDetails}
                    onChange={(e) => setPrayerDetails(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={prayerConfidential}
                    onChange={(e) => setPrayerConfidential(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Keep confidential (Pastoral & Head Elder eyes only)</span>
                </label>

                <button
                  type="submit"
                  disabled={submittingPrayer}
                  className="w-full py-3 rounded-xl bg-sda-green-dark hover:bg-sda-green text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {submittingPrayer ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Heart className="w-4 h-4" />
                  )}
                  Submit Prayer Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: REQUEST FOR MEMBERSHIP & NAME REGISTRATION QR */}
      {activeTab === 'membership' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 p-6 rounded-2xl border-2 border-sda-gold/40 bg-sda-mint/60 text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sda-green-dark">
              <QrCode className="w-4 h-4 text-sda-gold" /> Scan for Membership / Names
            </div>
            <div className="bg-white p-3 rounded-2xl inline-block shadow-xs border border-sky-100">
              <img
                src={membershipQr}
                alt="Scan QR code to request membership or submit names"
                className="w-44 h-44 mx-auto"
              />
            </div>
            <p className="text-xs text-slate-600">
              Display this QR code during Sabbath announcements so visitors, transfers, and new
              members can register their names in seconds.
            </p>
            <a
              href={membershipQr}
              target="_blank"
              rel="noreferrer"
              download="ndola-central-membership-qr.png"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" /> Open / Print QR Code
            </a>
          </div>

          <div className="lg:col-span-8 p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
            <h2 className="font-serif text-2xl font-bold text-sda-green-dark mb-1">
              Request for Membership & Clerk Registration
            </h2>
            <p className="text-xs text-slate-600 mb-6">
              Submit your details to request a membership transfer, join a baptismal class, register
              your household in the church directory, or request a child dedication.
            </p>

            {memberSuccess ? (
              <div className="p-6 rounded-2xl bg-sda-mint border border-sky-200 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-sda-green-dark mx-auto" />
                <h3 className="font-serif text-xl font-bold text-sda-green-dark">
                  Membership Request Submitted
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  The Church Clerk at Ndola Central SDA Church has received your details and will
                  contact you shortly.
                </p>
                <button
                  onClick={() => setMemberSuccess(false)}
                  className="px-4 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold cursor-pointer"
                >
                  Register Another Person / Family Member
                </button>
              </div>
            ) : (
              <form onSubmit={handleMembershipSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name(s) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mutale & Grace Phiri"
                      value={memberName}
                      onChange={(e) => setMemberName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone / WhatsApp Number *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="e.g. 0977..."
                      value={memberPhone}
                      onChange={(e) => setMemberPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Request Type *
                    </label>
                    <select
                      value={memberRequestType}
                      onChange={(e) => setMemberRequestType(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      <option value="Membership Transfer (From Another SDA Church)">
                        Membership Transfer (From Another SDA Church)
                      </option>
                      <option value="Baptismal Class / Profession of Faith">
                        Baptismal Class / Profession of Faith
                      </option>
                      <option value="First-Time Visitor / Register My Name">
                        First-Time Visitor / Register My Name
                      </option>
                      <option value="Child Dedication Request">Child Dedication Request</option>
                      <option value="Update Household Directory Info">
                        Update Household Directory Info
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      placeholder="name@example.com"
                      value={memberEmail}
                      onChange={(e) => setMemberEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Previous SDA Church & Conference (If Transferring)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Kabwata SDA Church, Lusaka Conference"
                    value={previousChurch}
                    onChange={(e) => setPreviousChurch(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Residential Area / Additional Family Members
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Kansenshi, Ndola — transferring with 2 children"
                    value={memberNotes}
                    onChange={(e) => setMemberNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingMember}
                  className="w-full py-3 rounded-xl bg-sda-green-dark hover:bg-sda-green text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {submittingMember ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <UserPlus className="w-4 h-4" />
                  )}
                  Submit Membership Request
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: FEEDBACK & SUGGESTIONS + FEEDBACK QR */}
      {activeTab === 'feedback' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 p-6 rounded-2xl border-2 border-sda-gold/40 bg-sda-mint/60 text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sda-green-dark">
              <QrCode className="w-4 h-4 text-sda-gold" /> Scan to Share Feedback
            </div>
            <div className="bg-white p-3 rounded-2xl inline-block shadow-xs border border-sky-100">
              <img
                src={feedbackQr}
                alt="Scan QR code to share church or website feedback"
                className="w-44 h-44 mx-auto"
              />
            </div>
            <p className="text-xs text-slate-600">
              Scan this code to share suggestions on Sabbath worship, church ministries, or our
              church website.
            </p>
            <a
              href={feedbackQr}
              target="_blank"
              rel="noreferrer"
              download="ndola-central-feedback-qr.png"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" /> Open / Print QR Code
            </a>
          </div>

          <div className="lg:col-span-8 p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
            <h2 className="font-serif text-2xl font-bold text-sda-green-dark mb-1">
              Congregation & Visitor Feedback
            </h2>
            <p className="text-xs text-slate-600 mb-6">
              Your ideas help us serve our congregation and visitors better.
            </p>

            {feedbackSuccess ? (
              <div className="p-6 rounded-2xl bg-sda-mint border border-sky-200 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-sda-green-dark mx-auto" />
                <h3 className="font-serif text-xl font-bold text-sda-green-dark">
                  Thank You for Your Feedback
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Your message has been shared with the Ndola Central SDA Church leadership team.
                </p>
                <button
                  onClick={() => setFeedbackSuccess(false)}
                  className="px-4 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold cursor-pointer"
                >
                  Send Another Comment
                </button>
              </div>
            ) : (
              <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Your Name (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="Leave blank if anonymous"
                      value={feedbackName}
                      onChange={(e) => setFeedbackName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone / WhatsApp (Optional)
                    </label>
                    <input
                      type="tel"
                      placeholder="For follow-up if needed"
                      value={feedbackPhone}
                      onChange={(e) => setFeedbackPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Topic</label>
                  <select
                    value={feedbackCategory}
                    onChange={(e) => setFeedbackCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                  >
                    <option value="Worship Service & Sabbath Experience">
                      Worship Service & Sabbath Experience
                    </option>
                    <option value="Website & Digital Ministry">Website & Digital Ministry</option>
                    <option value="Youth, Children & Sabbath School">
                      Youth, Children & Sabbath School
                    </option>
                    <option value="Community Outreach & Welfare">
                      Community Outreach & Welfare
                    </option>
                    <option value="General Suggestion">General Suggestion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Your Feedback or Suggestion *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Write your feedback or suggestion here..."
                    value={feedbackMessage}
                    onChange={(e) => setFeedbackMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingFeedback}
                  className="w-full py-3 rounded-xl bg-sda-green-dark hover:bg-sda-green text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {submittingFeedback ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <MessageSquare className="w-4 h-4" />
                  )}
                  Send Feedback
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* OFFICER-ONLY SUBMISSIONS INBOX (Visible when Admin / Clerk / Elder signs in) */}
      {isOfficer && (
        <div className="p-6 sm:p-8 rounded-3xl border-2 border-sda-green-dark bg-sda-mint/50 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-sda-green-dark" />
              <h2 className="font-serif text-xl font-bold text-sda-green-dark">
                Church Officers Submissions Inbox
              </h2>
            </div>
            <select
              value={inboxFilter}
              onChange={(e) => setInboxFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-sky-200 bg-white text-xs font-bold text-sda-green-dark"
            >
              <option value="all">All Submissions ({submissions.length})</option>
              <option value="stewardship">Tithes & Offerings</option>
              <option value="donation_pledge">Donations & Pledges</option>
              <option value="prayer">Prayer Requests</option>
              <option value="membership">Membership Requests</option>
              <option value="feedback">Feedback</option>
            </select>
          </div>

          {loadingInbox ? (
            <p className="text-xs text-slate-600 flex items-center gap-2 py-4">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading church submissions...
            </p>
          ) : filteredSubmissions.length === 0 ? (
            <p className="text-xs text-slate-600 py-4">No submissions in this category yet.</p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {filteredSubmissions.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-2xl bg-white border border-sky-100 flex flex-wrap items-start justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-sda-mint text-sda-green-dark font-bold uppercase text-[10px]">
                        {item.submission_type.replace('_', ' ')}
                      </span>
                      <span className="font-bold text-slate-800">{item.full_name}</span>
                      {item.phone && <span className="text-slate-500">• {item.phone}</span>}
                      {item.is_confidential && (
                        <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">
                          Confidential
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-sda-green-dark">
                      {item.category}
                      {item.amount ? ` — ZMW ${item.amount}` : ''}
                      {item.reference_code ? ` (Ref: ${item.reference_code})` : ''}
                    </p>
                    {item.details && <p className="text-slate-600">{item.details}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {item.status === 'Handled' ? (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                        Handled
                      </span>
                    ) : (
                      <button
                        onClick={() => handleMarkHandled(item.id)}
                        className="px-3 py-1.5 rounded-lg bg-sda-green-dark text-white text-[11px] font-bold cursor-pointer"
                      >
                        Mark Handled
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}