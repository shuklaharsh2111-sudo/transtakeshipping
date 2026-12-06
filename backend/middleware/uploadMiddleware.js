import fs from "fs";
import path from "path";
import multer from "multer";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PRODUCT_SHEETS_DIR = path.resolve(
  __dirname,
  "../uploads/product-sheets"
);

fs.mkdirSync(PRODUCT_SHEETS_DIR, { recursive: true });

const ALLOWED_EXTENSIONS = new Set([
  ".pdf",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".csv",
]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(PRODUCT_SHEETS_DIR, { recursive: true });
    cb(null, PRODUCT_SHEETS_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeName = `${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
    cb(null, safeName);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new Error(
        "Unsupported file format. Allowed: PDF, PNG, JPG, WEBP, DOC, DOCX, XLS, XLSX, CSV"
      )
    );
  }
  cb(null, true);
};

const uploader = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
}).single("productSheet");

export const uploadProductSheet = (req, res, next) => {
  uploader(req, res, (error) => {
    if (error) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Product sheet file size must be 10MB or less"
          : error.message || "Unable to upload product sheet";

      return res.status(400).json({
        success: false,
        message,
      });
    }
    next();
  });
};
