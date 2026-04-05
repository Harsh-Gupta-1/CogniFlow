import React from 'react';
import { Zap, Target, BookOpen, Settings2 } from 'lucide-react';
import { PROFILE_DESCRIPTIONS } from '../../shared/constants.js';

/** Icon map for each profile */
const PROFILE_ICONS = {
  ADHD: Zap,
  Autism: Target,
  Dyslexia: BookOpen,
  Custom: Settings2,
};

/** Profile keys in display order */
const PROFILES = ['ADHD', 'Autism', 'Dyslexia', 'Custom'];

/**
 * Profile selector with four cards in a 2×2 grid.
 * @param {{ currentProfile: string, onProfileChange: (profile: string) => void }} props
 */
export default function ModeSelector({ currentProfile, onProfileChange }) {
  return (
    <div className="grid grid-cols-2 gap-2 mb-4">
      {PROFILES.map((profile) => {
        const Icon = PROFILE_ICONS[profile];
        const isSelected = currentProfile === profile;

        return (
          <button
            key={profile}
            onClick={() => onProfileChange(profile)}
            className={`flex flex-col items-start p-3 rounded-xl border transition-all duration-200 cursor-pointer text-left ${isSelected
              ? 'border-cogni-purple bg-cogni-purple-light'
              : 'border-gray-200 hover:border-gray-300 bg-white'
              }`}
          >
            <Icon
              size={20}
              className={`mb-1.5 ${isSelected ? 'text-cogni-purple' : 'text-gray-400'
                }`}
            />
            <span
              className={`text-sm font-semibold ${isSelected ? 'text-cogni-purple' : 'text-gray-800'
                }`}
            >
              {profile}
            </span>
            <span className="text-[11px] text-gray-500 leading-tight mt-0.5">
              {PROFILE_DESCRIPTIONS[profile]}
            </span>
          </button>
        );
      })}
    </div>
  );
}
