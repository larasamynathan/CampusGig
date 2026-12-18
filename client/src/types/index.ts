export type UserRole = "student" | "client" | "admin";

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string | null;
  phone?: string | null;
  isActive?: boolean;
  isEmailVerified?: boolean;
}

export interface CategoryItem {
  label: string;
  value: string;
  color: string;
  emoji: string;
  count?: string;
}

export interface BudgetRange {
  label: string;
  min: number;
  max: number | null;
}

export interface PortfolioImage {
  url: string;
  publicId?: string;
}

export interface PortfolioProject {
  _id: string;
  student: string;
  title: string;
  description: string;
  category: string;
  technologies: string[];
  skills?: string[];
  completionDate?: string | null;
  thumbnail?: PortfolioImage;
  screenshots: PortfolioImage[];
  sourceType: "platform_gig" | "college_project" | "personal_project";
  githubUrl?: string;
  liveUrl?: string;
  projectUrl?: string;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewItem {
  _id: string;
  gig?: { _id: string; title: string; category?: string } | string;
  contract?: { _id: string; contractCode?: string; agreedPrice?: number; completedAt?: string } | string;
  reviewer?: { _id: string; name: string; email?: string; avatar?: string | null };
  reviewee?: { _id: string; name: string; email?: string; avatar?: string | null };
  rating: number;
  communicationRating?: number;
  qualityRating?: number;
  professionalismRating?: number;
  timelinessRating?: number;
  feedback: string;
  status: "published" | "hidden";
  moderationNote?: string;
  createdAt: string;
}

export interface ReviewSummary {
  averageRating: number;
  totalReviews: number;
  breakdown: Record<number, number>;
  aspectAverages: {
    communication: number;
    quality: number;
    professionalism: number;
    timeliness: number;
  };
}
