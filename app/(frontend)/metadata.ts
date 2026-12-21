import type { Metadata } from 'next'

type PageDetails = {
  path: string
  title: string
  description: string
  image: string
  alt: string
}

export function pageMetadata({ path, title, description, image, alt }: PageDetails): Metadata {
  const images = [{ url: image, width: 1200, height: 630, alt }]
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      siteName: 'Tisacode',
      locale: 'en_GB',
      url: path,
      title,
      description,
      images,
    },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}
