import { Router } from 'express'
import { deleteUser, registerUser, signIn, signOut } from '../controllers/auth.controllers.js';
import multer from 'multer';
import { authentication } from '../middlewares/auth.middleware.js';


const upload = multer({ dest: 'uploads/' });

export const authRouter = Router();

authRouter.route("/register").post(upload.none(),registerUser)
authRouter.route("/sign-in").post(upload.none(),signIn)
authRouter.route("/sign-out").post(authentication,signOut)
authRouter.route("/delete-user").delete(authentication,deleteUser)