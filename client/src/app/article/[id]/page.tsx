import { permanentRedirect } from "next/navigation";

// Every story now lives at one address: /full-coverage/[id].
// Old /article links (already shared on WhatsApp etc.) redirect there permanently, so nothing breaks
// and Google doesn't see the same story twice.
export default async function ArticleRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  permanentRedirect(`/full-coverage/${encodeURIComponent(id)}`);
}
