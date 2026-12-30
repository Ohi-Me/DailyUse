/** Plain reading text with its headings, lists and links. */
export function Prose({ children }: { children: React.ReactNode }) {
  return <div className="space-y-4 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc">{children}</div>;
}

export function ProsePage({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-semibold">{title}</h1>
      <p className="mt-3 mb-8 text-lg text-muted-foreground">{intro}</p>
      <Prose>{children}</Prose>
    </article>
  );
}
