import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/AsyncHandler.js";
import { uploadOnCloudinary } from "../utils/Cloudinary.js";
import { fileDecryption, fileEncryption } from "../utils/crypto.utils.js";
import { PrismaClient } from '@prisma/client';
import { compareEncryptedKey, hashEncryptedKey } from "../utils/Prisma.js";
import { nanoid } from "nanoid";
import fs from "fs";

const prisma = new PrismaClient();

const encryptFile = asyncHandler(async (req,res) => {
    const imageLocalPath = req.files?.image[0].path;

    if(!imageLocalPath) {
        throw new ApiError(
            400,
            `::: Image Upload Failed :::`
        )
    }

    const encryptedFile = await fileEncryption(imageLocalPath);

    if(!encryptedFile) {
        throw new ApiError(500, "File Encryption failed");
    }

    const {encryptedPath,fileName,key,iv} = encryptedFile

    const hashingEncryptionKey = await hashEncryptedKey(key);

    const fileUpload = await uploadOnCloudinary(encryptedPath);

    if (!fileUpload) {
        throw new ApiError(500, "File upload to Cloudinary failed");
    }

    const { secure_url: fileUrl, resource_type: mimeType } = fileUpload;


    const createFile = await prisma.file.create({
        data : {
            ownerId: req.user.id,
            fileName,
            fileUrl,
            mimeType,
            shortId: nanoid(12),
            encrypted: true,
            hashedEncryptedKey: hashingEncryptionKey,
            iv,
            expiresAt: new Date(Date.now() + 24*60*60*1000),
        }
    })

    if(!createFile) {
        throw new ApiError(500, "File upload to Database failed");
    }

    const ShareableUrl = `${process.env.BASE_URL}/api/v1/file/s/${createFile.shortId}`
    const combinedKey = `${key}:${iv}`;

    return res
            .status(201)
            .json(new ApiResponse(
                201,
                {combinedKey,ShareableUrl,createFile},
                "File Encrypted and uploaded"
            ))
})

const decryptFile = asyncHandler(async (req,res) => {
    const imageLocalPath = req.files?.image[0].path;

    if(!imageLocalPath) {
        throw new ApiError(
            400,
            `Image Upload Failed`
        )
    }

    const { shortId, combinedKey} = req.body;
    
    if ([shortId, combinedKey].some(field => !field?.trim())) {
        throw new ApiError(400, "All fields are required");
    }
    
    const [keyHex, ivHex] = combinedKey.split(":");

    const fileRecord = await prisma.file.findUnique({
        where: {
            shortId: shortId
        }
    })

    if (!fileRecord) {
        throw new ApiError(404, "File not found hereeee");
    }

    const keyCheck = await compareEncryptedKey(keyHex,fileRecord.hashedEncryptedKey)

    if(!keyCheck) {
        throw new ApiError(400, "Wrong key please check")
    }

    const decryptedFile = await fileDecryption(imageLocalPath,keyHex,ivHex)

    const { decryptedPath } = decryptedFile;

    if(!decryptedFile) {
        throw new ApiError(500, "File Decryption failed");
    }

    return res.download(decryptedPath, fileRecord.fileName, (err) => {
            fs.unlinkSync(decryptedPath);        // clean decrypted file after download
            fs.existsSync(imageLocalPath) && fs.unlinkSync(imageLocalPath); // clean uploaded file
    });

})

const customURL = asyncHandler(async (req,res) => {
    const { shortId } = req.params;

    console.log(typeof shortId, shortId);

    const result = await prisma.file.findUnique({ 
        where: { 
            shortId 
        } 
    });

    if(!result) {
        throw new ApiError(404, "Link not found!")
    }

    await prisma.file.update({
        where: { 
            shortId 
        },
        data: { 
            downloadCount: { 
                increment: 1 
        }}
    });

    return res.redirect(result.fileUrl)
})

export {
    encryptFile,
    decryptFile,
    customURL
}