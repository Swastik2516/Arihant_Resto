import type { MetadataRoute } from 'next';

const SITE_URL = 'https://arihant-resto.vercel.app';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/customer/login', '/customer/register', '/customer/forgot-password'],
        disallow: [
          '/dashboard/',
          '/customer/dashboard/',
          '/login',
          '/api/',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
