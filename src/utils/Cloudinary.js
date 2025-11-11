import { v2 as cloudinary } from "cloudinary";
import fs from "fs"

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

const uploadOnCloudinary = async (localFilePath) => {
    try {
        if(!localFilePath) return null

        const response = await cloudinary.uploader.upload(localFilePath,{
            resource_type: 'auto',
            use_filename: true,
            unique_filename: true,
            folder: "secret_sharing"
        })

        try {
            if (fs.existsSync(localFilePath)) {
                fs.unlinkSync(localFilePath);
            }
        } catch (err) {
            console.error("Failed to delete local file after upload:", err);
        }

    return response;
    } catch {
        console.log(`::: File is not Uploaded in Cloudinary :::`);
        try {
            if (fs.existsSync(localFilePath)) {
                fs.unlinkSync(localFilePath);
            }
        } catch (delErr) {
            console.error("Failed to delete local file after failed upload:", delErr);
        }
        return null;
    }
}

export {
    uploadOnCloudinary
}