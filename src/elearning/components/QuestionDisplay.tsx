import { RichText } from './RichText';
import type { FillBlankConfig, MultiSelectConfig, SharedContentRef } from '../types';
import { getQuestionFormat, isAutoQuestion, isCorrectOption } from '../questionUtils';

export const SharedContentPanel = ({ shared }: { shared?: SharedContentRef | null }) => {
  if (!shared) return null;
  if (!shared.title?.trim() && !shared.body?.trim() && !shared.caption?.trim()) return null;
  return (
    <section className="mb-3 rounded border border-brand-200 bg-brand-50/60 p-3.5 sm:p-4">
      <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-700">Shared material</p>
      {shared.title && <h4 className="mt-1 font-display text-sm font-extrabold text-ink sm:text-base">{shared.title}</h4>}
      {shared.caption && <p className="mt-1 text-xs leading-relaxed text-muted">{shared.caption}</p>}
      {shared.body && <RichText content={shared.body} className="mt-2 text-sm leading-relaxed text-ink" />}
    </section>
  );
};

export const CorrectAnswerSummary = ({ question }: { question: any }) => {
  const format = getQuestionFormat(question);
  if (format === 'FILL_BLANK') {
    const config = (question?.answerConfig ?? {}) as FillBlankConfig;
    const blanks = Array.isArray(config.blanks) ? config.blanks : [];
    if (blanks.length === 0) return <p className="italic text-muted">No accepted answers saved for this question yet.</p>;
    return (
      <div className="space-y-1">
        {blanks.map((blank, index) => (
          <p key={blank.id}>
            <span className="font-extrabold">Blank {blank.id || index + 1}: </span>
            {(blank.accepted ?? []).join(' / ') || '—'}
          </p>
        ))}
      </div>
    );
  }
  if (format === 'MCQ_MULTIPLE') {
    const config = (question?.answerConfig ?? {}) as MultiSelectConfig;
    const indexes = (config.correctIndexes ?? []).map(Number);
    if (indexes.length === 0) return <p className="italic text-muted">Correct options have not been marked yet.</p>;
    return (
      <div className="space-y-1">
        <p className="font-extrabold">
          Correct answers: {indexes.map((index) => String.fromCharCode(65 + index)).join(', ')}
        </p>
        {indexes.map((index) => (
          <div key={index} className="flex items-start gap-1.5">
            <span className="font-extrabold">{String.fromCharCode(65 + index)}.</span>
            <RichText content={question?.options?.[index] ?? ''} className="min-w-0 flex-1 text-xs" />
          </div>
        ))}
      </div>
    );
  }
  const answer = typeof question?.answer === 'number' ? question.answer : typeof question?.answerIndex === 'number' ? question.answerIndex : null;
  if (answer === null) return <p className="italic text-muted">Answer not available for this question.</p>;
  return (
    <div>
      <span className="font-extrabold">Correct answer: {String.fromCharCode(65 + answer)}.</span>
      <RichText content={question?.options?.[answer] ?? ''} className="mt-0.5 text-xs" />
    </div>
  );
};

export const questionIsAuto = isAutoQuestion;
export const questionIsCorrectOption = isCorrectOption;
