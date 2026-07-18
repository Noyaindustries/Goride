import { FAQ_ARTICLES, type FaqArticle } from "@/lib/customer-support/knowledge-base";
import type { FaqHit, SupportLocale } from "@/lib/customer-support/types";

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .split(/[^\p{L}\p{N}]+/u)
    .filter((t) => t.length > 1);
}

function scoreArticle(article: FaqArticle, locale: SupportLocale, tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const haystack = [
    article.question[locale],
    article.answer[locale],
    ...article.tags,
    article.categoryId,
  ]
    .join(" ")
    .toLowerCase();

  let score = 0;
  for (const t of tokens) {
    if (haystack.includes(t)) score += 2;
    for (const tag of article.tags) {
      if (tag.includes(t)) score += 1;
    }
  }
  return score;
}

export function searchFaq(locale: SupportLocale, query: string, limit = 8): FaqHit[] {
  const tokens = tokenize(query);
  const scored = FAQ_ARTICLES.map((article) => ({
    article,
    score: scoreArticle(article, locale, tokens),
  }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (scored.length === 0 && tokens.length === 0) {
    return FAQ_ARTICLES.slice(0, limit).map((article) => ({
      id: article.id,
      categoryId: article.categoryId,
      question: article.question[locale],
      answer: article.answer[locale],
      score: 0,
    }));
  }

  return scored.map(({ article, score }) => ({
    id: article.id,
    categoryId: article.categoryId,
    question: article.question[locale],
    answer: article.answer[locale],
    score,
  }));
}

export function faqContextForChat(locale: SupportLocale, query: string): string {
  const hits = searchFaq(locale, query, 4);
  if (hits.length === 0) return "";
  return hits
    .map((h, i) => `[${i + 1}] Q: ${h.question}\nR: ${h.answer}`)
    .join("\n\n");
}
