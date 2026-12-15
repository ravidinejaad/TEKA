import { MongoClient } from 'mongodb';
import dotenv from 'dotenv';

dotenv.config();

const mongoUri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || 'teka_db';

let client = null;
let dbInstance = null;

/**
 * Connect to MongoDB Atlas and verify with ping
 */
export async function initializeDatabase() {
  if (dbInstance) return dbInstance;

  if (!mongoUri) {
    throw new Error('MONGODB_URI is not configured in environment variables');
  }

  try {
    client = new MongoClient(mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
    await client.connect();
    dbInstance = client.db(dbName);
    await dbInstance.command({ ping: 1 });
    console.log(`✅ MongoDB Atlas connection successful (db: ${dbName})`);
    return dbInstance;
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    throw error;
  }
}

/**
 * Get active MongoDB Db instance
 */
export function getDb() {
  if (!dbInstance) {
    throw new Error('Database has not been initialized. Call initializeDatabase() first.');
  }
  return dbInstance;
}

/**
 * Get a MongoDB collection by name
 */
export function col(name) {
  return getDb().collection(name);
}

/**
 * Generate next auto-increment numeric ID from counters collection
 */
export async function getNextSequence(sequenceName, session = null) {
  const options = { upsert: true, returnDocument: 'after' };
  if (session) options.session = session;

  const result = await col('counters').findOneAndUpdate(
    { _id: sequenceName },
    { $inc: { seq: 1 } },
    options
  );
  return result.seq;
}

/**
 * Execute callback inside a MongoDB multi-document transaction
 */
export async function transaction(callback) {
  if (!client) {
    throw new Error('MongoClient has not been initialized.');
  }
  const session = client.startSession();
  let output;
  try {
    await session.withTransaction(async () => {
      output = await callback(session);
    });
    return output;
  } finally {
    await session.endSession();
  }
}

/**
 * Escape special regex characters for safe LIKE-style search
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Gracefully close MongoDB connection
 */
export async function closeDatabase() {
  if (client) {
    await client.close();
    client = null;
    dbInstance = null;
  }
}

export default {
  initializeDatabase,
  getDb,
  col,
  getNextSequence,
  transaction,
  escapeRegex,
  closeDatabase,
};
