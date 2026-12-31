import { Suspense } from "react";
import PageHero from "@/components/ui/PageHero";
import SectionHeading from "@/components/ui/SectionHeading";
import SchoolGallery from "@/components/school/SchoolGallery";

export const metadata = {
  title: "Photo Gallery",
  description: "Photo gallery — celebrations, cultural programmes, sports and campus life at Gurukul Vidyapeeth, Jind.",
};

export default function GalleryPage() {
  return (
    <>
      <PageHero image="/images/photos/dance-haryanvi.webp"
        title="Our Event"
        highlight="Gallery"
        subtitle="Moments of pride, joy and celebration at Gurukul Vidyapeeth."
        crumbs={[{ label: "Campus Life", href: "/facilities" }, { label: "Photo Gallery" }]}
      />
      <section className="py-20">
        <div className="container-x">
          <SectionHeading eyebrow="Captured Memories" title="Life at" highlight="Gurukul" />
          <Suspense fallback={<p className="py-10 text-center text-muted">Loading photos...</p>}>
            <SchoolGallery />
          </Suspense>
        </div>
      </section>
    </>
  );
}
