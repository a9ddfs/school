export interface CatalogListItem {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  order: number;
}

export interface CatalogQuestionOption {
  key: string;
  text: string;
  order: number;
}

export interface CatalogQuestionItem {
  id: string;
  text: string;
  type: string;
  options: CatalogQuestionOption[];
  classification: {
    status: string;
    gradeId: string;
    trackId?: string | null;
    subjectId: string;
    unitId?: string | null;
    lessonId?: string | null;
  };
  source: {
    legacySubjectId: string;
    modelNumber?: string | null;
    modelCode?: string | null;
    sourceReference?: string | null;
  };
}

export interface PaginatedCatalogQuestions {
  page: number;
  limit: number;
  total: number;
  items: CatalogQuestionItem[];
}
