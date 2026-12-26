import { Rise } from "@/components/motion/rise";

type Props = {
  id: string;
  urdu: string;
  title: string;
  /** Headline weight rises scene by scene as the night gets deeper. */
  weight: number;
  className?: string;
};

export function SceneHeading({ id, urdu, title, weight, className = "" }: Props) {
  return (
    <div className={className}>
      <p lang="ur" dir="rtl" className="urdu w-fit text-[2.1rem] leading-none md:text-[3rem]">
        {urdu}
      </p>
      <Rise id={id} className="display scene-title" style={{ fontWeight: weight }}>
        {title}
      </Rise>
    </div>
  );
}
