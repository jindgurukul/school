import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import GalleryGrid from "@/components/sections/GalleryGrid";
import PageHero from "@/components/ui/PageHero";
import { formatDate, getAlbum } from "@/lib/schoolApi";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const album = await getAlbum(decodeURIComponent(slug)).catch(() => null);
  return { title: album?.title || "Album", description: album?.description || undefined };
}

async function AlbumDetail({ params }) {
  await connection();
  const { slug } = await params;

  let album;
  try {
    album = await getAlbum(decodeURIComponent(slug));
  } catch {
    return (
      <>
        <PageHero image="/images/photos/dance-haryanvi.webp" title="Album" crumbs={[{ label: "Photo Gallery", href: "/gallery" }]} />
        <p className="container-x py-20 text-center text-muted">This album could not be loaded. Please try again in a few minutes.</p>
      </>
    );
  }
  if (!album) notFound();

  const { title } = album;
  const subtitle = [album.event_date && formatDate(album.event_date), album.location].filter(Boolean).join(" · ");
  const photos = (album.images?.data ?? []).map((p) => ({
    slug: p.public_id,
    src: p.thumbnail_url,
    full: p.display_url,
    title: p.title || p.caption || title,
    category: title,
    w: p.width,
    h: p.height,
    download: p.can_download ? p.download_url : "",
  }));

  return (
    <>
      <PageHero image="/images/photos/dance-haryanvi.webp" title={title} subtitle={subtitle} crumbs={[{ label: "Photo Gallery", href: "/gallery" }, { label: title }]} />
      <section className="container-x py-20">
        {album.description && <p className="mx-auto mb-12 max-w-3xl whitespace-pre-line text-center text-lg leading-relaxed text-muted">{album.description}</p>}
        <GalleryGrid items={photos} filters={false} />
        <div className="mt-14 text-center">
          <Link href="/gallery" className="inline-flex items-center gap-2 px-6 py-3 font-semibold transition rounded-md bg-maroon-800 text-white hover:bg-maroon-700">
            <ArrowLeft className="h-4 w-4" /> All albums
          </Link>
        </div>
      </section>
    </>
  );
}

export default function AlbumPage({ params }) {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <AlbumDetail params={params} />
    </Suspense>
  );
}
