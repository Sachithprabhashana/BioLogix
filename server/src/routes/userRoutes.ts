import { Router } from "express";
import multer from "multer";
import {
    createUser,
    getAllUsers,
    enrollFace,
    resetUserPassword,
    clearUserBiometrics,
} from "../controllers/userController";
import { authenticateToken, requireAdmin } from "../middleware/authMiddleware";

const router = Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/", authenticateToken, requireAdmin, getAllUsers);
router.post("/", authenticateToken, requireAdmin, createUser);
router.post(
    "/:employeeCode/enroll-face",
    authenticateToken,
    requireAdmin,
    upload.single("image"),
    enrollFace
);
router.patch(
    "/:employeeCode/reset-password",
    authenticateToken,
    requireAdmin,
    resetUserPassword
);
router.delete(
    "/:employeeCode/biometrics",
    authenticateToken,
    requireAdmin,
    clearUserBiometrics
);

export default router;