export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not defined in environment variables');
  return secret;
}

export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '30d';

export interface JwtPayload {
  sub: string;          // Manager _id
  username: string;
  role: string;
  tokenVersion: number;
}
