import 'dotenv/config';
import express from 'express';
import { connectDB } from './config/db.js';
import healthRouter from './routes/health.js';

const app = express();
const port = process.env.PORT || 4000;

app.use(express.json());
app.use('/api/health', healthRouter);

connectDB(process.env.MONGODB_URI)
    .then(() => {
        app.listen(port, () => {
            console.log(`Server running on http://localhost:${port}`);
        });
    })
    .catch((err) => {
        console.error('Database connection failed:', err.message);
        process.exit(1);
    });