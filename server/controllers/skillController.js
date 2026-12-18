// server/controllers/skillController.js
const { Skill } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");

const getSkills = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (req.query.category) {
    filter.category = req.query.category;
  }
  const skills = await Skill.find(filter).sort({ category: 1, name: 1 });
  return sendSuccess(res, skills, "Skills fetched successfully");
});

const createSkill = asyncHandler(async (req, res) => {
  const { name, category } = req.body;
  const existing = await Skill.findOne({ name: new RegExp(`^${name}$`, "i") });
  if (existing) {
    throw new AppError("Skill already exists", 409);
  }
  const skill = await Skill.create({ name, category });
  return sendCreated(res, skill, "Skill created successfully");
});

module.exports = { getSkills, createSkill };
