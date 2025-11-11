import crypto from 'crypto'
import fs from 'fs'
import path, { resolve } from 'path'

const algorithm = 'aes-256-cbc'

const fileEncryption = (filePath) => {
    const key = crypto.randomBytes(32)
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv(algorithm,key,iv)
    const input = fs.createReadStream(filePath)

    fs.mkdirSync("uploads", { recursive: true });
    const encryptedPath = path.join('uploads',`enc-${path.basename(filePath)}`);
    const output = fs.createWriteStream(encryptedPath)

    return new Promise((resolve,reject) => {
        input.pipe(cipher).pipe(output)

        output.on('finish', () => {

        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath)
        }

        resolve({
            encryptedPath,
            fileName: path.basename(encryptedPath),
            key: key.toString('hex'),
            iv: iv.toString('hex'),
        })
    })

        output.on("error", reject)
    })
}

const fileDecryption = (encryptedPath, keyHex, ivHex) => {
    const key = Buffer.from(keyHex, "hex")
    const iv = Buffer.from(ivHex, "hex")

    fs.mkdirSync("uploads", { recursive: true });
    const decryptedPath = path.join("uploads",`dec-${path.basename(encryptedPath).replace("enc-", "")}`);

    const decipher = crypto.createDecipheriv(algorithm,key,iv)
    const input = fs.createReadStream(encryptedPath)
    const output = fs.createWriteStream(decryptedPath)

    return new Promise((resolve,reject) => {
        input.pipe(decipher).pipe(output);

        const cleanUp = () => {
            if (fs.existsSync(decryptedPath)) fs.unlinkSync(decryptedPath);
        }

        input.on("error", (err) => { cleanUp(); reject(err); });
        decipher.on("error", (err) => { cleanUp(); reject(err); });
        output.on("error", (err) => { cleanUp(); reject(err); });

        output.on("finish", () => resolve({ decryptedPath }));
    })
}

export {
    fileEncryption,
    fileDecryption
}