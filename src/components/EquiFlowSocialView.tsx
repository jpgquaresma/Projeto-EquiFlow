import React, { useState, useRef } from 'react';
import {
  Heart,
  MessageSquare,
  Share2,
  Sparkles,
  Star,
  ShieldCheck,
  Send,
  Plus,
  Filter,
  Image as ImageIcon,
  MapPin,
  X,
  CheckCircle2,
  Play,
  Volume2,
  VolumeX,
  Music,
  ChevronUp,
  ChevronDown,
  Film,
} from 'lucide-react';
import type {
  SocialPost,
  SocialReel,
  SocialPostCategory,
  CommunityReview,
  UserSession,
} from '../types/equiflow';

export type SocialSubTab = 'feed' | 'reels' | 'reviews';

interface EquiFlowSocialViewProps {
  userSession: UserSession;
  posts: SocialPost[];
  reels: SocialReel[];
  reviews: CommunityReview[];
  onAddPost: (post: {
    authorName: string;
    authorRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário';
    authorAvatar: string;
    authorBadge?: string;
    content: string;
    imageUrl?: string;
    videoUrl?: string;
    categoryTag: SocialPostCategory;
    horseName?: string;
    location?: string;
  }) => void;
  onLikePost: (postId: string) => void;
  onAddComment: (postId: string, text: string, authorName: string, authorRole: string) => void;
  onAddReel: (reel: {
    authorName: string;
    authorRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário';
    authorAvatar: string;
    authorBadge?: string;
    caption: string;
    videoUrl: string;
    posterUrl?: string;
    audioTrack?: string;
    horseName?: string;
    location?: string;
  }) => void;
  onLikeReel: (reelId: string) => void;
  onAddReelComment: (reelId: string, text: string, authorName: string, authorRole: string) => void;
  onAddReview: (review: {
    targetName: string;
    targetRole: 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador';
    targetAvatar: string;
    authorName: string;
    authorRole: string;
    rating: number;
    comment: string;
    serviceContext: string;
    verifiedBooking?: boolean;
  }) => void;
  currentSubTab?: SocialSubTab;
  onSelectSubTab?: (subTab: SocialSubTab) => void;
}

const POST_CATEGORIES: SocialPostCategory[] = [
  'Trabalho Realizado',
  'Cavalos & Estábulo',
  'Concurso & Pista',
  'Dica Veterinária',
  'Ferrageamento',
  'Geral',
];

const CATEGORIES: ('Todas' | SocialPostCategory)[] = [
  'Todas',
  ...POST_CATEGORIES,
];

