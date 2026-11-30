import type { APIRoute } from 'astro';
import { GET as authGet } from '../../api/auth/[...slug]';

export const prerender = false;

export const GET: APIRoute = async (context) => {
  return authGet(context);
};
