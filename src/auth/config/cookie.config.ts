
import type { CookieOptions } from 'express';

export const ADMIN_SESSION_COOKIE = 'erp_session';

export const ADMIN_COOKIE_OPTIONS: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
};
