import mongoose from 'mongoose';

export async function connectDB(uri) {
    if (!uri) {
        throw new Error('MONGODB_URI is missing. Check server/.env');
    }
    await mongoose.connect(uri);
    console.log(`Database connected: ${mongoose.connection.name}`);
}