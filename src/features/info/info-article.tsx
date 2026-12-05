import type { ReactNode } from "react";
import type { InfoPage } from "@/content/pages";

/** Long-form information page: display title, intro, then headed sections. */
export function InfoArticle({ page, children }: { page: InfoPage; children?: ReactNode }) {
  return (
    <article className="max-w-2xl">
      <h1 className="text-display text-[clamp(2.75rem,6vw,4.5rem)]">{page.title}</h1>
      <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{page.intro}</p>
      {children}
      {page.sections.map((section) => (
        <section key={section.heading} className="mt-12">
          <h2 className="label-caps">{section.heading}</h2>
          {section.paragraphs.map((paragraph) => (
            <p key={paragraph} className="mt-4 leading-relaxed">
              {paragraph}
            </p>
          ))}
        </section>
      ))}
    </article>
  );
}
