import Link from "next/link";
import { ArrowRight, GraduationCap, Landmark, School } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import SmartImage from "@/components/ui/SmartImage";
import SectionHeading from "@/components/ui/SectionHeading";
import { keyPeople } from "@/data/keyPeople";

const icons = { GraduationCap, Landmark, School };

export default function KeyPeople() {
  return (
    <section id="key-people" className="bg-ivory py-24">
      <div className="container-x">
        <SectionHeading eyebrow="School Administration" title="Manager, Principal &" highlight="Junior Wing" />
        <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {keyPeople.map((p, i) => {
            const Icon = icons[p.icon];
            return (
              <Reveal key={p.id} delay={i * 0.1} className="h-full">
                <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-cream card-lift">
                  <SmartImage src={p.image} alt={p.name || p.role} label={p.role} variant="light" className="aspect-[4/5]" imgClassName="object-top" />
                  <div className="flex flex-1 flex-col border-t-2 border-gold-500 p-6 text-center">
                    <h3 className="flex items-center justify-center gap-2 text-xl font-semibold text-maroon-900">
                      <Icon className="h-5 w-5 text-saffron-600" aria-hidden="true" /> {p.role}
                    </h3>
                    {p.name && <p className="mt-1 font-semibold text-saffron-600">{p.name}</p>}
                    <ul className="mt-3 space-y-1 text-sm leading-6 text-muted">
                      {p.lines.map((l) => <li key={l}>{l}</li>)}
                    </ul>
                    {p.href && (
                      <Link href={p.href} className="mt-auto inline-flex items-center justify-center gap-2 pt-4 text-sm font-bold text-saffron-600 hover:text-maroon-800">
                        Read message <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
