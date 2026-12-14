import type { MetadataRoute } from 'next';

const SITE_URL = 'https://arihant-resto.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL,                              lastModified: new Date(), changeFrequency: 'weekly',  priority: 1   },
    { url: `${SITE_URL}/#menu`,                   lastModified: new Date(), changeFrequency: 'daily',   priority: 0.9 },
    { url: `${SITE_URL}/#about`,                  lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/#contact`,                lastModified: new Date(), changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/customer/login`,          lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${SITE_URL}/customer/register`,       lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.4 },
    { url: `${SITE_URL}/privacy-policy`,          lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.3 },
    { url: `${SITE_URL}/terms`,                   lastModified: new Date(), changeFrequency: 'yearly',  priority: 0.3 },
  ];
}
