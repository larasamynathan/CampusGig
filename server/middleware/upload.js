// server/middleware/upload.js
const multer = require("multer");
const { AppError } = require("./errorHandler");

const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
const DOC_MIME_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const DELIVERABLE_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/zip",
  "application/x-zip-compressed",
  "multipart/x-zip",
  "image/png",
  "image/jpeg",
];

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_DELIVERABLE_BYTES = 10 * 1024 * 1024; // 10 MB

const storage = multer.memoryStorage();

function createUploader(allowedTypes, maxBytes, label, isMulti = false) {
  const upload = multer({
    storage,
    limits: { fileSize: maxBytes },
    fileFilter: (_req, file, cb) => {
      if (!allowedTypes.includes(file.mimetype)) {
        return cb(
          new AppError(
            `Invalid ${label} file type (${file.mimetype}). Allowed: ${allowedTypes.join(", ")}.`,
            400
          )
        );
      }
      cb(null, true);
    },
  });

  return (fieldName, maxCount = 5) => (req, res, next) => {
    const handler = isMulti
      ? upload.array(fieldName, maxCount)
      : upload.single(fieldName);

    handler(req, res, (err) => {
      if (!err) return next();
      if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
        const mb = Math.round(maxBytes / (1024 * 1024));
        return next(
          new AppError(`${label} file is too large. Max allowed size is ${mb} MB.`, 400)
        );
      }
      return next(err);
    });
  };
}

const uploadAvatarMiddleware = createUploader(IMAGE_MIME_TYPES, MAX_AVATAR_BYTES, "Image");
const uploadDocumentMiddleware = createUploader(
  DOC_MIME_TYPES,
  MAX_DOC_BYTES,
  "Verification document"
);
const uploadDeliverablesMiddleware = createUploader(
  DELIVERABLE_MIME_TYPES,
  MAX_DELIVERABLE_BYTES,
  "Deliverable",
  true
);

const MAX_PORTFOLIO_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
const portfolioUpload = multer({
  storage,
  limits: { fileSize: MAX_PORTFOLIO_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_MIME_TYPES.includes(file.mimetype)) {
      return cb(
        new AppError(
          `Invalid portfolio image type (${file.mimetype}). Allowed: ${IMAGE_MIME_TYPES.join(", ")}.`,
          400
        )
      );
    }
    cb(null, true);
  },
});

const uploadPortfolioImagesMiddleware = () => (req, res, next) => {
  const handler = portfolioUpload.fields([
    { name: "thumbnail", maxCount: 1 },
    { name: "screenshots", maxCount: 5 },
  ]);
  handler(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === "LIMIT_FILE_SIZE") {
      return next(
        new AppError("Portfolio image is too large. Max allowed size is 5 MB.", 400)
      );
    }
    return next(err);
  });
};

module.exports = {
  IMAGE_MIME_TYPES,
  DOC_MIME_TYPES,
  DELIVERABLE_MIME_TYPES,
  MAX_AVATAR_BYTES,
  MAX_DOC_BYTES,
  MAX_DELIVERABLE_BYTES,
  uploadAvatarMiddleware,
  uploadDocumentMiddleware,
  uploadDeliverablesMiddleware,
  uploadPortfolioImagesMiddleware,
};
