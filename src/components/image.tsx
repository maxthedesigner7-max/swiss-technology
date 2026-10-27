import NextImage, { type ImageProps } from "next/image";

/**
 * `next/image` for this shop. Our own files (`/products`, `/media`, …) go
 * through the image optimizer; a photo pasted from another site loads straight
 * from that site instead. That lets next.config.ts allow no remote hosts, so
 * the optimizer can't be used to fetch and resize arbitrary images.
 */
export default function Image(props: ImageProps) {
  const remote = typeof props.src === "string" && /^https?:\/\//i.test(props.src);
  return <NextImage {...props} unoptimized={props.unoptimized ?? remote} />;
}
