import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { motion } from 'motion/react';
import { Download, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { playTap } from '../lib/sound.ts';

export interface PromoVideoHandle {
  scrollAndPlay: () => void;
}

interface ChapterItem {
  time: number;
  label: string;
  title: string;
  detail: string;
}

const PROMO_CHAPTERS: ChapterItem[] = [
  {
    time: 0,
    label: '00:00',
    title: 'The RTO Profit Leak',
    detail: 'How fake COD orders drain outbound & return freight',
  },
  {
    time: 17,
    label: '00:17',
    title: '01. Millisecond Scoring',
    detail: '9 fraud signals scored live on checkout',
  },
  {
    time: 32,
    label: '00:32',
    title: '02. 1-Tap Buyer OTP',
    detail: 'WhatsApp confirmation & address fix in 10 languages',
  },
  {
    time: 46,
    label: '00:46',
    title: '03. Courier CSV & ROI',
    detail: 'Export verified manifests across 16 COD currencies',
  },
];

function formatTimecode(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const PromoVideoSection = forwardRef<PromoVideoHandle>(
  function PromoVideoSection(_props, ref) {
    const sectionRef = useRef<HTMLElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [hasStarted, setHasStarted] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(65);

    useImperativeHandle(ref, () => ({
      scrollAndPlay() {
        sectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
        const video = videoRef.current;
        if (video) {
          setHasStarted(true);
          video.play().catch(() => {});
        }
      },
    }));

    function handlePlayOverlayClick() {
      playTap();
      const video = videoRef.current;
      if (!video) return;
      setHasStarted(true);
      video.play().catch(() => {});
    }

    function handleSeekChapter(seconds: number) {
      playTap();
      const video = videoRef.current;
      if (!video) return;
      setHasStarted(true);
      video.currentTime = seconds;
      setCurrentTime(seconds);
      video.play().catch(() => {});
    }

    function handleReplay() {
      playTap();
      const video = videoRef.current;
      if (!video) return;
      setHasStarted(true);
      video.currentTime = 0;
      setCurrentTime(0);
      video.play().catch(() => {});
    }

    function handleToggleVideoMute() {
      playTap();
      const video = videoRef.current;
      if (!video) return;
      const next = !video.muted;
      video.muted = next;
      setIsMuted(next);
    }

    let activeChapterIndex = 0;
    for (let i = PROMO_CHAPTERS.length - 1; i >= 0; i -= 1) {
      if (currentTime >= PROMO_CHAPTERS[i].time) {
        activeChapterIndex = i;
        break;
      }
    }

    return (
      <section
        id="promo-video"
        ref={sectionRef}
        className="border-t border-slate-800 bg-slate-950 py-16 text-white"
      >
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wide text-emerald-400">
                Product Walkthrough Film
              </p>
              <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-white text-balance sm:text-3xl">
                See how ShieldCOD stops fake COD checkouts before pickup
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                From webhook risk scoring to 1-tap multilingual buyer
                verification and courier-ready CSV manifests in 65 seconds.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {formatTimecode(currentTime)} / {formatTimecode(duration)}
              </span>
              <button
                type="button"
                onClick={handleToggleVideoMute}
                aria-label={isMuted ? 'Unmute promo video' : 'Mute promo video'}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-slate-700 hover:bg-slate-800 active:scale-[0.98]"
              >
                {isMuted ? (
                  <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                )}
                <span>{isMuted ? 'Muted' : 'Audio On'}</span>
              </button>
              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-slate-700 hover:bg-slate-800 active:scale-[0.98]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay</span>
              </button>
              <a
                href="/assets/aistudio/ShieldCOD-Part1-Hero-Ad.mov"
                download="ShieldCOD-Promo-Walkthrough.mov"
                onClick={() => playTap()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:border-slate-600 hover:bg-slate-700 active:scale-[0.98]"
              >
                <Download className="h-3.5 w-3.5 text-emerald-400" />
                <span>Download .MOV</span>
              </a>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
          >
            <div className="relative aspect-video w-full bg-slate-950">
              <video
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                onPlay={() => {
                  setIsPlaying(true);
                  setHasStarted(true);
                }}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => {
                  if (Number.isFinite(e.currentTarget.duration)) {
                    setDuration(e.currentTarget.duration);
                  }
                }}
                className="h-full w-full object-contain"
              >
                <source
                  src="/assets/aistudio/ShieldCOD-Part1-Hero-Ad.mov"
                  type="video/quicktime"
                />
                <source
                  src="/assets/aistudio/ShieldCOD-Part1-Hero-Ad.mov"
                  type="video/mp4"
                />
                <source
                  src="/assets/aistudio/ShieldCOD-Part1-Hero-Ad_4fe8b7c2.mp4"
                  type="video/mp4"
                />
                Your browser does not support embedded MOV/MP4 playback.
              </video>

              {!hasStarted && !isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent">
                  <button
                    type="button"
                    onClick={handlePlayOverlayClick}
                    className="group inline-flex items-center gap-3 rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-emerald-500 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    <Play className="h-4 w-4 fill-current transition-transform duration-200 group-hover:scale-110" />
                    <span>Play Walkthrough Film (01:05)</span>
                  </button>
                </div>
              )}
            </div>

            {/* Interactive Chapter Strip */}
            <div className="grid divide-y divide-slate-800 border-t border-slate-800 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
              {PROMO_CHAPTERS.map((chapter, idx) => {
                const active = idx === activeChapterIndex && hasStarted;
                return (
                  <button
                    key={chapter.label}
                    type="button"
                    onClick={() => handleSeekChapter(chapter.time)}
                    className={`flex flex-col items-start px-4 py-3.5 text-left transition-colors ${
                      active
                        ? 'bg-slate-800/90 text-white'
                        : 'bg-slate-900/60 text-slate-300 hover:bg-slate-800/50 hover:text-white'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`font-mono text-xs font-semibold tabular-nums ${
                          active ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {chapter.label}
                      </span>
                      {active && (
                        <span className="text-xs font-medium text-emerald-400">
                          Playing
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {chapter.title}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {chapter.detail}
                    </p>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>
      </section>
    );
  },
);
