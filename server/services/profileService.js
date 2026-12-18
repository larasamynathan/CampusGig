// server/services/profileService.js

function computeStudentProfileCompletion(profile, user) {
  if (!profile) return 0;

  const checks = [
    Boolean(user?.name?.trim()),
    Boolean(user?.avatar),
    Boolean(profile.collegeName?.trim()),
    Boolean(profile.department?.trim()),
    Boolean(profile.degree?.trim()),
    Boolean(profile.year),
    Boolean(profile.bio?.trim() && profile.bio.trim().length >= 20),
    Array.isArray(profile.skills) && profile.skills.length > 0,
    Array.isArray(profile.interests) && profile.interests.length > 0,
    Array.isArray(profile.preferredCategories) && profile.preferredCategories.length > 0,
    Boolean(
      profile.portfolioLinks?.github ||
        profile.portfolioLinks?.linkedin ||
        profile.portfolioLinks?.website
    ),
    Boolean(profile.collegeEmailVerified || profile.verificationStatus === "verified"),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

function computeClientProfileCompletion(profile, user) {
  if (!profile) return 0;

  const checks = [
    Boolean(user?.name?.trim()),
    Boolean(profile.companyName?.trim()),
    Boolean(profile.logo || user?.avatar),
    Boolean(profile.industry?.trim()),
    Boolean(profile.description?.trim() && profile.description.trim().length >= 20),
    Boolean(profile.contactDetails?.email?.trim()),
    Boolean(profile.contactDetails?.city?.trim()),
    Boolean(profile.contactDetails?.website?.trim()),
  ];

  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

module.exports = {
  computeStudentProfileCompletion,
  computeClientProfileCompletion,
};
