import dotenv from "dotenv"

dotenv.config({
    path: '.env'
})

import { PrismaClient } from '@prisma/client';
import { app } from "./app.js";

if(!process.env.PORT) {
    console.warn(`Warning: PORT not set in environment variables.`)
}

const prisma = new PrismaClient();

const startServer = async () => {
    try {
        console.log("Database connected succesfully!");

        const PORT = process.env.PORT || 8000

        app.listen(PORT, () => {
            console.log(`Server is running on port: ${PORT}`);
        })
    } catch (error) {
        console.error("Database Connection Failed:", error)
        await prisma.$disconnect();
        process.exit(1);
    } 
}

startServer();

process.on('SIGINT', async() => {
    await prisma.$disconnect();
    process.exit(0);
})