import type { Metadata } from 'next';
import { SHARE_DESCRIPTION, SHARE_IMAGE, SHARE_TITLE, siteOrigin } from '@/lib/site';

type ProposalPreview = {
  proposal?: {
    title?: string;
    message?: string;
    coverKey?: string;
    coverUrl?: string | null;
  };
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const api = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:4000';
  let title = SHARE_TITLE;
  let description = SHARE_DESCRIPTION;
  let image = SHARE_IMAGE;

  try {
    const res = await fetch(`${api}/api/v1/public/proposals/${id}`, { next: { revalidate: 60 } });
    if (res.ok) {
      const data = (await res.json()) as ProposalPreview;
      const proposal = data.proposal;
      if (proposal?.title) title = proposal.title;
      if (proposal?.message) description = proposal.message.replace(/\s+/g, ' ').slice(0, 180);
      if (proposal?.coverUrl) image = proposal.coverUrl;
      else if (proposal?.coverKey && !proposal.coverKey.startsWith('r2:')) {
        image = `/assets/img/${proposal.coverKey}-1600.webp`;
      }
    }
  } catch {
    /* keep the default preview */
  }

  const imageUrl = image.startsWith('http') ? image : `${siteOrigin()}${image}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: SHARE_TITLE,
      type: 'website',
      images: [{ url: imageUrl, width: 1600, height: 900, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default function FamilyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
