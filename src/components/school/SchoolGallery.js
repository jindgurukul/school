import { connection } from "next/server";
import GalleryGrid from "@/components/sections/GalleryGrid";
import { getAlbumsWithPhotos, toPhotos } from "@/lib/schoolApi";

// Take photos from each album in turn, so the "All" view opens with a mix.
function interleave(groups) {
  const longest = Math.max(...groups.map((g) => g.length));
  return Array.from({ length: longest }, (_, i) => groups.map((g) => g[i]).filter(Boolean)).flat();
}

// Every photo from the admin panel's albums, with one filter per album.
export default async function SchoolGallery() {
  await connection(); // never bake the photos (or an API error) into the build

  const albums = await getAlbumsWithPhotos().catch(() => null);
  if (!albums?.length) {
    return (
      <p className="py-10 text-center text-muted">
        {albums ? "Photos will be added soon." : "Photos could not be loaded. Please try again in a few minutes."}
      </p>
    );
  }
  return <GalleryGrid items={interleave(albums.map(toPhotos))} categories={albums.map((a) => a.title)} />;
}
