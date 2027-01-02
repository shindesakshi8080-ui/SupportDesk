import { Router } from "express";
import * as userController from "../controllers/userController";
import { authenticate, requireAdmin } from "../middleware/authMiddleware";

const router = Router();

router.get("/", authenticate, requireAdmin, userController.getAllUsers);

export default router;