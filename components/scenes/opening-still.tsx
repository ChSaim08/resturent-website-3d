import { getImageProps } from "next/image";
import tall from "@/public/images/hero-tall.jpg";
import wide from "@/public/images/hero-wide.jpg";

/** A picture of the 3D rooftop. It holds the place until the real one runs, and stays where it cannot. */
export function OpeningStill() {
  const common = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const { props: { srcSet } } = getImageProps({ ...common, src: tall });
  const { props } = getImageProps({ ...common, src: wide });
  return (
    <picture className="opening-still">
      <source media="(max-aspect-ratio: 85/100)" srcSet={srcSet} sizes="100vw" />
      <img {...props} alt="" />
    </picture>
  );
}
