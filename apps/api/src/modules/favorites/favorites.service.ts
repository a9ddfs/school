import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FavoriteQuestionStatus, prisma } from '@question-bank/database';
import type { AuthenticatedUser } from '../auth/types/auth.types.js';
import type {
  FavoritesQueryDto,
  UpdateFavoriteDto,
} from './dto/favorites.dto.js';

@Injectable()
export class FavoritesService {
  async list(user: AuthenticatedUser, query: FavoritesQueryDto) {
    const page = normalizePage(query.page);
    const limit = normalizeLimit(query.limit);
    const where = {
      userId: user.id,
      ...(query.status ? { status: query.status } : {}),
    };
    const [total, items] = await Promise.all([
      prisma.favoriteQuestion.count({ where }),
      prisma.favoriteQuestion.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: favoriteSelect,
      }),
    ]);
    return { page, limit, total, items: items.map(safeFavorite) };
  }

  async add(user: AuthenticatedUser, questionId: string) {
    const parsedQuestionId = await this.ensureQuestion(questionId);
    const favorite = await prisma.favoriteQuestion.upsert({
      where: {
        userId_questionId: { userId: user.id, questionId: parsedQuestionId },
      },
      update: { status: FavoriteQuestionStatus.ACTIVE },
      create: { userId: user.id, questionId: parsedQuestionId },
      select: favoriteSelect,
    });
    return safeFavorite(favorite);
  }

  async update(
    user: AuthenticatedUser,
    questionId: string,
    dto: UpdateFavoriteDto,
  ) {
    const parsedQuestionId = parseQuestionId(questionId);
    await this.ensureFavorite(user.id, parsedQuestionId);
    const favorite = await prisma.favoriteQuestion.update({
      where: {
        userId_questionId: { userId: user.id, questionId: parsedQuestionId },
      },
      data: { status: dto.status, notes: dto.notes },
      select: favoriteSelect,
    });
    return safeFavorite(favorite);
  }

  async remove(user: AuthenticatedUser, questionId: string) {
    const parsedQuestionId = parseQuestionId(questionId);
    await this.ensureFavorite(user.id, parsedQuestionId);
    await prisma.favoriteQuestion.delete({
      where: {
        userId_questionId: { userId: user.id, questionId: parsedQuestionId },
      },
    });
    return { status: 'ok' };
  }

  private async ensureQuestion(questionId: string) {
    const parsedQuestionId = parseQuestionId(questionId);
    const question = await prisma.questions.findUnique({
      where: { id: parsedQuestionId },
      select: { id: true },
    });
    if (!question) {
      throw new NotFoundException('Question was not found');
    }
    return parsedQuestionId;
  }

  private async ensureFavorite(userId: string, questionId: bigint) {
    const favorite = await prisma.favoriteQuestion.findUnique({
      where: { userId_questionId: { userId, questionId } },
      select: { id: true },
    });
    if (!favorite) {
      throw new NotFoundException('Favorite question was not found');
    }
  }
}

const favoriteSelect = {
  id: true,
  status: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  question: {
    select: {
      id: true,
      question_text: true,
      question_type: true,
    },
  },
} as const;

function safeFavorite(favorite: {
  id: string;
  status: FavoriteQuestionStatus;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
  question: { id: bigint; question_text: string; question_type: string };
}) {
  return {
    id: favorite.id,
    status: favorite.status,
    notes: favorite.notes,
    createdAt: favorite.createdAt,
    updatedAt: favorite.updatedAt,
    question: {
      id: favorite.question.id.toString(),
      text: favorite.question.question_text,
      type: favorite.question.question_type,
    },
  };
}

function parseQuestionId(questionId: string) {
  if (!/^\d+$/.test(questionId)) {
    throw new BadRequestException('Question id must be numeric');
  }
  return BigInt(questionId);
}

function normalizePage(page: number | undefined) {
  const value = Number(page ?? 1);
  return Number.isInteger(value) && value > 0 ? value : 1;
}

function normalizeLimit(limit: number | undefined) {
  const value = Number(limit ?? 20);
  if (!Number.isInteger(value) || value < 1) {
    return 20;
  }
  return Math.min(value, 100);
}
