// server/services/cloudinaryService.js
const cloudinary = require("cloudinary").v2;
const { AppError } = require("../middleware/errorHandler");

function ensureCloudinaryConfigured() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new AppError(
      "Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.",
      503
    );
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  return cloudinary;
}

function uploadBuffer(buffer, options) {
  const client = ensureCloudinaryConfigured();
  return new Promise((resolve, reject) => {
    const stream = client.uploader.upload_stream(options, (err, result) => {
      if (err) {
        return reject(new AppError(`Cloudinary upload failed: ${err.message}`, 502));
      }
      return resolve(result);
    });
    stream.end(buffer);
  });
}

async function uploadAvatar(buffer, userId) {
  const result = await uploadBuffer(buffer, {
    folder: "campusgig/avatars",
    public_id: `avatar_${userId}`,
    overwrite: true,
    resource_type: "image",
    transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

async function uploadVerificationDocument(buffer, mimetype, userId) {
  const resourceType = mimetype === "application/pdf" ? "raw" : "image";
  const result = await uploadBuffer(buffer, {
    folder: "campusgig/verification_docs",
    public_id: `verify_${userId}_${Date.now()}`,
    resource_type: resourceType,
    type: "authenticated",
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType,
  };
}

function getSignedVerificationDocUrl(publicId, resourceType = "image") {
  if (!publicId) return null;
  const client = ensureCloudinaryConfigured();
  const expiresAt = Math.floor(Date.now() / 1000) + 300; // 5 minutes
  return client.url(publicId, {
    resource_type: resourceType,
    type: "authenticated",
    sign_url: true,
    expires_at: expiresAt,
    secure: true,
  });
}

async function uploadDeliverableFile(buffer, mimetype, contractId) {
  const isImage = mimetype.startsWith("image/");
  const resourceType = isImage ? "image" : "raw";
  const result = await uploadBuffer(buffer, {
    folder: `campusgig/deliverables/${contractId}`,
    public_id: `deliv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    resource_type: resourceType,
    type: "authenticated",
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType,
  };
}

async function uploadPortfolioImage(buffer, userId, kind = "project") {
  const result = await uploadBuffer(buffer, {
    folder: `campusgig/portfolio/${userId}`,
    public_id: `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    resource_type: "image",
    transformation: [{ width: 1400, height: 1050, crop: "limit", quality: "auto" }],
  });
  return {
    url: result.secure_url,
    publicId: result.public_id,
  };
}

async function deleteCloudinaryAsset(publicId, resourceType = "image") {
  if (!publicId) return;
  try {
    const client = ensureCloudinaryConfigured();
    await client.uploader.destroy(publicId, { resource_type: resourceType });
  } catch {
    // Non-fatal cleanup error
  }
}

module.exports = {
  uploadAvatar,
  uploadVerificationDocument,
  uploadDeliverableFile,
  uploadPortfolioImage,
  deleteCloudinaryAsset,
  getSignedVerificationDocUrl,
};
