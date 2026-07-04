export type QuestionType = 'text' | 'tel' | 'choice';

export interface Question {
  id: string;
  label: string;
  placeholder?: string;
  type: QuestionType;
  options?: string[];
  optional?: boolean;
}

export const questions: Question[] = [
  {
    id: 'firstName',
    label: "What's your first name?",
    placeholder: 'Jane',
    type: 'text',
  },
  {
    id: 'lastName',
    label: 'Nice to meet you, {firstName}! And your last name?',
    placeholder: 'Smith',
    type: 'text',
  },
  {
    id: 'phone',
    label: "What's the best number to reach you?",
    placeholder: '+1 (555) 000-0000',
    type: 'tel',
  },
  {
    id: 'business',
    label: "What's your business called?",
    placeholder: 'Acme Inc.',
    type: 'text',
  },
  {
    id: 'role',
    label: 'What best describes your role?',
    type: 'choice',
    options: ['Founder / CEO', 'Executive', 'Manager', 'Individual Contributor'],
  },
  {
    id: 'referral',
    label: 'How did you find us?',
    type: 'choice',
    options: ['Referral', 'Social media', 'Google search', 'Other'],
  },
  {
    id: 'goal',
    label: "What's the main thing you're hoping to achieve?",
    placeholder: 'Describe your primary goal...',
    type: 'text',
  },
  {
    id: 'companySize',
    label: 'How many people are on your team?',
    type: 'choice',
    options: ['Just me', '2–10', '11–50', '50+'],
  },
  {
    id: 'budget',
    label: 'What budget range are you working with monthly?',
    type: 'choice',
    options: ['Under $1,000', '$1,000–$5,000', '$5,000–$20,000', '$20,000+'],
  },
  {
    id: 'challenge',
    label: "What's your biggest challenge right now?",
    placeholder: 'Be specific — we read every answer',
    type: 'text',
  },
  {
    id: 'success',
    label: 'What does success look like for you in 90 days?',
    placeholder: 'Paint the picture...',
    type: 'text',
  },
  {
    id: 'extra',
    label: "Anything else you'd like us to know?",
    placeholder: 'Optional — skip if nothing comes to mind',
    type: 'text',
    optional: true,
  },
];
