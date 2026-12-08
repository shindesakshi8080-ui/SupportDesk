import type { NextFunction, Request, Response } from "express";
import * as userRepository from "../repositories/userRepository";

export async function getAllUsers(
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const users = await userRepository.getAllUsers();
        res.status(200).json({
            data: users,
            error: null,
            meta: {},
        });
    } catch (error) {
        next(error);
    }
}