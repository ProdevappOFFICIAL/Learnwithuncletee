import { RichText } from './RichText';
import { SharedContentPanel } from './QuestionDisplay';
import { getQuestionFormat } from '../questionUtils';

/**
 * Student-facing question input for practice sets and CBT sessions.
 * Supports single choice, multiple-answer, fill-in-the-gap and written answers.
 */
export const QuestionAnswerInput = ({
  question,
  value,
  onChange,
  disabled = false,
}: {
  question: any;
  value: any;
  onChange: (value: any) => void;
  disabled?: boolean;
}) => {
  const format = getQuestionFormat(question);
  const isMultiple = format === 'MCQ_MULTIPLE';
  const isFill = format === 'FILL_BLANK';
  const isWritten = format === 'THEORY' || format === 'PRACTICAL';
  const selectedIndexes: number[] = isMultiple && Array.isArray(value) ? value.map(Number) : [];

  return (
    <div>
      {question.sharedContent && <SharedContentPanel shared={question.sharedContent} />}
      <RichText
        content={question.question}
        className="text-base font-extrabold leading-relaxed text-ink sm:text-lg"
        blankValues={isFill && value && typeof value === 'object' ? value : undefined}
        onBlankChange={
          isFill
            ? (id, next) => {
                if (disabled) return;
                const current = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
                onChange({ ...current, [id]: next });
              }
            : undefined
        }
        blankDisabled={disabled}
      />
      {question.diagramUrl && (
        <figure className="mt-3">
          <img
            src={question.diagramUrl}
            alt="Question diagram"
            className="max-h-72 w-auto max-w-full rounded border border-line bg-white object-contain p-1"
          />
        </figure>
      )}

      {!isFill && !isWritten && question.options.length > 0 && (
        <div className="mt-4 grid gap-2" role={isMultiple ? 'group' : 'radiogroup'} aria-label="Answer options">
          {question.options.map((option: string, optionIndex: number) => {
            const selected = isMultiple ? selectedIndexes.includes(optionIndex) : value === optionIndex;
            return (
              <button
                key={`${optionIndex}-${option}`}
                type="button"
                role={isMultiple ? 'checkbox' : 'radio'}
                aria-checked={selected}
                disabled={disabled}
                onClick={() => {
                  if (disabled) return;
                  if (isMultiple) {
                    const next = selected
                      ? selectedIndexes.filter((index) => index !== optionIndex)
                      : [...selectedIndexes, optionIndex].sort((a, b) => a - b);
                    onChange(next);
                  } else {
                    onChange(optionIndex);
                  }
                }}
                className={`flex min-h-12 items-start gap-3 rounded border px-4 py-3 text-left text-sm transition disabled:opacity-70 ${
                  selected
                    ? 'border-brand-500 bg-brand-50 font-bold text-brand-900 ring-1 ring-brand-500'
                    : 'border-line bg-white text-ink hover:border-brand-300 hover:bg-brand-50/40'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center border text-[11px] font-extrabold ${
                    isMultiple ? 'rounded' : 'rounded-full'
                  } ${selected ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-muted'}`}
                >
                  {String.fromCharCode(65 + optionIndex)}
                </span>
                <RichText content={option} className="min-w-0 flex-1 text-sm leading-relaxed" />
              </button>
            );
          })}
        </div>
      )}

      {isWritten && (
        <textarea
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          rows={6}
          placeholder="Write your answer here…"
          className="mt-4 w-full rounded border border-line bg-white px-4 py-3 text-sm text-ink outline-none focus:border-brand-500 disabled:opacity-70"
        />
      )}
    </div>
  );
};
