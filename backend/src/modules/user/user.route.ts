import { Router } from 'express';
import { auth } from '../../middlewares/auth.js';
import { uploadAvatar } from '../../middlewares/upload.js';
import { validateRequest } from '../../middlewares/validateRequest.js';
import * as userController from './user.controller.js';
import { updateProfileSchema } from './user.validation.js';

const router = Router();

router.use(auth);

router.get('/me', userController.getMe);
router.patch('/me', validateRequest(updateProfileSchema), userController.updateMe);
router.patch('/me/avatar', uploadAvatar, userController.updateAvatar);

export default router;
