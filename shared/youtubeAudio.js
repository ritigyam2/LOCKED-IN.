// Shared YouTube playlist & video audio parser + Study Subliminals presets
// Pure module safe for both Node tests and React frontend components.

export const DEFAULT_SUBLIMINAL_PLAYLIST = {
  id: 'PLCbL3iAkFzgk',
  label: 'Study Subliminals',
  subtitle: '112 tracks · Exam focus & manifestation',
  url: 'https://www.youtube.com/playlist?list=PLCbL3iAkFzgk',
};

export const CURATED_STUDY_STREAMS = [
  {
    id: 'study-subliminals',
    label: '✦ Study Subliminals (112)',
    kind: 'playlist',
    playlistId: DEFAULT_SUBLIMINAL_PLAYLIST.id,
    url: DEFAULT_SUBLIMINAL_PLAYLIST.url,
  },
  {
    id: 'lofi-beats',
    label: 'Lofi Study Beats',
    kind: 'video',
    videoId: 'jfKfPfyJRdk',
    url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
  },
  {
    id: 'rory-jazz',
    label: 'Rory Gilmore Jazz & Rain',
    kind: 'video',
    videoId: 'mPZkdNFkNps',
    url: 'https://www.youtube.com/watch?v=mPZkdNFkNps',
  },
  {
    id: 'classical-piano',
    label: 'Classical Focus Piano',
    kind: 'video',
    videoId: '4Tr0otuiQuU',
    url: 'https://www.youtube.com/watch?v=4Tr0otuiQuU',
  },
];

export const SUBLIMINAL_MANIFESTATIONS = [
  'Everything I study sticks effortlessly & clearly.',
  'Calm clarity, fast recall, top exam scores.',
  'Deep effortless focus — zero scrolling until mastery.',
  'I walk into every exam confident and 100% prepared.',
];

const VIDEO_ID_RE = /^[a-zA-Z0-9_-]{11}$/;
const PLAYLIST_ID_RE = /^(?:PL|UU|OL|RD|FL|LL|WL)[a-zA-Z0-9_-]{8,}$/;

/**
 * Parse a YouTube video URL, playlist URL, video+playlist URL, or bare ID
 * into clean embed & external fallback URLs.
 */
export function parseYouTubeAudioTarget(rawInput) {
  if (!rawInput || typeof rawInput !== 'string') {
    return {
      valid: false,
      kind: null,
      videoId: '',
      playlistId: '',
      embedUrl: '',
      openUrl: '',
      normalizedUrl: '',
      label: '',
    };
  }

  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      kind: null,
      videoId: '',
      playlistId: '',
      embedUrl: '',
      openUrl: '',
      normalizedUrl: '',
      label: '',
    };
  }

  // Bare 11-char video ID
  if (VIDEO_ID_RE.test(trimmed)) {
    return {
      valid: true,
      kind: 'video',
      videoId: trimmed,
      playlistId: '',
      embedUrl: `https://www.youtube-nocookie.com/embed/${trimmed}?rel=0`,
      openUrl: `https://www.youtube.com/watch?v=${trimmed}`,
      normalizedUrl: `https://www.youtube.com/watch?v=${trimmed}`,
      label: 'YouTube Study Video',
    };
  }

  // Bare playlist ID (e.g. PLCbL3iAkFzgk)
  if (PLAYLIST_ID_RE.test(trimmed)) {
    const isDefaultSub = trimmed === DEFAULT_SUBLIMINAL_PLAYLIST.id;
    return {
      valid: true,
      kind: 'playlist',
      videoId: '',
      playlistId: trimmed,
      embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(trimmed)}&rel=0`,
      openUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(trimmed)}`,
      normalizedUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(trimmed)}`,
      label: isDefaultSub ? DEFAULT_SUBLIMINAL_PLAYLIST.label : 'YouTube Playlist',
    };
  }

  // Parse full or partial URLs (with optional missing scheme)
  let parsedUrl = null;
  try {
    parsedUrl = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    parsedUrl = null;
  }

  let videoId = '';
  let playlistId = '';

  if (parsedUrl) {
    const host = parsedUrl.hostname.toLowerCase();
    const isYoutubeHost =
      host === 'youtu.be' ||
      host.endsWith('.youtu.be') ||
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtube-nocookie.com' ||
      host.endsWith('.youtube-nocookie.com');

    if (!isYoutubeHost) {
      return {
        valid: false,
        kind: null,
        videoId: '',
        playlistId: '',
        embedUrl: '',
        openUrl: '',
        normalizedUrl: '',
        label: '',
      };
    }

    const qV = parsedUrl.searchParams.get('v') || '';
    const qList = parsedUrl.searchParams.get('list') || '';
    if (VIDEO_ID_RE.test(qV)) videoId = qV;
    if (/^[a-zA-Z0-9_-]{10,64}$/.test(qList)) playlistId = qList;

    const pathSegments = parsedUrl.pathname.split('/').filter(Boolean);
    if (!videoId && host.endsWith('youtu.be') && pathSegments[0] && VIDEO_ID_RE.test(pathSegments[0])) {
      videoId = pathSegments[0];
    }
    if (!videoId && pathSegments.length >= 2) {
      const marker = pathSegments[0];
      const candidate = pathSegments[1];
      if (
        (marker === 'embed' || marker === 'shorts' || marker === 'live') &&
        candidate !== 'videoseries' &&
        VIDEO_ID_RE.test(candidate)
      ) {
        videoId = candidate;
      }
    }
  }

  if (playlistId && !videoId) {
    const isDefaultSub = playlistId === DEFAULT_SUBLIMINAL_PLAYLIST.id;
    return {
      valid: true,
      kind: 'playlist',
      videoId: '',
      playlistId,
      embedUrl: `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(playlistId)}&rel=0`,
      openUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
      normalizedUrl: `https://www.youtube.com/playlist?list=${encodeURIComponent(playlistId)}`,
      label: isDefaultSub ? DEFAULT_SUBLIMINAL_PLAYLIST.label : 'YouTube Playlist',
    };
  }

  if (videoId && playlistId) {
    return {
      valid: true,
      kind: 'playlist_video',
      videoId,
      playlistId,
      embedUrl: `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?list=${encodeURIComponent(playlistId)}&rel=0`,
      openUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&list=${encodeURIComponent(playlistId)}`,
      normalizedUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&list=${encodeURIComponent(playlistId)}`,
      label: playlistId === DEFAULT_SUBLIMINAL_PLAYLIST.id ? DEFAULT_SUBLIMINAL_PLAYLIST.label : 'Playlist Track',
    };
  }

  if (videoId) {
    const curated = CURATED_STUDY_STREAMS.find((s) => s.videoId === videoId);
    return {
      valid: true,
      kind: 'video',
      videoId,
      playlistId: '',
      embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0`,
      openUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
      normalizedUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`,
      label: curated ? curated.label : 'YouTube Study Video',
    };
  }

  return {
    valid: false,
    kind: null,
    videoId: '',
    playlistId: '',
    embedUrl: '',
    openUrl: '',
    normalizedUrl: '',
    label: '',
  };
}

/**
 * Legacy-compatible helper returning only the embed URL string.
 */
export function extractYouTubeEmbedUrl(rawInput) {
  return parseYouTubeAudioTarget(rawInput).embedUrl;
}
