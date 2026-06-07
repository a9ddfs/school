import { Injectable } from '@nestjs/common';
import { ProfileVisibility, prisma } from '@question-bank/database';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';

@Injectable()
export class ProfileService {
  async getMe(user: AuthenticatedUser) {
    return this.ensureProfile(user.id);
  }

  async updateMe(user: AuthenticatedUser, dto: UpdateProfileDto) {
    await this.ensureProfile(user.id);
    return prisma.studentProfile.update({
      where: { userId: user.id },
      data: {
        gradeId: dto.gradeId,
        trackId: dto.trackId,
        schoolName: dto.schoolName,
        governorate: dto.governorate,
        city: dto.city,
        bio: dto.bio,
        avatarUrl: dto.avatarUrl,
        visibility: dto.visibility,
        dailyGoalQuestions: dto.dailyGoalQuestions,
      },
      select: profileSelect,
    });
  }

  private async ensureProfile(userId: string) {
    return prisma.studentProfile.upsert({
      where: { userId },
      update: {},
      create: {
        userId,
        visibility: ProfileVisibility.PRIVATE,
        dailyGoalQuestions: 10,
      },
      select: profileSelect,
    });
  }
}

const profileSelect = {
  id: true,
  userId: true,
  gradeId: true,
  trackId: true,
  schoolName: true,
  governorate: true,
  city: true,
  bio: true,
  avatarUrl: true,
  visibility: true,
  dailyGoalQuestions: true,
  createdAt: true,
  updatedAt: true,
} as const;
