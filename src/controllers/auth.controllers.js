import { PrismaClient } from '@prisma/client';
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/AsyncHandler.js";
import { generateAccessToken, generateRefreshToken, comparePassword, hashPassword } from "../utils/Prisma.js";
import { ApiResponse } from "../utils/ApiResponse.js";

const prisma = new PrismaClient();

const generateRefreshAndAccessTokens = async (userId) => {
    const user = await prisma.user.findUnique({
        where: {
            id: userId
        }
    })

    const accessToken = generateAccessToken(user)
    const refreshToken = generateRefreshToken(user)

    const updatedUser = await prisma.user.update({
        where: {
            id: userId
        },
        data: {
            refreshToken
        }
    })

    return {
        accessToken,
        refreshToken,
        updatedUser
    }
}

const registerUser = asyncHandler(async (req,res) => {
    const {
        username,
        email,
        password
    } = req.body;

    if(
        [username,email,password].some((field) => (field?.trim() === ''))
    ) {
        throw new ApiError(
            400,
            'All fields are required!'
        )
    }

    const existingUser = await prisma.user.findUnique(
        {
            where: {
                email
            }
        }
    )

    if (existingUser) {
        throw new ApiError(
            400,
            "User already exists"
        )
    }

    const lowerUsername = username.toLowerCase(); 
    const hashedPass = await hashPassword(password)

    const newUser = await prisma.user.create({
        data : {
            username: lowerUsername,
            email,
            password: hashedPass
        }
    })

    if(!newUser) {
        throw new ApiError(
            500,
            "User not created!"
        )
    }

    return res
            .status(201)
            .json(new ApiResponse(
                201,
                newUser,
                "User Registered"
            ))
})

const signIn = asyncHandler(async (req,res) => {
    const { 
        identifier, 
        password 
    } = req.body;

    if (!password?.trim()) {
        throw new ApiError(400, 'Password is required!');
    }

    if (!identifier?.trim()) {
        throw new ApiError(400, 'Either username or email is required!');
    }

    const checkUser = await prisma.user.findUnique({
        where: identifier.includes("@")
            ? { email: identifier.toLowerCase() } 
            : { username: identifier.toLowerCase() }
    })

    if (!checkUser) {
        throw new ApiError(404, "User does not exist!");
    }

    const checkPassword = await comparePassword(password,checkUser.password)

    if (!checkPassword) {
        throw new ApiError(400, 'Password is required!');
    }

    const {accessToken,refreshToken,updatedUser} = await generateRefreshAndAccessTokens(checkUser.id)

    const { password: _, ...safeUser } = updatedUser;

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
            .status(200)
            .cookie("accessToken", accessToken, options)
            .cookie("refreshToken", refreshToken, options)
            .json(
                new ApiResponse(
                    200,
                    {
                        user: safeUser
                    },
                    "User sign in succesfull"
                )
            )
})

const signOut = asyncHandler(async (req,res) => {
    await prisma.user.update({
        where: {
            id: req.user.id
        }, 
        data: {
            refreshToken: null
        }
    })

    const options = {
        httpOnly: true,
        secure:true
    }

    return res
            .status(200)
            .clearCookie('accessToken',options)
            .clearCookie('refreshToken',options)
            .json(
                new ApiResponse(
                    200,
                    {},
                    "User Signed out successfully"
                )
            )
})

const deleteUser = asyncHandler(async (req,res) => {
    await prisma.user.delete({
        where: {
            id: req.user.id
        }
    })

    const options = {
        httpOnly: true,
        secure:true
    }

    return res
            .status(200)
            .clearCookie('accessToken',options)
            .clearCookie('refreshToken',options)
            .json(
                new ApiResponse(
                    200,
                    {},
                    "User deleted succesfully"
                )
            )
})

export {
    registerUser,
    signIn,
    signOut,
    deleteUser
}