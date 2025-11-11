import { Router } from 'express'
import multer from 'multer';
import { customURL, decryptFile, encryptFile } from '../controllers/file.controllers.js';
import { authentication } from '../middlewares/auth.middleware.js';


const upload = multer({ dest: 'uploads/' });

export const fileRouter = Router();

fileRouter.route("/encrypt").post(upload.fields([
    {
        name: 'image',
        maxCount: 1
    }
]),authentication,encryptFile)

fileRouter.route("/decrypt").post(upload.fields([
    {
        name: 'image',
        maxCount: 1
    }
]),decryptFile)

fileRouter.route('/s/:shortId').get(customURL)