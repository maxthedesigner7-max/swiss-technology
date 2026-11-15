import { getImageProps, type ImageProps } from "next/image";

/**
 * A photo through the image optimizer, drawn as a plain `<img>`: the same
 * resized sources as `@/components/image`, but no client-side JavaScript, so
 * server-rendered lists (product cards, category tiles) stay light on phones.
 * Like that component, a photo from another site loads straight from it.
 * It has no `onLoad` and no placeholder; use `@/components/image` for those.
 */
export function StaticImage(props: ImageProps) {
  const remote = typeof props.src === "string" && /^https?:\/\//i.test(props.src);
  const { props: img } = getImageProps({ ...props, unoptimized: props.unoptimized ?? remote });
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- getImageProps supplies alt
  return <img {...img} />;
}
