import { Suspense } from "react";
import PageHero from "@/components/ui/PageHero";
import EventsList from "@/components/school/EventsList";

export const metadata = {
  title: "Events",
  description: "Upcoming and past events at Gurukul Vidyapeeth, Jind.",
};

export default function EventsPage() {
  return (
    <>
      <PageHero image="/images/photos/dance-haryanvi.webp" title="School" highlight="Events" subtitle="Festivals, functions and celebrations at Gurukul Vidyapeeth." crumbs={[{ label: "Events" }]} />
      <section className="container-x py-20">
        <Suspense fallback={<p className="py-10 text-center text-muted">Loading events...</p>}>
          <EventsList />
        </Suspense>
      </section>
    </>
  );
}
