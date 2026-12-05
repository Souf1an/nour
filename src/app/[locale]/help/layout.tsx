import { HelpNav } from "@/features/info/help-nav";

export default function HelpLayout({ children }: LayoutProps<"/[locale]/help">) {
  return (
    <div className="container-page grid gap-12 pt-12 pb-24 lg:grid-cols-12 lg:pt-20 lg:pb-36">
      <aside className="lg:col-span-3">
        <HelpNav />
      </aside>
      <div className="lg:col-span-8 lg:col-start-5">{children}</div>
    </div>
  );
}
