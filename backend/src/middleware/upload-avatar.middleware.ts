import multer from "multer";
import os from "os";
import path from "path";
import fs from "fs";
import { AppError } from "../utils/app-error.js";

const uploadDir = path.join(
  process.env.VERCEL ? os.tmpdir() : process.cwd(),
  "uploads",
  "avatars",
);

try {
  fs.mkdirSync(uploadDir, { recursive: true });
} catch {
  // Serverless filesystems may be read-only at module load time.
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const safeExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext)
      ? ext
      : ".jpg";
    const userId = (req as { user?: { id?: string } }).user?.id || "user";
    cb(null, `${userId}-${Date.now()}${safeExt}`);
  },
});

const fileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  const ok = ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype);
  if (!ok) {
    return cb(
      new AppError(
        "Only JPG/PNG/WEBP images are allowed",
        400,
        "INVALID_FILE_TYPE",
      ),
    );
  }
  cb(null, true);
};

export const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
});
