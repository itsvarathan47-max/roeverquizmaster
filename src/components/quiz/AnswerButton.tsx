import { cn } from '@/lib/utils';

interface AnswerButtonProps {
  option: {
    id: string;
    text: string;
    order: number;
  };
  isSelected: boolean;
  isCorrect: boolean | null;
  showResult: boolean;
  disabled: boolean;
  onClick: () => void;
}

const optionLabels = ['A', 'B', 'C', 'D'];

const optionColors = {
  default: [
    'bg-quiz-red hover:bg-quiz-red/90 active:scale-95',
    'bg-quiz-blue hover:bg-quiz-blue/90 active:scale-95',
    'bg-quiz-yellow hover:bg-quiz-yellow/90 active:scale-95',
    'bg-quiz-green hover:bg-quiz-green/90 active:scale-95',
  ],
  selected: 'ring-4 ring-foreground ring-offset-2 ring-offset-background scale-105',
  correct: 'bg-success ring-4 ring-success ring-offset-2 animate-pulse',
  incorrect: 'bg-destructive ring-4 ring-destructive ring-offset-2 opacity-70 animate-shake',
  disabled: 'opacity-50 cursor-not-allowed',
};

const AnswerButton = ({ 
  option, 
  isSelected, 
  isCorrect, 
  showResult, 
  disabled, 
  onClick 
}: AnswerButtonProps) => {
  const getButtonClass = () => {
    const baseClasses = 'w-full min-h-[80px] sm:min-h-[100px] p-4 rounded-xl font-bold text-lg sm:text-xl text-primary-foreground transition-all duration-200 flex items-center gap-4';
    
    if (showResult && isSelected) {
      if (isCorrect) {
        return cn(baseClasses, optionColors.correct);
      } else {
        return cn(baseClasses, optionColors.incorrect);
      }
    }
    
    if (disabled) {
      return cn(baseClasses, optionColors.default[option.order], optionColors.disabled);
    }
    
    return cn(
      baseClasses,
      optionColors.default[option.order],
      isSelected && optionColors.selected
    );
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={getButtonClass()}
    >
      <span className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-background/20 text-xl sm:text-2xl shrink-0">
        {optionLabels[option.order]}
      </span>
      <span className="flex-1 text-left break-words">{option.text}</span>
    </button>
  );
};

export default AnswerButton;
