import type { APIRoute } from 'astro';
import { businessConfig } from '../config/business';
import { christmas2026, christmasIsOpen } from '../data/christmas';

const pages = [
  '/',
  '/menu/',
  '/cinnamon-rolls-austin/',
  '/cookies-austin/',
  '/about/',
  '/visit/',
  '/preorder/',
  ...(christmasIsOpen() ? [christmas2026.path] : []),
  '/order/',
];

export const GET: APIRoute = () => {
  const urls = pages.map((path) => `  <url><loc>${businessConfig.siteUrl}${path}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
