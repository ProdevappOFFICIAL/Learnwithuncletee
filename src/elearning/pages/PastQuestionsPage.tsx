import { PageIntro } from '../components/ElearningBits';
import { PastQuestionsBrowser } from '../components/PastQuestionsBrowser';

const PastQuestionsPage = () => (
  <div>
    <PageIntro
      eyebrow="Past questions"
      title="Past questions by exam, year and topic"
      description="Browse JAMB, WAEC, NECO and other past questions with diagrams, answers, model answers and explanations."
    />
    <PastQuestionsBrowser showSubjectFilter />
  </div>
);

export default PastQuestionsPage;
