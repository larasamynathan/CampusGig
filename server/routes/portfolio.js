// server/routes/portfolio.js
const router = require("express").Router();
const { param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireStudent } = require("../middleware/auth");
const { uploadPortfolioImagesMiddleware } = require("../middleware/upload");
const {
  getMyPortfolio,
  getStudentPortfolio,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
} = require("../controllers/portfolioController");

router.get("/me", protect, requireStudent, getMyPortfolio);

router.get(
  "/student/:studentId",
  [param("studentId").isMongoId().withMessage("Invalid student ID")],
  validateRequest,
  getStudentPortfolio
);

router.post(
  "/",
  protect,
  requireStudent,
  uploadPortfolioImagesMiddleware(),
  createPortfolioItem
);

router.put(
  "/:id",
  protect,
  requireStudent,
  [param("id").isMongoId().withMessage("Invalid portfolio ID")],
  validateRequest,
  uploadPortfolioImagesMiddleware(),
  updatePortfolioItem
);

router.delete(
  "/:id",
  protect,
  requireStudent,
  [param("id").isMongoId().withMessage("Invalid portfolio ID")],
  validateRequest,
  deletePortfolioItem
);

module.exports = router;
