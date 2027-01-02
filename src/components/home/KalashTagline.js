import { school } from "@/data/site";

function Kalash({ className = "" }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/images/kalash.png" alt="" width={128} height={128} className={`h-12 w-12 shrink-0 ${className}`} />
  );
}

// The Hindi tagline with a kalash on both sides.
export default function KalashTagline({ className = "" }) {
  return (
    <p className={`flex items-center gap-1 font-hindi ${className}`}>
      <Kalash className="-ml-2" />
      <span className="text-balance text-center">{school.taglineHi}</span>
      <Kalash />
    </p>
  );
}
