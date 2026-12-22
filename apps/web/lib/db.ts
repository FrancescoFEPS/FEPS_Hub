import { createDb } from '@feps/db';
export const db = createDb(process.env.DATABASE_URL!);
