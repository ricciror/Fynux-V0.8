// src/routes/auth.routes.ts
import { Router } from 'express';
import { register, login } from '../controllers/auth.controller';

const router = Router();

// Definisikan rute
router.post('/register', register);
router.post('/login', login);

export default router;