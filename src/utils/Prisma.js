import jwt from 'jsonwebtoken';
import bcrypt, { hash } from 'bcrypt';

const hashPassword = async (password) => {
    const saltRounds = 10;
    return await bcrypt.hash(password,saltRounds)
}

const comparePassword = async (password, hashPassword) => {
    return await bcrypt.compare(password,hashPassword)
}

const hashEncryptedKey = async (encryptionKey) => {
    const saltRounds = 10;
    return await bcrypt.hash(encryptionKey,saltRounds)
}

const compareEncryptedKey = async (encryptedKey, hashedEncryptedKey) => {
    return await bcrypt.compare(encryptedKey, hashedEncryptedKey)
}

const generateAccessToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
            email: user.email,
            username: user.username
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY
        }
    )
}

const generateRefreshToken = (user) => {
    return jwt.sign(
        {
            id: user.id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY
        }
    )
}

export {
    hashPassword,
    comparePassword,
    generateAccessToken,
    generateRefreshToken,
    hashEncryptedKey,
    compareEncryptedKey
}