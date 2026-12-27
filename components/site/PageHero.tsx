export default function PageHero({
  chip,
  title,
  description,
  wide,
}: {
  chip: string;
  title: string;
  description: string;
  /** Selaraskan dengan konten selebar max-w-6xl */
  wide?: boolean;
}) {
  return (
    <section className={`mx-auto ${wide ? "max-w-6xl" : "max-w-5xl"} px-5 pt-7 pb-6 sm:px-4 sm:pt-10 sm:pb-8`}>
      <p className="eyebrow enter" style={{ "--i": 0 } as React.CSSProperties}>
        {chip}
      </p>
      <h1 style={{ "--i": 1 } as React.CSSProperties} className="enter mt-3 font-display text-[2.15rem] leading-[1.1] font-semibold sm:mt-4 sm:text-5xl tracking-tight text-navy-800">{title}</h1>
      <p style={{ "--i": 2 } as React.CSSProperties} className="enter mt-3 max-w-2xl font-serif text-[16px] leading-[1.65] text-ink/70 sm:mt-4 sm:text-lg sm:leading-relaxed">{description}</p>
    </section>
  );
}
