"use client";

import Image, { type ImageProps } from "next/image";

export function ContentImage({ src, alt, placeholder, onLoad, onErrorCapture, ...props }: ImageProps) {
  // Each new gallery photo has its own loading state, including in the enlarged view.
  const source = typeof src === "string" ? src : "default" in src ? src.default.src : src.src;
  return (
    <Image key={source} src={src} alt={alt} placeholder={placeholder} {...props}
      data-image-loading={placeholder === undefined ? "" : undefined}
      onLoad={event => {
        event.currentTarget.removeAttribute("data-image-loading");
        onLoad?.(event);
      }}
      onErrorCapture={event => {
        event.currentTarget.removeAttribute("data-image-loading");
        onErrorCapture?.(event);
      }}
    />
  );
}
