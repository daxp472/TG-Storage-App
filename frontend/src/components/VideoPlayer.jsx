export function VideoPlayer({ src, className = '' }) {
  return (
    <video
      className={`h-full w-full rounded-3xl bg-black object-contain ${className}`}
      src={src}
      controls
      playsInline
      preload="metadata"
    />
  );
}
