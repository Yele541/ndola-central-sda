import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Copy,
  Download,
  HandHeart,
  HeartHandshake,
  Landmark,
  Loader2,
  QrCode,
  Receipt,
  Smartphone,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { CHURCH_PROFILE } from '../data/ndolaCentralData';

const SITE_URL = 'https://ndola-central-sda.temboyeletsani49.workers.dev';

function buildQrImageUrl(data: string): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&color=003B5C&bgcolor=FFFFFF&data=${encodeURIComponent(
    data
  )}`;
}

export function StewardshipHub() {
  const [activeSection, setActiveSection] = useState<'tithe' | 'donations'>('tithe');
  const [copiedText, setCopiedText] = useState<string>('');

  // Tithes & Offerings Form State
  const [stewardName, setStewardName] = useState('');
  const [stewardPhone, setStewardPhone] = useState('');
  const [stewardCategory, setStewardCategory] = useState('Tithe (10%)');
  const [stewardAmount, setStewardAmount] = useState('');
  const [stewardMethod, setStewardMethod] = useState('Airtel Money / MTN MoMo');
  const [stewardRef, setStewardRef] = useState('');
  const [stewardNotes, setStewardNotes] = useState('');
  const [submittingSteward, setSubmittingSteward] = useState(false);
  const [stewardSuccess, setStewardSuccess] = useState(false);

  // Donations & Pledges Form State
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [donorType, setDonorType] = useState<'One-Time Donation' | 'Monthly / Quarterly Pledge'>(
    'One-Time Donation'
  );
  const [projectCategory, setProjectCategory] = useState('Church Building & Development');
  const [donorAmount, setDonorAmount] = useState('');
  const [donorMethod, setDonorMethod] = useState('Airtel Money / MTN MoMo');
  const [donorRef, setDonorRef] = useState('');
  const [donorNotes, setDonorNotes] = useState('');
  const [submittingDonor, setSubmittingDonor] = useState(false);
  const [donorSuccess, setDonorSuccess] = useState(false);

  const stewardshipQrUrl = buildQrImageUrl(`${SITE_URL}/?tab=stewardship`);
  const donationsQrUrl = buildQrImageUrl(`${SITE_URL}/?tab=stewardship&section=donations`);

  const handleCopy = (label: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedText(label);
    window.setTimeout(() => setCopiedText(''), 2000);
  };

  const handleStewardshipSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stewardName.trim() || !stewardAmount) return;
    setSubmittingSteward(true);

    await supabase.from('church_submissions').insert({
      submission_type: 'stewardship',
      full_name: stewardName.trim(),
      phone: stewardPhone.trim() || null,
      category: stewardCategory,
      amount: Number(stewardAmount),
      payment_method: stewardMethod,
      reference_code: stewardRef.trim() || null,
      details: stewardNotes.trim() || null,
    });

    setSubmittingSteward(false);
    setStewardSuccess(true);
    setStewardAmount('');
    setStewardRef('');
    setStewardNotes('');
  };

  const handleDonationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!donorName.trim() || !donorAmount) return;
    setSubmittingDonor(true);

    await supabase.from('church_submissions').insert({
      submission_type: 'donation_pledge',
      full_name: donorName.trim(),
      phone: donorPhone.trim() || null,
      category: `${donorType} — ${projectCategory}`,
      amount: Number(donorAmount),
      payment_method: donorMethod,
      reference_code: donorRef.trim() || null,
      details: donorNotes.trim() || null,
    });

    setSubmittingDonor(false);
    setDonorSuccess(true);
    setDonorAmount('');
    setDonorRef('');
    setDonorNotes('');
  };

  return (
    <section className="py-12 px-4 max-w-6xl mx-auto space-y-10">
      {/* Page Header */}
      <div className="rounded-3xl bg-gradient-to-br from-sda-green-dark via-sda-green to-sda-green-dark text-white p-8 sm:p-10 shadow-lg">
        <span className="text-xs font-bold uppercase tracking-wider text-sda-gold-light">
          Faithful Stewardship • Malachi 3:10 & 2 Corinthians 9:7
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold mt-2">
          Stewardship: Tithes, Offerings, Donations & Pledges
        </h1>
        <p className="text-sky-100 text-sm sm:text-base max-w-2xl mt-2">
          Return your faithful tithes and offerings or support church development projects and
          community welfare at {CHURCH_PROFILE.shortName}. Scan the QR codes below or submit your
          remittance details for an official Treasury receipt.
        </p>

        {/* Sub-navigation Switcher */}
        <div className="flex flex-wrap gap-3 mt-6">
          <button
            onClick={() => setActiveSection('tithe')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              activeSection === 'tithe'
                ? 'bg-white text-sda-green-dark shadow-md'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <Receipt className="w-4 h-4" /> Tithes & Offerings (Stewardship)
          </button>
          <button
            onClick={() => setActiveSection('donations')}
            className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition cursor-pointer ${
              activeSection === 'donations'
                ? 'bg-white text-sda-green-dark shadow-md'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <HeartHandshake className="w-4 h-4" /> Donations & Pledges
          </button>
        </div>
      </div>

      {/* SECTION 1: TITHES & OFFERINGS — STEWARDSHIP */}
      {activeSection === 'tithe' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Payment Channels + QR Code */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl border border-sky-200 bg-white shadow-xs space-y-4">
              <div className="flex items-center gap-2.5 text-sda-green-dark">
                <Smartphone className="w-5 h-5 text-sda-gold" />
                <h2 className="font-serif text-xl font-bold">Official Remittance Channels</h2>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                When sending via Mobile Money or Bank Transfer, include your{' '}
                <strong>Full Name</strong> and <strong>Category</strong> (e.g., <em>Tithe</em> or{' '}
                <em>Combined Offering</em>) in the payment reference.
              </p>

              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-sda-mint border border-sky-200 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sda-green-dark">
                      Airtel Money / MTN MoMo (Treasury)
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Use official church merchant code / Treasury line announced in Sabbath
                      Bulletin
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopy('momo', 'Ndola Central SDA Church Treasury')}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 text-sda-green-dark font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedText === 'momo' ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-sda-mint border border-sky-200 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sda-green-dark inline-flex items-center gap-1">
                      <Landmark className="w-3.5 h-3.5" /> Church Bank Deposit / EFT
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Account Name: <strong>Ndola Central SDA Church</strong> (Confirm branch
                      details with Treasury)
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopy('bank', 'Ndola Central SDA Church')}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-sky-200 text-sda-green-dark font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedText === 'bank' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>

            {/* Scannable QR Code Card for Tithes & Offerings */}
            <div className="p-6 rounded-2xl border-2 border-sda-gold/40 bg-sda-mint/60 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sda-green-dark">
                <QrCode className="w-4 h-4 text-sda-gold" /> Scan for Tithe & Offering Slip
              </div>
              <div className="bg-white p-3 rounded-2xl inline-block shadow-xs border border-sky-100">
                <img
                  src={stewardshipQrUrl}
                  alt="Scan QR code to submit Tithes and Offerings"
                  className="w-44 h-44 mx-auto"
                />
              </div>
              <p className="text-xs text-slate-600 max-w-xs mx-auto">
                Scan with your phone camera to open the Tithe & Offering receipt slip directly on
                Sabbath morning.
              </p>
              <a
                href={stewardshipQrUrl}
                target="_blank"
                rel="noreferrer"
                download="ndola-central-stewardship-qr.png"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" /> Open / Print QR Code
              </a>
            </div>
          </div>

          {/* Right Column: Digital Tithe & Offering Envelope / Receipt Form */}
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center gap-2.5 mb-2">
              <HandHeart className="w-5 h-5 text-sda-gold" />
              <h2 className="font-serif text-2xl font-bold text-sda-green-dark">
                Digital Tithe & Offering Receipt Slip
              </h2>
            </div>
            <p className="text-xs text-slate-600 mb-6">
              After sending your tithe or offering via Mobile Money or Bank Transfer, submit this
              slip so the Church Treasurer can allocate your funds accurately and send your receipt.
            </p>

            {stewardSuccess ? (
              <div className="p-6 rounded-2xl bg-sda-mint border border-sky-200 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-sda-green-dark mx-auto" />
                <h3 className="font-serif text-xl font-bold text-sda-green-dark">
                  Stewardship Slip Received
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Thank you for your faithfulness. Your Tithe & Offering details have been
                  recorded for the Church Treasury team.
                </p>
                <button
                  onClick={() => setStewardSuccess(false)}
                  className="px-4 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold cursor-pointer"
                >
                  Submit Another Slip
                </button>
              </div>
            ) : (
              <form onSubmit={handleStewardshipSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name (for Official Receipt) *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Mwamba Chanda"
                      value={stewardName}
                      onChange={(e) => setStewardName(e.target.value)}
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
                      value={stewardPhone}
                      onChange={(e) => setStewardPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Stewardship Category *
                    </label>
                    <select
                      value={stewardCategory}
                      onChange={(e) => setStewardCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      <option value="Tithe (10%)">Tithe (10%)</option>
                      <option value="Combined / Local Church Offering">
                        Combined / Local Church Offering
                      </option>
                      <option value="Sabbath School / Mission Offering">
                        Sabbath School / Mission Offering
                      </option>
                      <option value="Camp Meeting Offering">Camp Meeting Offering</option>
                      <option value="Tithe + Offering Split">Tithe + Offering Split</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Amount (ZMW) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      placeholder="e.g. 500"
                      value={stewardAmount}
                      onChange={(e) => setStewardAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Payment Method
                    </label>
                    <select
                      value={stewardMethod}
                      onChange={(e) => setStewardMethod(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      <option value="Airtel Money / MTN MoMo">Airtel Money / MTN MoMo</option>
                      <option value="Bank Transfer / EFT">Bank Transfer / EFT</option>
                      <option value="Cash Envelope (Sabbath)">Cash Envelope (Sabbath)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Transaction ID / Reference
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MP261213.1420..."
                      value={stewardRef}
                      onChange={(e) => setStewardRef(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Breakdown or Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. K400 Tithe, K100 Local Church Budget"
                    value={stewardNotes}
                    onChange={(e) => setStewardNotes(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingSteward}
                  className="w-full py-3 rounded-xl bg-sda-green-dark hover:bg-sda-green text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {submittingSteward ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Receipt className="w-4 h-4" />
                  )}
                  Submit Tithe & Offering Slip
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: DONATIONS & PLEDGES */}
      {activeSection === 'donations' && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Active Projects + Donations QR Code */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl border border-sky-200 bg-white shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-sda-green-dark">
                <Building2 className="w-5 h-5 text-sda-gold" />
                <h2 className="font-serif text-xl font-bold">Church Projects & Ministries</h2>
              </div>
              <ul className="space-y-2.5 text-xs text-slate-600">
                <li className="p-3 rounded-xl bg-sda-mint">
                  <strong className="text-sda-green-dark block">
                    Church Building & Sanctuary Maintenance
                  </strong>
                  Facility upgrades, audio-visual evangelism equipment, and sanctuary seating.
                </li>
                <li className="p-3 rounded-xl bg-sda-mint">
                  <strong className="text-sda-green-dark block">
                    Dorcas & Community Welfare Fund
                  </strong>
                  Food relief, hospital visitation support, and benevolence for vulnerable families.
                </li>
                <li className="p-3 rounded-xl bg-sda-mint">
                  <strong className="text-sda-green-dark block">
                    Youth, Pathfinders & Evangelism
                  </strong>
                  Camporee sponsorships, literature evangelism, and city-wide crusade outreach.
                </li>
              </ul>
            </div>

            <div className="p-6 rounded-2xl border-2 border-sda-gold/40 bg-sda-mint/60 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sda-green-dark">
                <QrCode className="w-4 h-4 text-sda-gold" /> Scan for Donations & Pledges
              </div>
              <div className="bg-white p-3 rounded-2xl inline-block shadow-xs border border-sky-100">
                <img
                  src={donationsQrUrl}
                  alt="Scan QR code for Donations and Pledges"
                  className="w-44 h-44 mx-auto"
                />
              </div>
              <p className="text-xs text-slate-600 max-w-xs mx-auto">
                Scan to record a project donation or register a pledge commitment from your phone.
              </p>
              <a
                href={donationsQrUrl}
                target="_blank"
                rel="noreferrer"
                download="ndola-central-donations-qr.png"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold"
              >
                <Download className="w-3.5 h-3.5" /> Open / Print QR Code
              </a>
            </div>
          </div>

          {/* Right Column: Donation or Pledge Commitment Form */}
          <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex items-center gap-2.5 mb-2">
              <HeartHandshake className="w-5 h-5 text-sda-gold" />
              <h2 className="font-serif text-2xl font-bold text-sda-green-dark">
                Make a Donation or Register a Pledge
              </h2>
            </div>
            <p className="text-xs text-slate-600 mb-6">
              Record a completed special donation or log a pledge commitment toward a church
              project so our Development & Treasury teams can follow up with you.
            </p>

            {donorSuccess ? (
              <div className="p-6 rounded-2xl bg-sda-mint border border-sky-200 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-sda-green-dark mx-auto" />
                <h3 className="font-serif text-xl font-bold text-sda-green-dark">
                  Thank You for Your Generosity
                </h3>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  Your donation or pledge commitment has been registered with the Ndola Central SDA
                  Treasury & Development Committee.
                </p>
                <button
                  onClick={() => setDonorSuccess(false)}
                  className="px-4 py-2 rounded-xl bg-sda-green-dark text-white text-xs font-bold cursor-pointer"
                >
                  Record Another Donation / Pledge
                </button>
              </div>
            ) : (
              <form onSubmit={handleDonationSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name / Family Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. The Banda Family"
                      value={donorName}
                      onChange={(e) => setDonorName(e.target.value)}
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
                      value={donorPhone}
                      onChange={(e) => setDonorPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Contribution Type *
                    </label>
                    <select
                      value={donorType}
                      onChange={(e) =>
                        setDonorType(
                          e.target.value as 'One-Time Donation' | 'Monthly / Quarterly Pledge'
                        )
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      <option value="One-Time Donation">One-Time Donation (Already Paid)</option>
                      <option value="Monthly / Quarterly Pledge">
                        Pledge Commitment (To Be Fulfilled)
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Project / Ministry *
                    </label>
                    <select
                      value={projectCategory}
                      onChange={(e) => setProjectCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      <option value="Church Building & Development">
                        Church Building & Development
                      </option>
                      <option value="Dorcas & Community Welfare">Dorcas & Community Welfare</option>
                      <option value="Youth & Pathfinder Ministry">Youth & Pathfinder Ministry</option>
                      <option value="Evangelism & Media Equipment">
                        Evangelism & Media Equipment
                      </option>
                      <option value="General Church Donation">General Church Donation</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Amount / Pledge Total (ZMW) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      placeholder="e.g. 1000"
                      value={donorAmount}
                      onChange={(e) => setDonorAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Payment Method / Schedule
                    </label>
                    <select
                      value={donorMethod}
                      onChange={(e) => setDonorMethod(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      <option value="Airtel Money / MTN MoMo">Airtel Money / MTN MoMo</option>
                      <option value="Bank Transfer / EFT">Bank Transfer / EFT</option>
                      <option value="Pledge — Monthly Installments">
                        Pledge — Monthly Installments
                      </option>
                      <option value="Pledge — Single Target Date">
                        Pledge — Single Target Date
                      </option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Transaction ID (If Paid)
                    </label>
                    <input
                      type="text"
                      placeholder="Optional for pledges"
                      value={donorRef}
                      onChange={(e) => setDonorRef(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Target Date / Notes
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Fulfilling by end of Q1"
                      value={donorNotes}
                      onChange={(e) => setDonorNotes(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingDonor}
                  className="w-full py-3 rounded-xl bg-sda-green-dark hover:bg-sda-green text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {submittingDonor ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <HeartHandshake className="w-4 h-4" />
                  )}
                  Submit Donation / Pledge
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}