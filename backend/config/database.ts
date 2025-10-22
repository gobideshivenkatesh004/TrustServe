import mongoose from 'mongoose';

const connectDB = async (): Promise<void> => {
  try {
    const rawEnv = process.env.MONGODB_URI;
    const mongoURI = (rawEnv ?? 'mongodb://localhost:27017/trustserve')
      .trim()
      .replace(/^['"]|['"]$/g, ''); // strip accidental wrapping quotes

    // Validate scheme early for clearer error
    const hasValidScheme = mongoURI.startsWith('mongodb://') || mongoURI.startsWith('mongodb+srv://');
    if (!hasValidScheme) {
      console.error('Invalid MONGODB_URI. It must start with "mongodb://" or "mongodb+srv://"');
      console.error('Current value (masked):', mongoURI ? '***' : '<empty>');
      process.exit(1);
    }

    // Mask credentials for logs
    const masked = (() => {
      try {
        const url = new URL(mongoURI.replace('mongodb+srv://', 'https://').replace('mongodb://', 'http://'));
        if (url.username) url.username = '***';
        if (url.password) url.password = '***';
        return (mongoURI.startsWith('mongodb+srv://') ? 'mongodb+srv://' : 'mongodb://') + url.host + url.pathname;
      } catch {
        return 'mongodb://<masked>';
      }
    })();

    console.log('Attempting MongoDB connection to:', masked);

    const conn = await mongoose.connect(mongoURI);
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Database connection error');
    if (error instanceof Error) {
      console.error('Message:', error.message);
    }
    // Some drivers attach additional info
    // @ts-ignore
    if (error?.reason) console.error('Reason:', error.reason);
    // @ts-ignore
    if (error?.code) console.error('Code:', error.code);
    // @ts-ignore
    if (error?.errorLabels) console.error('Labels:', error.errorLabels);
    process.exit(1);
  }
};

export default connectDB;
