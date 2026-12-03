import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext.jsx';
import { useScrollLock } from '../utils/useScrollLock.js';
import UserAvatar from '../components/UserAvatar.jsx';
import ComboSelect from '../components/ComboSelect.jsx';
import {
  Building2,
  Search,
  Star,
  ThumbsUp,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  MapPin,
  Briefcase,
  ShieldCheck,
  EyeOff,
  Edit3,
  Trash2,
  ArrowLeft,
  Sparkles,
  Lock,
  TrendingUp,
  MessageSquareHeart,
  ThumbsDown,
  Lightbulb,
  Banknote
} from 'lucide-react';

const COMPANY_SECTORS = [
  'All',
  'Composite Mill',
  'Spinning Mill',
  'Dyeing & Finishing',
  'Garments / Apparel',
  'Buying House',
  'Chemical / Machinery',
  'IT / Corporate'
];

const EMPLOYMENT_STATUSES = [
  'Current Employee',
  'Former Employee',
  'Intern'
];

const RATING_CRITERIA = [
  { key: 'overall', labelEn: 'Overall Rating', labelBn: 'সামগ্রিক রেটিং' },
  { key: 'workCulture', labelEn: 'Work Culture & Environment', labelBn: 'কাজের পরিবেশ ও সংস্কৃতি' },
  { key: 'salaryBenefits', labelEn: 'Salary & Benefits', labelBn: 'বেতন ও সুযোগ-সুবিধা' },
  { key: 'learningGrowth', labelEn: 'Learning & Career Growth', labelBn: 'শেখা ও ক্যারিয়ার গ্রোথ' },
  { key: 'workLifeBalance', labelEn: 'Work-Life Balance', labelBn: 'ওয়ার্ক-লাইফ ব্যালেন্স' }
];

const isGraduateBatch = (batchStr = '') => {
  const b = String(batchStr || '').toLowerCase();
  return (
    b.includes('1st') ||
    b.includes('2nd') ||
    b.includes('3rd') ||
    b.includes('১ম') ||
    b.includes('২য়') ||
    b.includes('২য়') ||
    b.includes('৩য়') ||
    b.includes('৩য়')
  );
};

async function computeOwnerHash(email) {
  const clean = String(email || '').toLowerCase().trim();
  if (!clean || typeof window === 'undefined' || !window.crypto?.subtle) return '';
  try {
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(clean));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 24);
  } catch {
    return '';
  }
}

function StarRatingInput({ value, onChange, size = 'w-5 h-5' }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = (hover || value) >= star;
        return (
          <button
            key={star}
            type="button"
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange(star)}
            className="cursor-pointer transition-transform hover:scale-110 focus:outline-none"
          >
            <Star
              className={`${size} ${
                active
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-stone-300 dark:text-stone-600'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

function StarDisplay({ rating = 0, size = 'w-3.5 h-3.5' }) {
  const rounded = Math.round(Number(rating) || 0);
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size} ${
            rounded >= star
              ? 'fill-amber-400 text-amber-400'
              : 'text-stone-300 dark:text-stone-700'
          }`}
        />
      ))}
    </div>
  );
}

