import mongoose from 'mongoose';

const DB_NAME = 'ayodhya_restaurant_pos';

let connectPromise: Promise<typeof mongoose> | null = null;

function buildConnectionUri(rawUri: string): string {
  const url = new URL(rawUri);

  // Re-encode credentials through URL API to prevent double-encoding:
  // URL API decodes then re-encodes, so already-encoded chars stay correct
  // and unencoded special chars (e.g. @ in password) get encoded once.
  const username = decodeURIComponent(url.username);
  const password = decodeURIComponent(url.password);
  url.username = encodeURIComponent(username);
  url.password = encodeURIComponent(password);

  // Set the database name — replaces any existing path segment
  url.pathname = `/${DB_NAME}`;

  return url.toString();
}

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (connectPromise) {
    await connectPromise;
    return;
  }

  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error('MONGO_URI is not defined in environment variables');
  }

  const connectionUri = buildConnectionUri(uri);
  connectPromise = mongoose.connect(connectionUri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });

  try {
    await connectPromise;
    console.log(`MongoDB connected — database: ${DB_NAME}`);
  } catch (err) {
    connectPromise = null;
    throw err;
  }
}

export function getConnectionState(): 'connected' | 'disconnected' | 'connecting' | 'disconnecting' {
  const states: Record<number, 'connected' | 'disconnected' | 'connecting' | 'disconnecting'> = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] ?? 'disconnected';
}

export function getConnectedDbName(): string {
  return mongoose.connection.db?.databaseName ?? 'unknown';
}

export async function disconnectDatabase(): Promise<void> {
  connectPromise = null;
  await mongoose.connection.close();
  console.log('MongoDB connection closed');
}
