import sanity from '@/shared/lib/sanity';
import { TourPage } from '@/router/tour';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getSEOData(slug);

  if (!data) {
    notFound();
  }

  return {
    metadataBase: new URL("https://fp.if.ua"),
    title: data.title.short,
    description: data.title.long,
    keywords: "паломництво, паломник, паломництва, паломництво зі Львова, паломництво з Івано-Франківська, паломництво з України, паломництво зі Львова, паломництво з Івано-Франківська, паломництво з України, паломництво зі Львова, паломництво з Івано-Франківська, паломництво з України, паломництво зі Львова, паломництво з Івано-Франківська, паломництво з України, паломництво зі Львова, паломництво з Івано-Франківська, паломництво з України, паломництво зі Львова, паломництво з Івано-Франківська, паломництво з України, паломництво зі Львова, паломництво з Івано-Франківська, паломництво з України",
    openGraph: {
      title: data.title.short,
      description: data.title.long,
      images: [
        {
          url: "/logo.png",
          width: 40,
          height: 40,
          alt: "Франківський Паломник",
        },
      ],
    }
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  return <TourPage slug={slug} />;
}

interface Tour {
  slug: string;
}

interface SEOData {
  title: {
    short: string;
    long: string;
  }
}

async function getSEOData(slug: string): Promise<SEOData | null> {
  const data = await sanity.fetch<SEOData | null>(`*[_type == "tour" && slug.current == $slug][0] {
      title,
    }`, { slug });

  return data;
}

export async function generateStaticParams(): Promise<Tour[]> {
  const data = await sanity.fetch<Tour[]>(`*[_type == "tour" && defined(slug.current)] {
      "slug": slug.current
    }`);

  return data.map((service) => ({
    slug: service.slug,
  }));
}
