import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { pool } from './db';

export const SESSION_COOKIE = 'session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days

export type Role = 'candidate' | 'employer';

export interface User {
	id: string;
	email: string;
	role: Role;
	name: string;
}

export async function hashPassword(password: string): Promise<string> {
	return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
	return bcrypt.compare(password, hash);
}

export async function createUser(email: string, password: string, role: Role, name: string): Promise<User> {
	const passwordHash = await hashPassword(password);
	const result = await pool.query<User>(
		`INSERT INTO users (email, password_hash, role, name)
		 VALUES ($1, $2, $3, $4)
		 RETURNING id, email, role, name`,
		[email.toLowerCase().trim(), passwordHash, role, name]
	);
	return result.rows[0];
}

export async function findUserByEmail(
	email: string
): Promise<(User & { password_hash: string }) | null> {
	const result = await pool.query<User & { password_hash: string }>(
		`SELECT id, email, role, name, password_hash FROM users WHERE email = $1`,
		[email.toLowerCase().trim()]
	);
	return result.rows[0] ?? null;
}

export async function createSession(userId: string): Promise<{ id: string; expiresAt: Date }> {
	const id = crypto.randomBytes(32).toString('hex');
	const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
	await pool.query(`INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)`, [
		id,
		userId,
		expiresAt
	]);
	return { id, expiresAt };
}

export async function getUserForSession(sessionId: string): Promise<User | null> {
	const result = await pool.query<User>(
		`SELECT u.id, u.email, u.role, u.name
		 FROM sessions s
		 JOIN users u ON u.id = s.user_id
		 WHERE s.id = $1 AND s.expires_at > now()`,
		[sessionId]
	);
	return result.rows[0] ?? null;
}

export async function destroySession(sessionId: string): Promise<void> {
	await pool.query(`DELETE FROM sessions WHERE id = $1`, [sessionId]);
}
