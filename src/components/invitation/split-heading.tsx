import { cn } from "@/lib/cn";

// Judul dua kata ("Wedding Event", "Wedding Gift"): kata kedua diberi jarak sedikit.
export function SplitHeading({ first, second, className }: { first: string; second: string; className?: string }) {
  return (
    <h2 className={cn("mb-[17px] block min-w-0 font-heading leading-[1.2] font-normal tracking-[-1px] normal-case", className)}>
      <span className="m-0 inline p-0 text-inherit [font-family:inherit]">{first}</span>
      <em className="m-0 ml-[.17em] inline p-0 text-inherit not-italic [font-family:inherit] before:content-['_']">{second}</em>
    </h2>
  );
}
