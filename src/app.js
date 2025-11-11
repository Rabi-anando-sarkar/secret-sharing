import express from 'express';
import cors from 'cors';
import { authRouter } from './routers/auth.routes.js';
import { fileRouter } from './routers/file.routes.js';

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(express.static('public'));

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/file', fileRouter);

export { app };