export default function CompanyReviews() {
  const {
    companyReviews = [],
    addCompanyReview,
    deleteCompanyReview,
    toggleReviewHelpful,
    user,
    students = [],
    alumni = [],
    mySubmission,
    lang = 'en',
    isAdminEmail
  } = useApp();

  const isBn = lang === 'bn';
  const userEmailLower = (user?.email || '').toLowerCase().trim();
  const isLoggedIn = Boolean(user && user.role && user.role !== 'guest' && userEmailLower);
  const isAuthorizedAdmin = Boolean(user?.role === 'admin' && isAdminEmail?.(user?.email));

  const matchedStudent = useMemo(() => {
    if (!userEmailLower && !user?.regNo) return null;
    return students.find(s =>
      (userEmailLower && s.email?.toLowerCase().trim() === userEmailLower) ||
      (user?.regNo && s.regNo?.toLowerCase().trim() === user.regNo.toLowerCase().trim())
    ) || null;
  }, [students, userEmailLower, user?.regNo]);

  const matchedAlumni = useMemo(() => {
    if (!userEmailLower) return null;
    return alumni.find(a => a.email?.toLowerCase().trim() === userEmailLower && a.isVerified !== false) || null;
  }, [alumni, userEmailLower]);

  const userBatch = mySubmission?.batch || matchedStudent?.batch || matchedAlumni?.batch || user?.batch || '';
  const isCurrentUserGraduate = Boolean(
    matchedStudent?.studentType === 'graduate' ||
    mySubmission?.studentType === 'graduate' ||
    isGraduateBatch(userBatch) ||
    (matchedAlumni && isGraduateBatch(matchedAlumni.batch || userBatch))
  );

  const [myOwnerHash, setMyOwnerHash] = useState('');
  useEffect(() => {
    computeOwnerHash(userEmailLower).then(setMyOwnerHash);
  }, [userEmailLower]);

  const [searchQuery, setSearchQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [selectedCompanySlug, setSelectedCompanySlug] = useState(null);
  const [writeModalOpen, setWriteModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState(null);
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useScrollLock(Boolean(writeModalOpen));

  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast(prev => (prev?.id === id ? null : prev));
    }, 3800);
  };

  // Group reviews by companySlug
  const groupedCompanies = useMemo(() => {
    const map = new Map();
    companyReviews.forEach(rev => {
      const slug = (rev.companySlug || rev.companyName || '').toLowerCase().replace(/\s+/g, ' ').trim();
      if (!slug) return;
      if (!map.has(slug)) {
        map.set(slug, {
          slug,
          companyName: rev.companyName,
          companyType: rev.companyType || 'Composite Mill',
          location: rev.location || '',
          reviews: []
        });
      }
      const group = map.get(slug);
      group.reviews.push(rev);
      if (!group.location && rev.location) group.location = rev.location;
    });

    return Array.from(map.values()).map(group => {
      const count = group.reviews.length;
      const sum = (key) => group.reviews.reduce((acc, r) => acc + (Number(r.ratings?.[key]) || 0), 0);
      const avgOverall = count ? +(sum('overall') / count).toFixed(1) : 0;
      const avgCulture = count ? +(sum('workCulture') / count).toFixed(1) : 0;
      const avgSalary = count ? +(sum('salaryBenefits') / count).toFixed(1) : 0;
      const avgLearning = count ? +(sum('learningGrowth') / count).toFixed(1) : 0;
      const avgBalance = count ? +(sum('workLifeBalance') / count).toFixed(1) : 0;
      const recommendCount = group.reviews.filter(r => r.wouldRecommend !== false).length;
      const recommendPct = count ? Math.round((recommendCount / count) * 100) : 0;

      return {
        ...group,
        count,
        avgOverall,
        criteriaAvg: {
          overall: avgOverall,
          workCulture: avgCulture,
          salaryBenefits: avgSalary,
          learningGrowth: avgLearning,
          workLifeBalance: avgBalance
        },
        recommendPct
      };
    }).sort((a, b) => b.count - a.count || b.avgOverall - a.avgOverall);
  }, [companyReviews]);

  const existingCompanyNames = useMemo(
    () => Array.from(new Set(groupedCompanies.map(c => c.companyName))).sort(),
    [groupedCompanies]
  );

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return groupedCompanies.filter(c => {
      if (sectorFilter !== 'All' && c.companyType !== sectorFilter) return false;
      if (q) {
        const hay = `${c.companyName} ${c.location} ${c.companyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [groupedCompanies, searchQuery, sectorFilter]);

  const activeCompany = useMemo(
    () => groupedCompanies.find(c => c.slug === selectedCompanySlug) || null,
    [groupedCompanies, selectedCompanySlug]
  );

  // Review Form State
  const emptyForm = {
    companyName: '',
    companyType: 'Composite Mill',
    location: '',
    reviewerRole: '',
    reviewerDept: '',
    employmentStatus: 'Current Employee',
    ratings: {
      overall: 5,
      workCulture: 4,
      salaryBenefits: 4,
      learningGrowth: 4,
      workLifeBalance: 4
    },
    pros: '',
    cons: '',
    adviceForJuniors: '',
    fresherSalaryRange: '',
    wouldRecommend: true,
    isAnonymous: false,
    showBatchWhenAnonymous: true
  };

  const [form, setForm] = useState(emptyForm);

  const openWriteModal = (prefillCompany = null, reviewToEdit = null) => {
    if (!isLoggedIn) {
      showToast(isBn ? 'রিভিউ লিখতে প্রথমে লগইন করুন' : 'Please sign in first to write a review', 'error');
      return;
    }
    if (reviewToEdit) {
      setEditingReview(reviewToEdit);
      setForm({
        companyName: reviewToEdit.companyName || '',
        companyType: reviewToEdit.companyType || 'Composite Mill',
        location: reviewToEdit.location || '',
        reviewerRole: reviewToEdit.reviewerRole || '',
        reviewerDept: reviewToEdit.reviewerDept || '',
        employmentStatus: reviewToEdit.employmentStatus || 'Current Employee',
        ratings: {
          overall: reviewToEdit.ratings?.overall || 5,
          workCulture: reviewToEdit.ratings?.workCulture || 4,
          salaryBenefits: reviewToEdit.ratings?.salaryBenefits || 4,
          learningGrowth: reviewToEdit.ratings?.learningGrowth || 4,
          workLifeBalance: reviewToEdit.ratings?.workLifeBalance || 4
        },
        pros: reviewToEdit.pros || '',
        cons: reviewToEdit.cons || '',
        adviceForJuniors: reviewToEdit.adviceForJuniors || '',
        fresherSalaryRange: reviewToEdit.fresherSalaryRange || '',
        wouldRecommend: reviewToEdit.wouldRecommend !== false,
        isAnonymous: Boolean(reviewToEdit.isAnonymous),
        showBatchWhenAnonymous: reviewToEdit.showBatchWhenAnonymous !== false
      });
    } else {
      setEditingReview(null);
      setForm({
        ...emptyForm,
        companyName: prefillCompany?.companyName || '',
        companyType: prefillCompany?.companyType || 'Composite Mill',
        location: prefillCompany?.location || ''
      });
    }
    setWriteModalOpen(true);
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!isLoggedIn) return;
    if (!form.companyName.trim() || !form.pros.trim() || !form.cons.trim()) {
      showToast(isBn ? 'কোম্পানির নাম, ভালো দিক ও খারাপ দিক লিখুন' : 'Please fill in Company Name, Good Things, and Challenges', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const saved = await addCompanyReview({
        ...(editingReview ? { id: editingReview.id, createdAt: editingReview.createdAt } : {}),
        ...form,
        userId: user?.id || '',
        userEmail: userEmailLower,
        authorName: user?.name || 'RTEC Member',
        authorBatch: userBatch,
        authorStatus: isCurrentUserGraduate ? 'alumni' : 'student',
        authorAvatar: user?.avatar || '',
        isVerified: true
      });
      setWriteModalOpen(false);
      setSelectedCompanySlug(saved.companySlug || form.companyName.toLowerCase().replace(/\s+/g, ' ').trim());
      showToast(
        editingReview
          ? (isBn ? 'আপনার রিভিউ আপডেট হয়েছে!' : 'Your review has been updated!')
          : (isBn ? 'আপনার মূল্যবান রিভিউ প্রকাশিত হয়েছে!' : 'Your review has been published!')
      );
    } catch (err) {
      showToast(err.message || (isBn ? 'রিভিউ সাবমিট ব্যর্থ হয়েছে' : 'Failed to submit review'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (rev) => {
    try {
      await deleteCompanyReview(rev.id);
      showToast(isBn ? 'রিভিউ মুছে ফেলা হয়েছে।' : 'Review deleted.');
    } catch {
      showToast(isBn ? 'মুছে ফেলতে সমস্যা হয়েছে' : 'Failed to delete review', 'error');
    }
  };

  const isReviewOwner = (rev) => {
    if (!isLoggedIn) return false;
    if (rev.userEmail && rev.userEmail.toLowerCase().trim() === userEmailLower) return true;
    if (myOwnerHash && rev.ownerHash && rev.ownerHash === myOwnerHash) return true;
    return false;
  };

  return (
    <div className="min-h-screen py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`fixed top-20 right-4 z-[90] px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2.5 text-xs sm:text-sm font-sans font-semibold max-w-sm ${
              toast.type === 'error'
                ? 'bg-red-50 dark:bg-[#2A1515] border-red-300 dark:border-red-800 text-red-700 dark:text-red-300'
                : 'bg-emerald-50 dark:bg-[#14261E] border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
            }`}
          >
            {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Header */}
      <div className="plaque-elevated rounded-2xl p-6 sm:p-8 border border-[#C5A880]/30 shadow-xl mb-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1E3A2F]/15 text-[#1E3A2F] dark:text-emerald-300 border border-[#1E3A2F]/25 dark:border-emerald-500/30 text-[11px] font-mono-tech uppercase tracking-wider font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isBn ? 'ইন্ডাস্ট্রি ওয়ার্কপ্লেস ইনসাইটস' : 'Factory & Workplace Insights'}</span>
            </div>
            <h1 className="font-serif-regal font-bold text-2xl sm:text-4xl text-[#0C0A09] dark:text-[#FDFBF7]">
              {isBn ? 'Factory & Company Review Hub' : 'Factory & Company Review Hub'}
            </h1>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A89884] font-sans leading-relaxed">
              {isBn
                ? 'সিনিয়র RTEC অ্যালামনাইদের বাস্তব অভিজ্ঞতা থেকে বিভিন্ন টেক্সটাইল মিল, ফ্যাক্টরি ও বায়িং হাউজের কাজের পরিবেশ, বেতন ও গ্রোথ সম্পর্কে জানুন।'
                : 'Honest, verified workplace reviews from RTEC alumni on textile mills, composite factories, and buying houses—helping juniors make informed career choices.'}
            </p>
          </div>

          <div className="shrink-0">
            {isLoggedIn ? (
              <button
                type="button"
                onClick={() => openWriteModal(activeCompany)}
                className="btn-agency px-5 py-3 rounded-xl text-xs sm:text-sm font-sans font-bold flex items-center gap-2 cursor-pointer shadow-lg"
              >
                <Plus className="w-4 h-4" />
                <span>{isBn ? 'রিভিউ লিখুন' : 'Write a Review'}</span>
              </button>
            ) : (
              <Link
                to="/auth"
                className="btn-agency px-5 py-3 rounded-xl text-xs sm:text-sm font-sans font-bold flex items-center gap-2 shadow-lg"
              >
                <Lock className="w-4 h-4" />
                <span>{isBn ? 'রিভিউ লিখতে লগইন করুন' : 'Sign In to Review'}</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Detailed Selected Company View OR Company Directory View */}
      {activeCompany ? (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setSelectedCompanySlug(null)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-[#181715] border border-[#C5A880]/30 text-xs font-bold hover:border-[#C5A880] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{isBn ? 'সব কোম্পানির তালিকায় ফিরুন' : 'Back to All Companies'}</span>
          </button>

          {/* Company Summary Banner */}
          <div className="plaque-elevated rounded-2xl p-6 sm:p-8 border border-[#C5A880]/30 shadow-lg space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#C5A880]/15 pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-[#C5A880]/20 text-[#854D0E] dark:text-[#DFCA9E]">
                    {activeCompany.companyType}
                  </span>
                  {activeCompany.location && (
                    <span className="flex items-center gap-1 text-xs text-[#57534E] dark:text-[#A89884]">
                      <MapPin className="w-3.5 h-3.5 text-[#BD452F]" />
                      {activeCompany.location}
                    </span>
                  )}
                </div>
                <h2 className="font-serif-regal font-bold text-2xl sm:text-3xl text-[#0C0A09] dark:text-[#FDFBF7]">
                  {activeCompany.companyName}
                </h2>
              </div>

              <div className="flex items-center gap-5">
                <div className="text-center px-4 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25">
                  <div className="text-2xl font-bold font-mono-tech text-amber-600 dark:text-amber-400 flex items-center justify-center gap-1">
                    <span>{activeCompany.avgOverall}</span>
                    <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                  </div>
                  <p className="text-[10px] font-mono-tech text-[#57534E] dark:text-[#A89884]">
                    {activeCompany.count} {isBn ? 'টি রিভিউ' : `Review${activeCompany.count === 1 ? '' : 's'}`}
                  </p>
                </div>

                <div className="text-center px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                  <div className="text-2xl font-bold font-mono-tech text-emerald-600 dark:text-emerald-400">
                    {activeCompany.recommendPct}%
                  </div>
                  <p className="text-[10px] font-mono-tech text-[#57534E] dark:text-[#A89884]">
                    {isBn ? 'সুপারিশ করেন' : 'Would Recommend'}
                  </p>
                </div>
              </div>
            </div>

            {/* 5 Criteria Breakdown */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {RATING_CRITERIA.map(c => (
                <div key={c.key} className="p-3 rounded-xl bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/20">
                  <p className="text-[11px] text-[#57534E] dark:text-[#A89884] truncate">
                    {isBn ? c.labelBn : c.labelEn}
                  </p>
                  <div className="flex items-center justify-between mt-1.5">
                    <StarDisplay rating={activeCompany.criteriaAvg[c.key]} />
                    <span className="text-xs font-mono-tech font-bold text-[#0C0A09] dark:text-[#FDFBF7]">
                      {activeCompany.criteriaAvg[c.key]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Individual Reviews List */}
          <div className="space-y-4">
            {activeCompany.reviews.map(rev => {
              const canManage = isReviewOwner(rev) || isAuthorizedAdmin;
              const hasVoted = myOwnerHash && Array.isArray(rev.helpfulVotes) && rev.helpfulVotes.includes(myOwnerHash);

              return (
                <motion.div
                  key={rev.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="plaque-elevated rounded-2xl p-5 sm:p-6 border border-[#C5A880]/25 space-y-4"
                >
                  {/* Top Meta Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#C5A880]/15">
                    <div className="flex items-center gap-3">
                      {rev.isAnonymous ? (
                        <div className="w-10 h-10 rounded-full bg-stone-200 dark:bg-stone-800 flex items-center justify-center border border-[#C5A880]/30 shrink-0">
                          <EyeOff className="w-4 h-4 text-[#8C734B]" />
                        </div>
                      ) : (
                        <UserAvatar
                          src={rev.authorAvatar}
                          name={rev.authorName}
                          size="w-10 h-10"
                          className="border border-[#C5A880]/30 shrink-0"
                        />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          {(() => {
                            const isAlumniReviewer = rev.authorStatus
                              ? rev.authorStatus === 'alumni'
                              : isGraduateBatch(rev.authorBatch || '');
                            const anonName = isAlumniReviewer
                              ? (isBn ? 'Verified RTEC Alumni (গোপন)' : 'Verified RTEC Alumni (Anonymous)')
                              : (isBn ? 'Verified RTEC Student (গোপন)' : 'Verified RTEC Student (Anonymous)');
                            const badgeText = rev.isAnonymous
                              ? (isAlumniReviewer ? 'Verified Alumni • Anonymous' : 'Verified Student • Anonymous')
                              : (isAlumniReviewer ? 'Verified Alumni' : 'Verified Student');
                            return (
                              <>
                                <span className="font-bold text-sm text-[#0C0A09] dark:text-[#FDFBF7]">
                                  {rev.isAnonymous ? anonName : rev.authorName}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                  <ShieldCheck className="w-3 h-3" />
                                  {badgeText}
                                </span>
                              </>
                            );
                          })()}
                        </div>
                        <p className="text-xs text-[#57534E] dark:text-[#A89884] mt-0.5">
                          {[rev.reviewerRole, rev.reviewerDept, rev.employmentStatus, rev.authorBatch].filter(Boolean).join(' • ')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25">
                        <StarDisplay rating={rev.ratings?.overall} />
                        <span className="text-xs font-mono-tech font-bold text-amber-700 dark:text-amber-300">
                          {rev.ratings?.overall}.0
                        </span>
                      </div>
                      {canManage && (
                        <div className="flex items-center gap-1">
                          {isReviewOwner(rev) && (
                            <button
                              type="button"
                              onClick={() => openWriteModal(null, rev)}
                              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 text-[#854D0E] dark:text-[#DFCA9E] cursor-pointer"
                              title="Edit Review"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev)}
                            className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-600 dark:text-red-400 cursor-pointer"
                            title="Delete Review"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Good Things (Top) & Challenges (Bottom) */}
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-emerald-500/8 border border-emerald-500/25 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{isBn ? 'ভালো দিক' : 'Good Things'}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#1C1917] dark:text-[#EDE8DF] leading-relaxed whitespace-pre-line">
                        {rev.pros}
                      </p>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-500/8 border border-amber-500/25 space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>{isBn ? 'খারাপ / কঠিন দিক' : 'Bad Things / Challenges'}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#1C1917] dark:text-[#EDE8DF] leading-relaxed whitespace-pre-line">
                        {rev.cons}
                      </p>
                    </div>
                  </div>

                  {/* Junior Advice & Fresher Salary */}
                  {(rev.adviceForJuniors || rev.fresherSalaryRange) && (
                    <div className="p-3.5 rounded-xl bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/25 space-y-2">
                      {rev.adviceForJuniors && (
                        <div className="flex items-start gap-2 text-xs text-[#1C1917] dark:text-[#EDE8DF]">
                          <Lightbulb className="w-4 h-4 text-[#BD452F] shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-[#BD452F] dark:text-[#DE644E]">
                              {isBn ? 'জুনিয়রদের জন্য পরামর্শ: ' : 'Advice for Juniors: '}
                            </span>
                            <span>{rev.adviceForJuniors}</span>
                          </div>
                        </div>
                      )}
                      {rev.fresherSalaryRange && (
                        <div className="flex items-center gap-2 text-xs text-[#57534E] dark:text-[#A89884]">
                          <Banknote className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>
                            <strong>{isBn ? 'ফ্রেশার স্যালারি রেঞ্জ: ' : 'Fresher Salary Range: '}</strong>
                            {rev.fresherSalaryRange}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Footer: Recommend Badge & Helpful Button */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className={`px-2.5 py-1 rounded-full font-bold text-[11px] ${
                        rev.wouldRecommend !== false
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-500/15 text-red-700 dark:text-red-300'
                      }`}>
                        {rev.wouldRecommend !== false
                          ? (isBn ? '✓ জুনিয়রদের জন্য সুপারিশকৃত' : '✓ Recommends to Juniors')
                          : (isBn ? '✕ সুপারিশকৃত নয়' : '✕ Does Not Recommend')}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleReviewHelpful(rev.id)}
                      className={`px-3.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${
                        hasVoted
                          ? 'bg-[#BD452F]/15 border-[#BD452F]/40 text-[#BD452F] dark:text-[#DE644E]'
                          : 'bg-[#FAF9F6] dark:bg-[#141311] border-[#C5A880]/30 text-[#57534E] dark:text-[#A89884] hover:border-[#C5A880]'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{isBn ? 'উপকারী' : 'Helpful'} ({rev.helpfulCount || 0})</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* Search & Sector Filter */}
          <div className="plaque-elevated rounded-2xl p-4 sm:p-6 border border-[#C5A880]/25 shadow-md mb-8 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8C734B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isBn
                    ? 'কোম্পানি বা ফ্যাক্টরির নাম অথবা লোকেশন (Gazipur, Savar, Dhaka) দিয়ে খুঁজুন...'
                    : 'Search by company/factory name or location (Gazipur, Savar, Dhaka)...'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#141311] border border-[#C5A880]/30 text-sm text-[#1C1917] dark:text-[#FDFBF7] focus:outline-none focus:border-[#BD452F]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {COMPANY_SECTORS.map(sec => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSectorFilter(sec)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                    sectorFilter === sec
                      ? 'bg-[#BD452F] text-white border-[#BD452F] font-bold'
                      : 'bg-[#FAF9F6] dark:bg-[#141311] text-[#57534E] dark:text-[#A89884] border-[#C5A880]/25 hover:border-[#C5A880]'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>

          {/* Company Summary Cards Grid */}
          {filteredCompanies.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCompanies.map(comp => (
                <motion.div
                  key={comp.slug}
                  layout
                  whileHover={{ y: -3 }}
                  onClick={() => setSelectedCompanySlug(comp.slug)}
                  className="plaque-elevated rounded-2xl p-5 border border-[#C5A880]/25 hover:border-[#C5A880]/60 transition cursor-pointer flex flex-col justify-between gap-4 shadow-sm"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono-tech font-bold bg-[#C5A880]/15 text-[#854D0E] dark:text-[#DFCA9E] border border-[#C5A880]/30">
                        {comp.companyType}
                      </span>
                      <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-xs font-mono-tech font-bold">
                        <span>{comp.avgOverall}</span>
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      </div>
                    </div>

                    <div>
                      <h3 className="font-serif-regal font-bold text-lg text-[#0C0A09] dark:text-[#FDFBF7]">
                        {comp.companyName}
                      </h3>
                      {comp.location && (
                        <p className="text-xs text-[#57534E] dark:text-[#A89884] flex items-center gap-1 mt-1">
                          <MapPin className="w-3.5 h-3.5 text-[#BD452F]" />
                          {comp.location}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#C5A880]/15 flex items-center justify-between text-xs font-mono-tech">
                    <span className="text-[#57534E] dark:text-[#A89884]">
                      {comp.count} {isBn ? 'টি রিভিউ' : `Review${comp.count === 1 ? '' : 's'}`}
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {comp.recommendPct}% {isBn ? 'সুপারিশ' : 'Recommend'}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="plaque-elevated rounded-2xl p-10 text-center border border-[#C5A880]/25 space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-[#C5A880]/15 text-[#854D0E] dark:text-[#DFCA9E] flex items-center justify-center">
                <Building2 className="w-7 h-7" />
              </div>
              <h3 className="font-serif-regal font-bold text-lg text-[#0C0A09] dark:text-[#FDFBF7]">
                {isBn ? 'কোনো কোম্পানির রিভিউ পাওয়া যায়নি' : 'No Company Reviews Found'}
              </h3>
              <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#A89884] max-w-md mx-auto">
                {companyReviews.length === 0
                  ? (isBn
                    ? 'এখনো কোনো ফ্যাক্টরি বা কোম্পানির রিভিউ দেওয়া হয়নি। আপনার কর্মক্ষেত্রের অভিজ্ঞতা শেয়ার করে জুনিয়রদের সাহায্য করুন!'
                    : 'No factory or company reviews yet. Be the first RTEC alumni to share your workplace experience!')
                  : (isBn ? 'অন্য নাম বা ক্যাটাগরি দিয়ে আবার চেষ্টা করুন।' : 'Try searching with a different company name or sector filter.')}
              </p>
              {isLoggedIn && (
                <button
                  type="button"
                  onClick={() => openWriteModal()}
                  className="btn-agency px-5 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isBn ? 'প্রথম রিভিউ লিখুন' : 'Write the First Review'}</span>
                </button>
              )}
            </div>
          )}
        </>
      )}

      {/* Write / Edit Review Modal */}
      {writeModalOpen && createPortal(
        <div className="fixed inset-0 z-[80] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#FAF9F6] dark:bg-[#181715] border border-[#C5A880]/35 rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#C5A880]/20 pb-3">
              <div>
                <h2 className="font-serif-regal font-bold text-lg sm:text-xl text-[#0C0A09] dark:text-[#FDFBF7]">
                  {editingReview ? (isBn ? 'রিভিউ এডিট করুন' : 'Edit Company Review') : (isBn ? 'ফ্যাক্টরি / কোম্পানি রিভিউ লিখুন' : 'Write a Factory / Company Review')}
                </h2>
                <p className="text-[11px] text-[#57534E] dark:text-[#A89884]">
                  {isBn ? 'সৎ অভিজ্ঞতা শেয়ার করুন — চাইলে পরিচয় গোপন রাখতে পারেন।' : 'Share honest workplace insights — you can post anonymously.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWriteModalOpen(false)}
                className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              {/* Company Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold mb-1">
                    {isBn ? 'কোম্পানি / ফ্যাক্টরির নাম *' : 'Company / Factory Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    list="rtec-company-suggestions"
                    value={form.companyName}
                    onChange={(e) => setForm(prev => ({ ...prev, companyName: e.target.value }))}
                    placeholder="e.g. DBL Group, Fakir Apparels, Square Textiles"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                  <datalist id="rtec-company-suggestions">
                    {existingCompanyNames.map(name => <option key={name} value={name} />)}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'কোম্পানির ধরন / সেক্টর' : 'Company Type / Sector'}</label>
                  <ComboSelect
                    value={form.companyType}
                    onChange={(val) => setForm(prev => ({ ...prev, companyType: val }))}
                    options={COMPANY_SECTORS.filter(s => s !== 'All')}
                    placeholder={isBn ? 'লিখুন বা তালিকা থেকে বেছে নিন' : 'Type or choose company type'}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'লোকেশন' : 'Location'}</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm(prev => ({ ...prev, location: e.target.value }))}
                    placeholder="e.g. Gazipur, Savar, Narayanganj, Dhaka"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'আপনার পদবি ও বিভাগ' : 'Your Role & Department'}</label>
                  <input
                    type="text"
                    value={form.reviewerRole}
                    onChange={(e) => setForm(prev => ({ ...prev, reviewerRole: e.target.value }))}
                    placeholder="e.g. Production Officer - Dyeing"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">{isBn ? 'এমপ্লয়মেন্ট স্ট্যাটাস' : 'Employment Status'}</label>
                  <select
                    value={form.employmentStatus}
                    onChange={(e) => setForm(prev => ({ ...prev, employmentStatus: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  >
                    {EMPLOYMENT_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </div>

              {/* 5 Criteria Star Ratings */}
              <div className="p-4 rounded-xl bg-white dark:bg-[#121110] border border-[#C5A880]/25 space-y-2.5">
                <p className="text-xs font-bold text-[#0C0A09] dark:text-[#FDFBF7]">
                  {isBn ? 'মাল্টি-ক্রাইটেরিয়া স্টার রেটিং (১ থেকে ৫)' : 'Multi-Criteria Star Ratings (1 to 5)'}
                </p>
                {RATING_CRITERIA.map(c => (
                  <div key={c.key} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#57534E] dark:text-[#A89884]">{isBn ? c.labelBn : c.labelEn}</span>
                    <StarRatingInput
                      value={form.ratings[c.key]}
                      onChange={(val) => setForm(prev => ({
                        ...prev,
                        ratings: { ...prev.ratings, [c.key]: val }
                      }))}
                    />
                  </div>
                ))}
              </div>

              {/* Good Things & Bad Things / Challenges */}
              <div>
                <label className="block text-xs font-bold mb-1 text-emerald-700 dark:text-emerald-400">
                  {isBn ? 'ভালো দিকগুলো *' : 'What is Good Here (Good Things) *'}
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.pros}
                  onChange={(e) => setForm(prev => ({ ...prev, pros: e.target.value }))}
                  placeholder={isBn ? 'ভালো বেতন, সাহায্যকারী সিনিয়র, ভালো পরিবেশ...' : 'Good salary, helpful seniors, friendly environment...'}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-amber-700 dark:text-amber-400">
                  {isBn ? 'খারাপ বা কঠিন দিকগুলো *' : 'What is Bad / Difficult Here (Challenges) *'}
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.cons}
                  onChange={(e) => setForm(prev => ({ ...prev, cons: e.target.value }))}
                  placeholder={isBn ? 'দীর্ঘ ডিউটি, যাতায়াত সমস্যা, কাজের চাপ...' : 'Long duty hours, far from city, high work pressure...'}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                />
              </div>

              {/* Advice & Fresher Salary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    {isBn ? 'জুনিয়রদের জন্য পরামর্শ / ইন্টারভিউ টিপস (ঐচ্ছিক)' : 'Advice for Juniors / Interview Tips (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={form.adviceForJuniors}
                    onChange={(e) => setForm(prev => ({ ...prev, adviceForJuniors: e.target.value }))}
                    placeholder={isBn ? 'ইন্টারভিউ বা প্রস্তুতির টিপস...' : 'Tips for freshers joining...'}
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1">
                    {isBn ? 'ফ্রেশার স্যালারি রেঞ্জ (ঐচ্ছিক)' : 'Fresher Salary Range (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={form.fresherSalaryRange}
                    onChange={(e) => setForm(prev => ({ ...prev, fresherSalaryRange: e.target.value }))}
                    placeholder="e.g. 22k - 28k BDT"
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#121110] border border-[#C5A880]/25 text-xs"
                  />
                </div>
              </div>

              {/* Toggles: Recommend & Anonymous */}
              <div className="p-4 rounded-xl bg-white dark:bg-[#121110] border border-[#C5A880]/25 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold">
                    {isBn ? 'RTEC জুনিয়রদের এই কোম্পানিতে জয়েন করার পরামর্শ দেবেন?' : 'Would you recommend this company to RTEC juniors?'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, wouldRecommend: true }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        form.wouldRecommend ? 'bg-emerald-600 text-white' : 'bg-black/5 dark:bg-white/5'
                      }`}
                    >
                      {isBn ? 'হ্যাঁ' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, wouldRecommend: false }))}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        !form.wouldRecommend ? 'bg-red-600 text-white' : 'bg-black/5 dark:bg-white/5'
                      }`}
                    >
                      {isBn ? 'না' : 'No'}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer pt-2 border-t border-[#C5A880]/15">
                  <input
                    type="checkbox"
                    checked={form.isAnonymous}
                    onChange={(e) => setForm(prev => ({ ...prev, isAnonymous: e.target.checked }))}
                    className="mt-0.5 accent-[#BD452F]"
                  />
                  <div className="text-xs">
                    <span className="font-bold flex items-center gap-1.5 text-[#0C0A09] dark:text-[#FDFBF7]">
                      <EyeOff className="w-3.5 h-3.5 text-[#BD452F]" />
                      {isBn ? 'পরিচয় গোপন রেখে পোস্ট করুন (Post Anonymously)' : 'Post Anonymously (Hide my name & photo)'}
                    </span>
                    <p className="text-[11px] text-[#57534E] dark:text-[#A89884]">
                      {isBn
                        ? 'এটি অন করলে পাবলিকভাবে আপনার নাম ও ছবি দেখাবে না, শুধু "Verified RTEC Alumni (Anonymous)" দেখাবে।'
                        : 'Your name and photo will be hidden publicly and shown as "Verified RTEC Alumni (Anonymous)".'}
                    </p>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setWriteModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#C5A880]/30 text-xs font-bold cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-agency px-5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {submitting
                    ? (isBn ? 'সাবমিট হচ্ছে...' : 'Submitting...')
                    : (editingReview ? (isBn ? 'আপডেট করুন' : 'Update Review') : (isBn ? 'রিভিউ সাবমিট করুন' : 'Submit Review'))}
                </button>
              </div>
            </form>
          </motion.div>
        </div>,
        document.body
      )}
    </div>
  );
}
