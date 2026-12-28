import { motion } from "framer-motion";
import Image from "@/image";
import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/shared/hooks/useMediaQuery";
import { cn } from "@/shared/utils/cn";
function Frame({
  src,
  alt,
  className,
  sizes,
  quality,
  unoptimized
}) {
  if (unoptimized) {
    return <img src={src} alt={alt} className={cn("absolute inset-0", className)} />;
  }
  return <Image
    src={src}
    alt={alt}
    fill
    sizes={sizes}
    quality={quality}
    className={className}
  />;
}
const BeforeAfterHover = ({
  editImage,
  rawImage,
  alt,
  className,
  imageClassName,
  hovered: hoveredProp,
  lazyRaw = false,
  quality,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 480px",
  unoptimized
}) => {
  const [internalHovered, setInternalHovered] = useState(false);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const touchOnly = useMediaQuery("(hover: none)");
  const rootRef = useRef(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (!touchOnly) return;
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? false),
      { threshold: 0.15 }
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [touchOnly]);
  const hovered = hoveredProp ?? internalHovered;
  const playing = !reduced && (touchOnly && inView || hovered);
  const [rawMounted, setRawMounted] = useState(!lazyRaw);
  if (lazyRaw && playing && !rawMounted) setRawMounted(true);
  return <div
    ref={rootRef}
    className={cn("relative overflow-hidden", className)}
    onMouseEnter={() => setInternalHovered(true)}
    onMouseLeave={() => setInternalHovered(false)}
  >
      {rawMounted && <Frame
    src={rawImage}
    alt={`${alt} before`}
    sizes={sizes}
    quality={quality}
    unoptimized={unoptimized}
    className={cn("absolute inset-0 size-full object-cover", imageClassName)}
  />}
      <motion.div
    className="absolute inset-0"
    animate={playing ? { opacity: [1, 0, 0, 1, 1] } : { opacity: 1 }}
    transition={playing ? {
      duration: 3.2,
      times: [0, 0.25, 0.45, 0.7, 1],
      ease: ["easeInOut", "linear", "easeInOut", "linear"],
      repeat: Number.POSITIVE_INFINITY
    } : { duration: 0.4 }}
  >
        <Frame
    src={editImage}
    alt={`${alt} after`}
    sizes={sizes}
    quality={quality}
    unoptimized={unoptimized}
    className={cn("size-full object-cover", imageClassName)}
  />
      </motion.div>
    </div>;
};
export {
  BeforeAfterHover
};