const PRESET_POST_IMAGES = [
  { label: 'Trança & Grooming', url: 'https://images.unsplash.com/photo-1598974357801-cbca100e65d3?auto=format&fit=crop&w=800&q=80' },
  { label: 'Ferração & Cascos', url: 'https://images.unsplash.com/photo-1551884831-bbf3cdc6469e?auto=format&fit=crop&w=800&q=80' },
  { label: 'Pista de Salto', url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80' },
  { label: 'Cavalo no Estábulo', url: 'https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=800&q=80' },
];

const PRESET_REEL_VIDEOS = [
  {
    label: '📹 Vídeo Oficial EquiFlow',
    url: '/videos/equiflow-presentation.mp4',
    poster: 'https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=800&q=80',
    audio: 'Som Original • EquiFlow Official Anthem',
  },
  {
    label: '🏇 Percurso 1.40m Clear Round',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    poster: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=800&q=80',
    audio: 'Som de Pista • Vilamoura Equestrian Tour',
  },
  {
    label: '🎀 Tranças Rápidas de Concurso',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    poster: 'https://images.unsplash.com/photo-1598974357801-cbca100e65d3?auto=format&fit=crop&w=800&q=80',
    audio: 'Trending Acoustic • Horse Stable Vibes',
  },
];

export const EquiFlowSocialView: React.FC<EquiFlowSocialViewProps> = ({
  userSession,
  posts,
  reels,
  reviews,
  onAddPost,
  onLikePost,
  onAddComment,
  onAddReel,
  onLikeReel,
  onAddReelComment,
  onAddReview,
  currentSubTab,
  onSelectSubTab,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<SocialSubTab>('feed');
  const activeSubTab = currentSubTab !== undefined ? currentSubTab : internalSubTab;
  const setActiveSubTab = (tab: SocialSubTab) => {
    setInternalSubTab(tab);
    if (onSelectSubTab) onSelectSubTab(tab);
  };

  const [selectedCategory, setSelectedCategory] = useState<'Todas' | SocialPostCategory>('Todas');
  const [selectedReviewRole, setSelectedReviewRole] = useState<'Todas' | 'Tratador' | 'Ferrador' | 'Veterinário' | 'Cavaleiro'>('Todas');

  // ==========================================
  // REELS STATE
  // ==========================================
  const [activeReelIndex, setActiveReelIndex] = useState(0);
  const [isReelPlaying, setIsReelPlaying] = useState(true);
  const [isReelMuted, setIsReelMuted] = useState(false);
  const [showReelComments, setShowReelComments] = useState(false);
  const [showNewReelModal, setShowNewReelModal] = useState(false);
  const [reelCommentInput, setReelCommentInput] = useState('');
  const reelVideoRef = useRef<HTMLVideoElement>(null);

  // New Reel Modal Form State
  const [newReelCaption, setNewReelCaption] = useState('');
  const [newReelVideoUrl, setNewReelVideoUrl] = useState(PRESET_REEL_VIDEOS[0].url);
  const [newReelPosterUrl, setNewReelPosterUrl] = useState(PRESET_REEL_VIDEOS[0].poster);
  const [newReelAudioTrack, setNewReelAudioTrack] = useState(PRESET_REEL_VIDEOS[0].audio);
  const [newReelHorse, setNewReelHorse] = useState('');
  const [newReelLocation, setNewReelLocation] = useState('');
  const [newReelAuthorName, setNewReelAuthorName] = useState(
    userSession.role === 'admin'
      ? 'Dona da App (EquiFlow)'
      : userSession.role === 'tratador'
      ? 'Inês Magalhães'
      : userSession.role === 'cavaleiro'
      ? 'Rodrigo Almeida'
      : 'Cavaleiro / Membro'
  );
  const [newReelAuthorRole, setNewReelAuthorRole] = useState<'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário'>(
    userSession.role === 'tratador' ? 'Tratador' : 'Cavaleiro'
  );

  // ==========================================
  // FEED POST FORM STATE
  // ==========================================
  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostCategory, setNewPostCategory] = useState<SocialPostCategory>('Trabalho Realizado');
  const [newPostHorse, setNewPostHorse] = useState('');
  const [newPostLocation, setNewPostLocation] = useState('');
  const [newPostImageUrl, setNewPostImageUrl] = useState('');
  const [newPostAuthorName, setNewPostAuthorName] = useState(
    userSession.role === 'admin'
      ? 'Dona da App (EquiFlow)'
      : userSession.role === 'tratador'
      ? 'Inês Magalhães'
      : userSession.role === 'cavaleiro'
      ? 'Rodrigo Almeida'
      : 'Membro da Comunidade'
  );
  const [newPostAuthorRole, setNewPostAuthorRole] = useState<'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário'>(
    userSession.role === 'tratador' ? 'Tratador' : userSession.role === 'cavaleiro' ? 'Cavaleiro' : 'Proprietário'
  );

  // ==========================================
  // REVIEW FORM STATE
  // ==========================================
  const [showNewReviewModal, setShowNewReviewModal] = useState(false);
  const [reviewTargetName, setReviewTargetName] = useState('');
  const [reviewTargetRole, setReviewTargetRole] = useState<'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador'>('Tratador');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContext, setReviewContext] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewAuthorName, setReviewAuthorName] = useState(
    userSession.name || (userSession.role === 'cavaleiro' ? 'Rodrigo Almeida' : 'Quinta Equestre')
  );
  const [reviewAuthorRole, setReviewAuthorRole] = useState(
    userSession.role === 'cavaleiro' ? 'Cavaleiro' : 'Proprietário de Cavalos'
  );

  // Feed comment input state
  const [commentInputs, setCommentInputs] = useState<{ [postId: string]: string }>({});

  // Filtered lists
  const filteredPosts = posts.filter((p) => {
    if (selectedCategory === 'Todas') return true;
    return p.categoryTag === selectedCategory;
  });

  const filteredReviews = reviews.filter((r) => {
    if (selectedReviewRole === 'Todas') return true;
    return r.targetRole === selectedReviewRole;
  });

  const avgRating = reviews.length > 0
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : '5.0';

  const currentReel = reels[activeReelIndex] || reels[0];

  // Reel video controls
  const handleToggleReelPlay = () => {
    if (reelVideoRef.current) {
      if (isReelPlaying) {
        reelVideoRef.current.pause();
        setIsReelPlaying(false);
      } else {
        reelVideoRef.current.play();
        setIsReelPlaying(true);
      }
    }
  };

  const handleNextReel = () => {
    if (activeReelIndex < reels.length - 1) {
      setActiveReelIndex((prev) => prev + 1);
      setIsReelPlaying(true);
    } else {
      setActiveReelIndex(0); // loop to beginning
      setIsReelPlaying(true);
    }
  };

  const handlePrevReel = () => {
    if (activeReelIndex > 0) {
      setActiveReelIndex((prev) => prev - 1);
      setIsReelPlaying(true);
    } else {
      setActiveReelIndex(reels.length - 1);
      setIsReelPlaying(true);
    }
  };

  const handleSendReelComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reelCommentInput.trim() || !currentReel) return;

    const authorName =
      userSession.role === 'admin'
        ? 'Dona da App'
        : userSession.role === 'tratador'
        ? 'Inês Magalhães'
        : userSession.role === 'cavaleiro'
        ? 'Rodrigo Almeida'
        : 'Membro';

    const authorRole =
      userSession.role === 'tratador'
        ? 'Tratador'
        : userSession.role === 'cavaleiro'
        ? 'Cavaleiro'
        : 'Comunidade';

    onAddReelComment(currentReel.id, reelCommentInput.trim(), authorName, authorRole);
    setReelCommentInput('');
  };

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostContent.trim()) return;

    onAddPost({
      authorName: newPostAuthorName.trim() || 'Membro EquiFlow',
      authorRole: newPostAuthorRole,
      authorAvatar:
        newPostAuthorRole === 'Tratador'
          ? '/images/groom1.jpg'
          : newPostAuthorRole === 'Cavaleiro'
          ? 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80'
          : newPostAuthorRole === 'Ferrador'
          ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'
          : 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
      authorBadge:
        newPostAuthorRole === 'Tratador'
          ? 'Groom de Competição'
          : newPostAuthorRole === 'Cavaleiro'
          ? 'Cavaleiro Nacional & Internacional'
          : newPostAuthorRole === 'Ferrador'
          ? 'Mestre Ferrador Especialista'
          : 'Veterinário Certificado',
      content: newPostContent.trim(),
      imageUrl: newPostImageUrl.trim() || undefined,
      categoryTag: newPostCategory,
      horseName: newPostHorse.trim() || undefined,
      location: newPostLocation.trim() || undefined,
    });

    setNewPostContent('');
    setNewPostHorse('');
    setNewPostLocation('');
    setNewPostImageUrl('');
    setShowNewPostModal(false);
  };

  const handleCreateReel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReelCaption.trim() || !newReelVideoUrl.trim()) return;

    onAddReel({
      authorName: newReelAuthorName.trim() || 'Cavaleiro EquiFlow',
      authorRole: newReelAuthorRole,
      authorAvatar:
        newReelAuthorRole === 'Tratador'
          ? '/images/groom1.jpg'
          : 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      authorBadge:
        newReelAuthorRole === 'Tratador'
          ? 'Groom de Competição'
          : 'Cavaleiro de Concurso',
      caption: newReelCaption.trim(),
      videoUrl: newReelVideoUrl.trim(),
      posterUrl: newReelPosterUrl || 'https://images.unsplash.com/photo-1553284965-83fd3e82fa5a?auto=format&fit=crop&w=800&q=80',
      audioTrack: newReelAudioTrack.trim() || 'Som Original • EquiFlow Community',
      horseName: newReelHorse.trim() || undefined,
      location: newReelLocation.trim() || undefined,
    });

    setNewReelCaption('');
    setNewReelHorse('');
    setNewReelLocation('');
    setShowNewReelModal(false);
    setActiveReelIndex(0); // View new reel immediately
  };

  const handleCreateReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTargetName.trim() || !reviewComment.trim() || !reviewContext.trim()) return;

    onAddReview({
      targetName: reviewTargetName.trim(),
      targetRole: reviewTargetRole,
      targetAvatar:
        reviewTargetRole === 'Tratador'
          ? '/images/groom1.jpg'
          : reviewTargetRole === 'Ferrador'
          ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80'
          : reviewTargetRole === 'Veterinário'
          ? 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80'
          : 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      authorName: reviewAuthorName.trim() || 'Cliente EquiFlow',
      authorRole: reviewAuthorRole.trim() || 'Cavaleiro / Proprietário',
      rating: reviewRating,
      comment: reviewComment.trim(),
      serviceContext: reviewContext.trim(),
      verifiedBooking: true,
    });

    setReviewTargetName('');
    setReviewContext('');
    setReviewComment('');
    setShowNewReviewModal(false);
  };

  const handleSendComment = (postId: string) => {
    const text = commentInputs[postId]?.trim();
    if (!text) return;

    const authorName =
      userSession.role === 'admin'
        ? 'Dona da App'
        : userSession.role === 'tratador'
        ? 'Inês Magalhães'
        : userSession.role === 'cavaleiro'
        ? 'Rodrigo Almeida'
        : 'Utilizador';

    const authorRole =
      userSession.role === 'tratador'
        ? 'Tratador'
        : userSession.role === 'cavaleiro'
        ? 'Cavaleiro'
        : 'Comunidade';

    onAddComment(postId, text, authorName, authorRole);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
  };

  const getCategoryColor = (cat: SocialPostCategory) => {
    switch (cat) {
      case 'Trabalho Realizado':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'Concurso & Pista':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Dica Veterinária':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Ferrageamento':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'Cavalos & Estábulo':
        return 'bg-[#1c3a2d]/10 text-[#1c3a2d] border-[#1c3a2d]/20';
      default:
        return 'bg-neutral-100 text-neutral-700 border-neutral-200';
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'Cavaleiro':
        return 'bg-[#9a5b32]/10 text-[#9a5b32] border-[#9a5b32]/30';
      case 'Tratador':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Veterinário':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'Ferrador':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      default:
        return 'bg-stone-100 text-stone-700 border-stone-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <section className="bg-gradient-to-r from-[#1c3a2d] via-[#244b3a] to-[#1c3a2d] text-white rounded-2xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-xs font-semibold backdrop-blur-xs mb-3 border border-white/10">
            <span>📱</span>
            <span>EquiFlow Social & Comunidade</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight">
            A Rede Social e Comunidade do Hipismo
          </h1>
          <p className="text-white/80 text-sm sm:text-base mt-2.5 leading-relaxed">
            Publicações visíveis em tempo real para toda a comunidade equestre. Partilha fotos, posta <strong>Reels verticais</strong> em alta definição, comenta e avalia serviços prestados.
          </p>

          {/* 3 Sub-Tabs Switcher */}
          <div className="flex flex-wrap items-center gap-2 mt-6">
            <button
              type="button"
              onClick={() => setActiveSubTab('feed')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeSubTab === 'feed'
                  ? 'bg-white text-[#1c3a2d] shadow-md scale-102'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>📸 Feed & Trabalhos ({posts.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('reels')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeSubTab === 'reels'
                  ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white shadow-md scale-102'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>🎬 Reels Equestres ({reels.length})</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20 text-white font-extrabold uppercase">
                Novo
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab('reviews')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeSubTab === 'reviews'
                  ? 'bg-white text-[#1c3a2d] shadow-md scale-102'
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
              <span>⭐ Avaliações da Comunidade ({reviews.length})</span>
            </button>
          </div>
        </div>

        {/* Decorative corner icon */}
        <div className="absolute -right-8 -bottom-8 opacity-10 pointer-events-none text-white hidden sm:block">
          <Share2 className="w-64 h-64" />
        </div>
      </section>

      {/* ======================================================== */}
      {/* SUB-TAB 1: FEED SOCIAL E TRABALHOS                       */}
      {/* ======================================================== */}
      {activeSubTab === 'feed' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Feed Column */}
          <div className="lg:col-span-8 space-y-5">
            {/* Quick Share / Post Creator Bar */}
            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-4 sm:p-5 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#1c3a2d] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {userSession.role === 'tratador' ? 'IM' : userSession.role === 'cavaleiro' ? 'RA' : 'EF'}
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewPostModal(true)}
                  className="flex-1 text-left px-4 py-2.5 rounded-xl bg-[#f9f7f2] hover:bg-[#ede8dc] border border-[#e5dfd3] text-sm text-[#5c645e] transition-colors cursor-pointer"
                >
                  Partilha um trabalho, momento de estábulo ou pista (todos podem ver)...
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewPostModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer shrink-0 shadow-xs"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Publicar</span>
                </button>
              </div>

              {/* Quick Preset Topics */}
              <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3 border-t border-[#f1ede4]">
                <span className="text-[11px] font-semibold text-[#5c645e] mr-1">Tópicos:</span>
                {POST_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setNewPostCategory(cat);
                      setShowNewPostModal(true);
                    }}
                    className="text-xs px-2.5 py-1 rounded-full bg-[#f9f7f2] border border-[#e5dfd3] text-[#5c645e] hover:border-[#1c3a2d] hover:text-[#1c3a2d] transition-colors cursor-pointer"
                  >
                    + {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              <span className="text-xs font-semibold text-[#5c645e] flex items-center gap-1 shrink-0">
                <Filter className="w-3.5 h-3.5" />
                Filtrar:
              </span>
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#1c3a2d] text-white shadow-xs'
                        : 'bg-white text-[#5c645e] border border-[#e5dfd3] hover:text-[#1e2420]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Posts Feed */}
            {filteredPosts.length > 0 ? (
              <div className="space-y-5">
                {filteredPosts.map((post) => (
                  <article
                    key={post.id}
                    className="bg-white rounded-2xl border border-[#e5dfd3] shadow-xs overflow-hidden transition-all hover:border-[#1c3a2d]/30"
                  >
                    {/* Header */}
                    <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={post.authorAvatar}
                          alt={post.authorName}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/images/groom1.jpg';
                          }}
                          className="w-11 h-11 rounded-full object-cover border border-[#e5dfd3]"
                        />
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-display font-semibold text-[#1e2420] text-sm sm:text-base leading-tight">
                              {post.authorName}
                            </h3>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${getRoleBadgeColor(
                                post.authorRole
                              )}`}
                            >
                              {post.authorRole}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-[#5c645e] mt-0.5 flex-wrap">
                            <span>{post.createdAt}</span>
                            {post.location && (
                              <>
                                <span>•</span>
                                <span className="inline-flex items-center gap-0.5">
                                  <MapPin className="w-3 h-3 text-[#9a5b32]" />
                                  {post.location}
                                </span>
                              </>
                            )}
                            {post.horseName && (
                              <>
                                <span>•</span>
                                <span className="inline-flex items-center gap-0.5 font-medium text-[#1c3a2d]">
                                  🐴 {post.horseName}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Category Tag */}
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-md border shrink-0 ${getCategoryColor(
                          post.categoryTag
                        )}`}
                      >
                        {post.categoryTag}
                      </span>
                    </div>

                    {/* Post Content */}
                    <div className="px-4 sm:px-5 pb-3">
                      <p className="text-sm sm:text-base text-[#1e2420] whitespace-pre-line leading-relaxed">
                        {post.content}
                      </p>
                    </div>

                    {/* Post Image (if any) */}
                    {post.imageUrl && (
                      <div className="px-4 sm:px-5 pb-3">
                        <div className="rounded-xl overflow-hidden max-h-[460px] bg-neutral-100 border border-[#e5dfd3]">
                          <img
                            src={post.imageUrl}
                            alt="Fotografia da publicação"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = '/images/hero.jpg';
                            }}
                            className="w-full h-full object-cover hover:scale-101 transition-transform duration-300"
                          />
                        </div>
                      </div>
                    )}

                    {/* Interactions Bar */}
                    <div className="px-4 sm:px-5 py-3 border-t border-[#f1ede4] bg-[#fdfbf7] flex items-center justify-between text-xs sm:text-sm text-[#5c645e]">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => onLikePost(post.id)}
                          className={`inline-flex items-center gap-1.5 font-semibold transition-colors cursor-pointer ${
                            post.isLikedByMe
                              ? 'text-rose-600'
                              : 'text-[#5c645e] hover:text-rose-600'
                          }`}
                        >
                          <Heart
                            className={`w-4 h-4 ${
                              post.isLikedByMe ? 'fill-rose-600 text-rose-600' : ''
                            }`}
                          />
                          <span>{post.likesCount} {post.likesCount === 1 ? 'gosto' : 'gostos'}</span>
                        </button>

                        <span className="inline-flex items-center gap-1.5 text-[#5c645e]">
                          <MessageSquare className="w-4 h-4" />
                          <span>{post.comments.length} {post.comments.length === 1 ? 'comentário' : 'comentários'}</span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(window.location.href);
                          alert('Link da publicação copiado para partilhar com a comunidade!');
                        }}
                        className="inline-flex items-center gap-1 hover:text-[#1e2420] transition-colors cursor-pointer"
                        title="Partilhar publicação"
                      >
                        <Share2 className="w-4 h-4" />
                        <span className="hidden sm:inline">Partilhar</span>
                      </button>
                    </div>

                    {/* Comments Section */}
                    <div className="px-4 sm:px-5 py-4 border-t border-[#f1ede4] bg-white space-y-3">
                      {/* Comments Thread */}
                      {post.comments.length > 0 && (
                        <div className="space-y-2.5 pt-1">
                          {post.comments.map((comment) => (
                            <div
                              key={comment.id}
                              className="p-2.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3]/60 text-xs sm:text-sm"
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <div className="flex items-center gap-1.5">
                                  <strong className="text-[#1e2420] font-semibold">
                                    {comment.authorName}
                                  </strong>
                                  <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-white text-[#5c645e] border border-[#e5dfd3]">
                                    {comment.authorRole}
                                  </span>
                                </div>
                                <span className="text-[11px] text-[#5c645e]">
                                  {comment.createdAt}
                                </span>
                              </div>
                              <p className="text-[#1e2420]">{comment.text}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add Comment Input */}
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={commentInputs[post.id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleSendComment(post.id);
                            }
                          }}
                          placeholder="Escreve um comentário visível para toda a gente..."
                          className="flex-1 px-3.5 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs sm:text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendComment(post.id)}
                          className="px-3 py-2 rounded-xl bg-[#1c3a2d] text-white hover:bg-[#142a20] transition-colors cursor-pointer shrink-0"
                          title="Enviar comentário"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#e5dfd3] p-12 text-center space-y-3">
                <p className="font-display font-semibold text-lg text-[#1e2420]">
                  Sem publicações nesta categoria
                </p>
                <p className="text-sm text-[#5c645e]">
                  Sê o primeiro a publicar nesta categoria para a comunidade ver!
                </p>
                <button
                  type="button"
                  onClick={() => setShowNewPostModal(true)}
                  className="px-4 py-2 rounded-lg bg-[#1c3a2d] text-white text-xs font-semibold hover:bg-[#142a20] cursor-pointer"
                >
                  Criar Publicação Agora
                </button>
              </div>
            )}
          </div>

          {/* Right Sidebar: Spotlight & Reels Teaser */}
          <div className="lg:col-span-4 space-y-5">
            {/* Reels Promo Card */}
            <div className="bg-gradient-to-br from-pink-600 via-rose-600 to-purple-700 text-white rounded-2xl p-5 space-y-3 shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Film className="w-5 h-5 text-white" />
                  <h3 className="font-display font-bold text-base">
                    EquiFlow Reels
                  </h3>
                </div>
                <span className="text-[10px] font-extrabold uppercase bg-white/20 px-2 py-0.5 rounded-full">
                  Vídeos Verticais 9:16
                </span>
              </div>
              <p className="text-xs text-white/90 leading-relaxed">
                Vê e publica vídeos curtos em formato vertical! Momentos de pista, tranças em alta velocidade e dicas clínicas.
              </p>
              <div className="pt-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setActiveSubTab('reels')}
                  className="px-4 py-2 rounded-xl bg-white text-[#1c3a2d] hover:bg-neutral-100 text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  Ver Reels ({reels.length}) →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('reels');
                    setShowNewReelModal(true);
                  }}
                  className="text-xs font-bold text-white hover:underline cursor-pointer"
                >
                  + Postar Reel
                </button>
              </div>
            </div>

            {/* Reputation Highlight Card */}
            <div className="bg-gradient-to-br from-[#9a5b32]/10 to-[#9a5b32]/5 rounded-2xl border border-[#9a5b32]/30 p-5 space-y-3.5">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="font-display font-semibold text-[#1e2420] text-base">
                  Reputação na Comunidade
                </h3>
              </div>
              <p className="text-xs text-[#5c645e] leading-relaxed">
                Trabalhaste com um tratador em concurso, chamaste um veterinário de urgência ou fizeste ferração com um especialista? Deixa a tua avaliação pública e ajuda outros cavaleiros.
              </p>
              <div className="flex items-center justify-between pt-1 border-t border-[#9a5b32]/20">
                <span className="text-xs font-semibold text-[#1e2420]">
                  ⭐ {avgRating} / 5 ({reviews.length} avaliações)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSubTab('reviews');
                    setShowNewReviewModal(true);
                  }}
                  className="text-xs font-bold text-[#9a5b32] hover:underline cursor-pointer"
                >
                  + Avaliar agora
                </button>
              </div>
            </div>

            {/* Best Practices for Professionals */}
            <div className="bg-white rounded-2xl border border-[#e5dfd3] p-5 space-y-3">
              <h3 className="font-display font-semibold text-[#1e2420] text-sm flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Comunidade Aberta e Verificada
              </h3>
              <p className="text-xs text-[#5c645e] leading-relaxed">
                A partir do momento em que publicas no feed ou nos reels, qualquer cavaleiro ou entusiasta em Portugal e Espanha pode ver, gostar e comentar o teu trabalho.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* SUB-TAB 2: REELS EQUESTRES                              */}
      {/* ======================================================== */}
      {activeSubTab === 'reels' && (
        <div className="space-y-6">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-[#e5dfd3] shadow-xs">
            <div>
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-rose-600" />
                <h2 className="font-display font-bold text-xl text-[#1e2420]">
                  EquiFlow Reels — Vídeos Curtos da Comunidade
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#5c645e] mt-1">
                Vídeos verticais em tempo real. Toda a gente na comunidade equestre pode assistir, curtir, comentar e publicar!
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowNewReelModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>+ Postar Novo Reel</span>
            </button>
          </div>

          {/* The Reels Stage: Vertical 9:16 Video Player */}
          {currentReel && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              {/* Center Stage Vertical Reel */}
              <div className="lg:col-span-8 flex justify-center">
                <div className="relative w-full max-w-[380px] sm:max-w-[400px] aspect-[9/16] rounded-3xl overflow-hidden shadow-2xl bg-black border-4 border-[#1e2420] select-none">
                  {/* Video Player */}
                  <video
                    key={currentReel.id}
                    ref={reelVideoRef}
                    src={currentReel.videoUrl}
                    poster={currentReel.posterUrl}
                    className="w-full h-full object-cover cursor-pointer"
                    playsInline
                    loop
                    autoPlay
                    muted={isReelMuted}
                    onClick={handleToggleReelPlay}
                  />

                  {/* Play/Pause Overlay indicator when paused */}
                  {!isReelPlaying && (
                    <div
                      onClick={handleToggleReelPlay}
                      className="absolute inset-0 bg-black/40 flex items-center justify-center cursor-pointer transition-opacity"
                    >
                      <div className="w-16 h-16 rounded-full bg-white/30 backdrop-blur-md flex items-center justify-center text-white">
                        <Play className="w-8 h-8 ml-1 fill-current" />
                      </div>
                    </div>
                  )}

                  {/* Top Bar: Reel Index & Sound Toggle */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-white z-20">
                    <span className="text-[11px] font-bold bg-black/40 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/20">
                      Reel {activeReelIndex + 1} de {reels.length}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsReelMuted(!isReelMuted);
                      }}
                      className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-black/60 transition-colors cursor-pointer"
                      title={isReelMuted ? 'Ativar som' : 'Silenciar'}
                    >
                      {isReelMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Right Floating Actions */}
                  <div className="absolute right-3 bottom-20 flex flex-col items-center gap-4 z-20">
                    {/* Like / Curtir */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onLikeReel(currentReel.id);
                      }}
                      className="flex flex-col items-center gap-1 group cursor-pointer"
                      title="Curtir / Gosto"
                    >
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-md transition-transform group-hover:scale-115 ${
                          currentReel.isLikedByMe
                            ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/50'
                            : 'bg-black/50 text-white hover:bg-black/70'
                        }`}
                      >
                        <Heart
                          className={`w-6 h-6 ${
                            currentReel.isLikedByMe ? 'fill-current text-white' : ''
                          }`}
                        />
                      </div>
                      <span className="text-xs font-bold text-white drop-shadow-md">
                        {currentReel.likesCount}
                      </span>
                    </button>

                    {/* Comments Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setShowReelComments(!showReelComments);
                      }}
                      className="flex flex-col items-center gap-1 group cursor-pointer"
                      title="Ver e adicionar comentários"
                    >
                      <div className="w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-md transition-transform group-hover:scale-115">
                        <MessageSquare className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-bold text-white drop-shadow-md">
                        {currentReel.comments.length}
                      </span>
                    </button>

                    {/* Share Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigator.clipboard?.writeText(window.location.href);
                        alert('Link do Reel copiado para partilhar!');
                      }}
                      className="flex flex-col items-center gap-1 group cursor-pointer"
                      title="Partilhar Reel"
                    >
                      <div className="w-12 h-12 rounded-full bg-black/50 hover:bg-black/70 text-white flex items-center justify-center backdrop-blur-md transition-transform group-hover:scale-115">
                        <Share2 className="w-6 h-6" />
                      </div>
                      <span className="text-xs font-bold text-white drop-shadow-md">
                        Partilhar
                      </span>
                    </button>
                  </div>

                  {/* Bottom Information Overlay (Caption, Author, Audio) */}
                  <div className="absolute left-0 right-16 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/50 to-transparent text-white z-20 space-y-2">
                    {/* Author Row */}
                    <div className="flex items-center gap-2.5">
                      <img
                        src={currentReel.authorAvatar}
                        alt={currentReel.authorName}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/images/groom1.jpg';
                        }}
                        className="w-10 h-10 rounded-full object-cover border-2 border-white"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-sm drop-shadow leading-none">
                            {currentReel.authorName}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.2 rounded-full bg-white/20 backdrop-blur-xs border border-white/20">
                            {currentReel.authorRole}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-white/80 mt-0.5">
                          {currentReel.location && (
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="w-2.5 h-2.5 text-amber-400" />
                              {currentReel.location}
                            </span>
                          )}
                          {currentReel.horseName && (
                            <span>• 🐴 {currentReel.horseName}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Caption */}
                    <p className="text-xs sm:text-sm text-white/95 leading-relaxed drop-shadow line-clamp-3">
                      {currentReel.caption}
                    </p>

                    {/* Audio Track Ticker */}
                    {currentReel.audioTrack && (
                      <div className="flex items-center gap-2 text-[11px] text-white/90 pt-1">
                        <Music className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '4s' }} />
                        <span className="truncate">{currentReel.audioTrack}</span>
                      </div>
                    )}
                  </div>

                  {/* Up / Down Navigation Controls */}
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-20">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrevReel();
                      }}
                      className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-black/60 transition-colors cursor-pointer"
                      title="Reel anterior"
                    >
                      <ChevronUp className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleNextReel();
                      }}
                      className="w-9 h-9 rounded-full bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white hover:bg-black/60 transition-colors cursor-pointer"
                      title="Próximo reel"
                    >
                      <ChevronDown className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Side Column: Comments or Reel Playlist */}
              <div className="lg:col-span-4 space-y-4">
                {/* Comments Box for Active Reel */}
                <div className="bg-white rounded-2xl border border-[#e5dfd3] p-5 shadow-xs flex flex-col max-h-[560px]">
                  <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-rose-600" />
                      <h3 className="font-display font-bold text-sm text-[#1e2420]">
                        Comentários do Reel ({currentReel.comments.length})
                      </h3>
                    </div>
                    <span className="text-xs text-[#5c645e]">Em tempo real</span>
                  </div>

                  {/* Comments list */}
                  <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1 max-h-[340px]">
                    {currentReel.comments.length > 0 ? (
                      currentReel.comments.map((c) => (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-[#1e2420]">{c.authorName}</span>
                            <span className="text-[10px] text-[#5c645e]">{c.createdAt}</span>
                          </div>
                          <p className="text-[#1e2420] leading-snug">{c.text}</p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-[#5c645e] text-center py-6">
                        Ainda sem comentários. Sê o primeiro a comentar este Reel!
                      </p>
                    )}
                  </div>

                  {/* Comment Input */}
                  <form onSubmit={handleSendReelComment} className="pt-3 border-t border-[#e5dfd3] flex items-center gap-2">
                    <input
                      type="text"
                      value={reelCommentInput}
                      onChange={(e) => setReelCommentInput(e.target.value)}
                      placeholder="Comentar neste Reel..."
                      className="flex-1 px-3 py-2 rounded-xl bg-[#f9f7f2] border border-[#e5dfd3] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d] focus:bg-white"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-bold transition-all cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>

                {/* All Reels Grid / Playlist */}
                <div className="bg-white rounded-2xl border border-[#e5dfd3] p-4 shadow-xs space-y-3">
                  <h4 className="font-semibold text-xs text-[#5c645e] uppercase tracking-wider">
                    Todos os Reels Disponíveis ({reels.length})
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {reels.map((reel, idx) => (
                      <button
                        key={reel.id}
                        type="button"
                        onClick={() => {
                          setActiveReelIndex(idx);
                          setIsReelPlaying(true);
                        }}
                        className={`relative rounded-xl overflow-hidden aspect-[9/16] bg-black text-left cursor-pointer border-2 transition-all ${
                          idx === activeReelIndex
                            ? 'border-rose-600 scale-102 shadow-md'
                            : 'border-transparent opacity-75 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={reel.posterUrl}
                          alt={reel.caption}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/images/hero.jpg';
                          }}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent p-1.5 flex flex-col justify-end text-white">
                          <span className="text-[10px] font-bold truncate">{reel.authorName}</span>
                          <span className="text-[9px] text-white/80">❤️ {reel.likesCount}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* SUB-TAB 3: ZONA DE AVALIAÇÕES & REPUTAÇÃO                */}
      {/* ======================================================== */}
      {activeSubTab === 'reviews' && (
        <div className="space-y-6">
          {/* Header Stats & CTA */}
          <div className="bg-white rounded-2xl border border-[#e5dfd3] p-6 shadow-xs flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col items-center justify-center text-amber-600 shrink-0">
                <Star className="w-6 h-6 fill-amber-500 text-amber-500" />
                <span className="font-bold text-sm text-[#1e2420] mt-0.5">{avgRating}</span>
              </div>
              <div>
                <h2 className="font-display font-bold text-xl text-[#1e2420]">
                  Reputação & Avaliações da Comunidade
                </h2>
                <p className="text-xs sm:text-sm text-[#5c645e] mt-1">
                  Testemunhos reais sobre o trabalho de cavaleiros, tratadores de competição, veterinários e ferradores.
                </p>
                <div className="flex items-center gap-3 mt-2 text-xs text-[#5c645e]">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {reviews.length} Avaliações Verificadas
                  </span>
                  <span>•</span>
                  <span>100% Transparentes</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowNewReviewModal(true)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#9a5b32] hover:bg-[#834c28] text-white text-sm font-bold shadow-sm transition-all cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>+ Avaliar Profissional ou Cavaleiro</span>
            </button>
          </div>

          {/* Role Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1">
            <span className="text-xs font-semibold text-[#5c645e] flex items-center gap-1 shrink-0">
              <Filter className="w-3.5 h-3.5" />
              Função:
            </span>
            {(['Todas', 'Tratador', 'Ferrador', 'Veterinário', 'Cavaleiro'] as const).map((role) => {
              const isActive = selectedReviewRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedReviewRole(role)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#1c3a2d] text-white shadow-xs'
                      : 'bg-white text-[#5c645e] border border-[#e5dfd3] hover:text-[#1e2420]'
                  }`}
                >
                  {role === 'Todas' ? 'Todas as Funções' : role}
                </button>
              );
            })}
          </div>

          {/* Reviews Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredReviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white rounded-2xl border border-[#e5dfd3] p-5 shadow-xs flex flex-col justify-between hover:border-[#1c3a2d]/30 transition-all space-y-4"
              >
                <div>
                  {/* Evaluated Person Header */}
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <img
                        src={rev.targetAvatar}
                        alt={rev.targetName}
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/images/groom1.jpg';
                        }}
                        className="w-10 h-10 rounded-full object-cover border border-[#e5dfd3]"
                      />
                      <div>
                        <h4 className="font-display font-semibold text-[#1e2420] text-sm leading-tight">
                          {rev.targetName}
                        </h4>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.2 rounded-full border inline-block mt-0.5 ${getRoleBadgeColor(
                            rev.targetRole
                          )}`}
                        >
                          {rev.targetRole}
                        </span>
                      </div>
                    </div>

                    {/* Stars */}
                    <div className="flex items-center text-amber-500">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= rev.rating ? 'fill-amber-500 text-amber-500' : 'text-neutral-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Service Context */}
                  <div className="bg-[#f9f7f2] rounded-lg px-2.5 py-1.5 border border-[#e5dfd3]/70 text-[11px] text-[#5c645e] mb-2.5">
                    <strong className="text-[#1e2420]">Serviço:</strong> {rev.serviceContext}
                  </div>

                  {/* Comment */}
                  <p className="text-xs sm:text-sm text-[#1e2420] italic leading-relaxed">
                    "{rev.comment}"
                  </p>
                </div>

                {/* Author Info */}
                <div className="pt-3 border-t border-[#f1ede4] flex items-center justify-between text-[11px] text-[#5c645e]">
                  <div>
                    <span className="font-semibold text-[#1e2420] block">{rev.authorName}</span>
                    <span className="text-[10px]">{rev.authorRole}</span>
                  </div>
                  <div className="text-right">
                    <span className="block">{rev.date}</span>
                    {rev.verifiedBooking && (
                      <span className="text-emerald-700 font-bold inline-flex items-center gap-0.5 text-[10px]">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Verificado
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: POSTAR NOVO REEL                                  */}
      {/* ======================================================== */}
      {showNewReelModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#e5dfd3] shadow-2xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
              <div className="flex items-center gap-2">
                <Film className="w-5 h-5 text-rose-600" />
                <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                  Postar Reel Equestre (Vídeo Curto)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewReelModal(false)}
                className="text-[#5c645e] hover:text-[#1e2420] p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReel} className="space-y-4 mt-4">
              {/* Preset Video Chooser */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1.5">
                  Escolher Vídeo do Reel *
                </label>
                <div className="space-y-2">
                  {PRESET_REEL_VIDEOS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setNewReelVideoUrl(preset.url);
                        setNewReelPosterUrl(preset.poster);
                        setNewReelAudioTrack(preset.audio);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-xs font-medium text-left flex items-center justify-between transition-all cursor-pointer ${
                        newReelVideoUrl === preset.url
                          ? 'border-rose-600 bg-rose-50 text-rose-900 shadow-2xs'
                          : 'border-[#e5dfd3] hover:bg-[#f9f7f2] text-[#1e2420]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span>{preset.label}</span>
                      </div>
                      {newReelVideoUrl === preset.url && (
                        <span className="text-[10px] font-bold text-rose-600">✓ Selecionado</span>
                      )}
                    </button>
                  ))}
                </div>

                {/* Custom video URL */}
                <div className="mt-2.5">
                  <span className="text-[11px] text-[#5c645e] block mb-1">Ou introduz URL direto de vídeo:</span>
                  <input
                    type="text"
                    value={newReelVideoUrl}
                    onChange={(e) => setNewReelVideoUrl(e.target.value)}
                    placeholder="https://.../video.mp4 ou /videos/..."
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              {/* Caption */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Legenda do Reel & Hashtags *
                </label>
                <textarea
                  rows={3}
                  required
                  value={newReelCaption}
                  onChange={(e) => setNewReelCaption(e.target.value)}
                  placeholder="Descreve o teu percurso, dica de grooming ou momento no estábulo... #Hipismo #ShowJumping #GroomLife"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-xs sm:text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              {/* Horse & Location */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    🐴 Cavalo (Opcional)
                  </label>
                  <input
                    type="text"
                    value={newReelHorse}
                    onChange={(e) => setNewReelHorse(e.target.value)}
                    placeholder="Ex: Cornet Star Boy"
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    📍 Local / Concurso
                  </label>
                  <input
                    type="text"
                    value={newReelLocation}
                    onChange={(e) => setNewReelLocation(e.target.value)}
                    placeholder="Ex: CSI Vilamoura, SHP Lisboa"
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              {/* Author Info */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    O teu Nome *
                  </label>
                  <input
                    type="text"
                    required
                    value={newReelAuthorName}
                    onChange={(e) => setNewReelAuthorName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Função *
                  </label>
                  <select
                    value={newReelAuthorRole}
                    onChange={(e) =>
                      setNewReelAuthorRole(
                        e.target.value as 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário'
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  >
                    <option value="Cavaleiro">Cavaleiro</option>
                    <option value="Tratador">Tratador / Groom</option>
                    <option value="Ferrador">Ferrador</option>
                    <option value="Veterinário">Veterinário</option>
                    <option value="Proprietário">Proprietário de Cavalos</option>
                  </select>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-[#e5dfd3] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewReelModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#e5dfd3] text-xs font-semibold text-[#5c645e] hover:bg-[#f1ede4] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-700 hover:to-rose-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs"
                >
                  Postar Reel no Feed da Comunidade
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: CRIAR PUBLICAÇÃO SOCIAL NORMAL                    */}
      {/* ======================================================== */}
      {showNewPostModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#e5dfd3] shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                  Criar Publicação no EquiFlow Social
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewPostModal(false)}
                className="text-[#5c645e] hover:text-[#1e2420] p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4 mt-4">
              {/* Category Tag */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Categoria da Publicação *
                </label>
                <select
                  value={newPostCategory}
                  onChange={(e) => setNewPostCategory(e.target.value as SocialPostCategory)}
                  className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                >
                  <option value="Trabalho Realizado">🛠️ Trabalho Realizado (Grooming, Ferração, Treino)</option>
                  <option value="Cavalos & Estábulo">🐴 Cavalos & Estábulo (Rotinas e Cuidados)</option>
                  <option value="Concurso & Pista">🏆 Concurso & Pista (Resultados e Viagens)</option>
                  <option value="Dica Veterinária">🩺 Dica Veterinária / Saúde Equina</option>
                  <option value="Ferrageamento">🔨 Ferrageamento & Podologia</option>
                  <option value="Geral">💬 Geral / Comunidade</option>
                </select>
              </div>

              {/* Author Info */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    O teu Nome *
                  </label>
                  <input
                    type="text"
                    value={newPostAuthorName}
                    onChange={(e) => setNewPostAuthorName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    A tua Função *
                  </label>
                  <select
                    value={newPostAuthorRole}
                    onChange={(e) =>
                      setNewPostAuthorRole(
                        e.target.value as 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador' | 'Proprietário'
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  >
                    <option value="Tratador">Tratador / Groom</option>
                    <option value="Cavaleiro">Cavaleiro</option>
                    <option value="Ferrador">Ferrador</option>
                    <option value="Veterinário">Veterinário</option>
                    <option value="Proprietário">Proprietário de Cavalos</option>
                  </select>
                </div>
              </div>

              {/* Content Text */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Texto da Publicação *
                </label>
                <textarea
                  value={newPostContent}
                  onChange={(e) => setNewPostContent(e.target.value)}
                  rows={4}
                  required
                  placeholder="Partilha o teu trabalho, resultados da prova, estado do cavalo ou conselhos para a comunidade..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              {/* Horse & Location Tags */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    🐴 Nome do Cavalo (Opcional)
                  </label>
                  <input
                    type="text"
                    value={newPostHorse}
                    onChange={(e) => setNewPostHorse(e.target.value)}
                    placeholder="Ex: Cornet Star Boy"
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    📍 Local / Concurso (Opcional)
                  </label>
                  <input
                    type="text"
                    value={newPostLocation}
                    onChange={(e) => setNewPostLocation(e.target.value)}
                    placeholder="Ex: CSI Vilamoura, Hipódromo de Cascais"
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              {/* Image URL & Presets */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  <ImageIcon className="w-3.5 h-3.5 inline mr-1 text-[#9a5b32]" />
                  Fotografia do Trabalho (URL ou escolher abaixo)
                </label>
                <input
                  type="url"
                  value={newPostImageUrl}
                  onChange={(e) => setNewPostImageUrl(e.target.value)}
                  placeholder="https://... (ou clica num dos exemplos rápidos)"
                  className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-xs text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />

                {/* Presets */}
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <span className="text-[11px] text-[#5c645e] font-semibold">Exemplos rápidos:</span>
                  {PRESET_POST_IMAGES.map((img) => (
                    <button
                      key={img.label}
                      type="button"
                      onClick={() => setNewPostImageUrl(img.url)}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-[#f1ede4] text-[#1c3a2d] hover:bg-[#e5dfd3] cursor-pointer"
                    >
                      {img.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-[#e5dfd3] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewPostModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#e5dfd3] text-xs font-semibold text-[#5c645e] hover:bg-[#f1ede4] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#1c3a2d] hover:bg-[#142a20] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                >
                  Publicar no Feed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: CRIAR AVALIAÇÃO DE PROFISSIONAL / CAVALEIRO       */}
      {/* ======================================================== */}
      {showNewReviewModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto border border-[#e5dfd3] shadow-xl p-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#e5dfd3]">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="font-display font-semibold text-lg text-[#1e2420]">
                  Avaliar Profissional ou Cavaleiro
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNewReviewModal(false)}
                className="text-[#5c645e] hover:text-[#1e2420] p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateReview} className="space-y-4 mt-4">
              {/* Target info */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Quem queres avaliar? *
                  </label>
                  <input
                    type="text"
                    value={reviewTargetName}
                    onChange={(e) => setReviewTargetName(e.target.value)}
                    required
                    placeholder="Ex: Inês Magalhães, Rodrigo Almeida..."
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    Função da Pessoa *
                  </label>
                  <select
                    value={reviewTargetRole}
                    onChange={(e) =>
                      setReviewTargetRole(
                        e.target.value as 'Cavaleiro' | 'Tratador' | 'Veterinário' | 'Ferrador'
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  >
                    <option value="Tratador">Tratador / Groom</option>
                    <option value="Ferrador">Ferrador</option>
                    <option value="Veterinário">Veterinário</option>
                    <option value="Cavaleiro">Cavaleiro</option>
                  </select>
                </div>
              </div>

              {/* Rating 1 to 5 Stars */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1.5">
                  Classificação Geral (Estrelas) *
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setReviewRating(s)}
                      className="p-1 cursor-pointer transition-transform hover:scale-115"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          s <= reviewRating
                            ? 'text-amber-500 fill-amber-500'
                            : 'text-neutral-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-sm font-bold text-[#1e2420] ml-2">
                    {reviewRating} de 5 estrelas
                  </span>
                </div>
              </div>

              {/* Service Context */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Contexto do Trabalho / Serviço Realizado *
                </label>
                <input
                  type="text"
                  value={reviewContext}
                  onChange={(e) => setReviewContext(e.target.value)}
                  required
                  placeholder="Ex: Apoio de estábulo no CSN Vilamoura para 2 cavalos"
                  className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              {/* Comment */}
              <div>
                <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                  Testemunho & Detalhes da Experiência *
                </label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={4}
                  required
                  placeholder="Descreve a pontualidade, relação com os animais, profissionalismo e competência técnica..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                />
              </div>

              {/* Author name & role */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    O teu Nome *
                  </label>
                  <input
                    type="text"
                    value={reviewAuthorName}
                    onChange={(e) => setReviewAuthorName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e2420] mb-1">
                    O teu Papel / Coudelaria *
                  </label>
                  <input
                    type="text"
                    value={reviewAuthorRole}
                    onChange={(e) => setReviewAuthorRole(e.target.value)}
                    required
                    placeholder="Ex: Cavaleiro CSI, Coudelaria..."
                    className="w-full px-3 py-2 rounded-xl border border-[#e5dfd3] bg-[#f9f7f2] text-sm text-[#1e2420] focus:outline-none focus:border-[#1c3a2d]"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-[#e5dfd3] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowNewReviewModal(false)}
                  className="px-4 py-2 rounded-xl border border-[#e5dfd3] text-xs font-semibold text-[#5c645e] hover:bg-[#f1ede4] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#9a5b32] hover:bg-[#834c28] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs"
                >
                  Publicar Avaliação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
