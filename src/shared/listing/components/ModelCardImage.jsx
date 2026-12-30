"use client";
import Image from "@/image";
import { useEffect, useRef, useState } from "react";
import { GlassIconButton } from "@/shared/components/GlassIconButton";
import {
  MutedGlyph,
  SpeakerGlyph
} from "@/shared/listing/components/PropertyVideoCatalog/catalog-glyphs";
import {
  isMotionPresetPreview,
  isVideoPresetPreview
} from "@/shared/listing/config/preset-preview";
import { cn } from "@/shared/utils/cn";
import {
  autoplayPreview,
  mutePreviewAudio,
  togglePreviewAudio
} from "@/shared/utils/preview-audio";
import { registerPreviewTurn } from "@/shared/utils/preview-turnstile";
function ModelCardImage({
  src,
  playSrc,
  hovered = false,
  autoPlayWhenVisible = false,
  showSoundControl = false,
  alt,
  className
}) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const hoverPlayback = !autoPlayWhenVisible && hovered;
  const videoSrc = playSrc && isVideoPresetPreview(playSrc) && playSrc || (isVideoPresetPreview(src) ? src : void 0);
  const gifSrc = !videoSrc && playSrc && isMotionPresetPreview(playSrc) ? playSrc : void 0;
  const remote = src.startsWith("data:") || /^https?:\/\//.test(src);
  const poster = src && !isVideoPresetPreview(src) ? src : void 0;
  const turnRef = useRef(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // autoPlayWhenVisible cards don't each decide for themselves — they take
    // turns through preview-turnstile so only one preview video plays at a
    // time. Hovering the card claims the turn until the pointer leaves.
    if (autoPlayWhenVisible) {
      const canPlay = () =>
        !document.hidden && (!reducedMotion.matches || !video.muted);
      const turn = registerPreviewTurn(
        () => {
          if (canPlay()) autoplayPreview(video);
          else {
            mutePreviewAudio(video);
            video.pause();
          }
        },
        () => {
          mutePreviewAudio(video);
          video.pause();
        },
        () =>
          Number.isFinite(video.duration) && video.duration > 0
            ? video.duration * 1000
            : undefined
      );
      turnRef.current = turn;
      const observer = new IntersectionObserver(
        ([entry]) => turn.setVisible(entry.isIntersecting),
        { threshold: 0.2 }
      );
      observer.observe(video);
      return () => {
        observer.disconnect();
        turn.destroy();
        turnRef.current = null;
        mutePreviewAudio(video);
        video.pause();
      };
    }
    let visible = false;
    const syncPlayback = () => {
      const shouldPlay = !document.hidden && hoverPlayback;
      if (shouldPlay) autoplayPreview(video);
      else {
        mutePreviewAudio(video);
        video.pause();
        video.currentTime = 0;
      }
    };
    document.addEventListener("visibilitychange", syncPlayback);
    reducedMotion.addEventListener("change", syncPlayback);
    syncPlayback();
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
      reducedMotion.removeEventListener("change", syncPlayback);
      mutePreviewAudio(video);
      video.pause();
    };
  }, [hoverPlayback, autoPlayWhenVisible, videoSrc]);
  // Pointer-over claims the playback turn for this card; leaving hands it
  // back to the rotation. Touch devices have no hover, so rotation just runs.
  useEffect(() => {
    const turn = turnRef.current;
    if (!turn) return;
    if (hovered) turn.claim();
    else turn.release();
  }, [hovered]);
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    mutePreviewAudio(video);
  }, [showSoundControl, videoSrc]);
  if (videoSrc) {
    return <>
        <video
      ref={videoRef}
      src={videoSrc}
      poster={poster}
      muted={muted}
      loop
      playsInline
      preload="metadata"
      onPlaying={() => setPlaying(true)}
      onPause={() => setPlaying(false)}
      onEmptied={() => setPlaying(false)}
      onError={() => setPlaying(false)}
      onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
      className={cn("absolute inset-0 size-full object-cover", className)}
    />
        {showSoundControl && <GlassIconButton
      data-slot="model-card-sound"
      active={!muted}
      className="absolute! top-2 right-2 z-20 rounded-full bg-black/45 text-white backdrop-blur-sm transition-opacity hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white [&_svg]:size-5"
      aria-label={`${muted ? "Unmute" : "Mute"} ${alt}`}
      aria-pressed={!muted}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (videoRef.current) togglePreviewAudio(videoRef.current);
      }}
    >
            {muted ? <MutedGlyph /> : <SpeakerGlyph />}
          </GlassIconButton>}
        {poster && !playing && <img
      src={poster}
      alt={alt}
      className={cn(
        "pointer-events-none absolute inset-0 size-full object-cover",
        className
      )}
    />}
      </>;
  }
  if (gifSrc || remote) {
    return <img
      src={gifSrc ?? src}
      alt={alt}
      className={cn("absolute inset-0 size-full object-cover", className)}
    />;
  }
  return <Image
    src={src}
    alt={alt}
    fill
    sizes="(max-width: 768px) 100vw, 315px"
    className={cn("object-cover", className)}
  />;
}
export {
  ModelCardImage
};
