import {
  Target,
  BookOpen,
  Dumbbell,
  HeartPulse,
  Brain,
  Code2,
  Coffee,
  Droplets,
  Moon,
  Sun,
  Timer,
  Sparkles,
  CheckCircle2,
  Flame,
  PenTool,
  Music,
} from 'lucide-react';

const ICON_MAP = {
  Target,
  BookOpen,
  Dumbbell,
  HeartPulse,
  Brain,
  Code2,
  Coffee,
  Droplets,
  Moon,
  Sun,
  Timer,
  Sparkles,
  CheckCircle2,
  Flame,
  PenTool,
  Music,
};

export function HabitIcon({ name, className = 'h-4 w-4' }) {
  const Icon = ICON_MAP[name] || Target;
  return <Icon className={className} />;
}

