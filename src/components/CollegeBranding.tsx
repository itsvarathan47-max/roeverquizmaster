import { GraduationCap } from 'lucide-react';

interface CollegeBrandingProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  className?: string;
}

const CollegeBranding = ({ size = 'md', showTagline = true, className = '' }: CollegeBrandingProps) => {
  const sizes = {
    sm: {
      icon: 24,
      title: 'text-lg',
      tagline: 'text-xs',
    },
    md: {
      icon: 40,
      title: 'text-2xl',
      tagline: 'text-sm',
    },
    lg: {
      icon: 56,
      title: 'text-4xl',
      tagline: 'text-base',
    },
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="gradient-primary p-2 rounded-xl">
        <GraduationCap size={sizes[size].icon} className="text-primary-foreground" />
      </div>
      <div>
        <h1 className={`font-bold text-foreground ${sizes[size].title} leading-tight`}>
          THANTHAI HANS ROEVER
        </h1>
        {showTagline && (
          <p className={`text-muted-foreground ${sizes[size].tagline}`}>
            COLLEGE, PERAMBALUR • Live Quiz Platform
          </p>
        )}
      </div>
    </div>
  );
};

export default CollegeBranding;
