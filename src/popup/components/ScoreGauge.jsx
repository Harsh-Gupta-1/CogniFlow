import React from 'react';
import { TriangleAlert } from 'lucide-react';
import { getScoreColor } from '../../shared/utils.js';

/** Sub-score dimension labels */
const SUB_SCORES = [
  { key: 'layoutClarity', label: 'Layout Clarity' },
  { key: 'languageGrade', label: 'Language Grade' },
  { key: 'distractionLoad', label: 'Distraction Load' },
  { key: 'sensoryWeight', label: 'Sensory Weight' },
];

/**
 * Returns a label based on the overall score value.
 * @param {number} score - Score between 0-100.
 * @returns {string} Human-readable label.
 */
function getScoreLabel(score) {
  if (score >= 70) return 'Good';
  if (score >= 40) return 'Needs Work';
  return 'Poor';
}

/**
 * Visual score display with circular arc gauge, sub-scores, and top issues.
 * @param {{ score: object|null, loading: boolean }} props
 */
export default function ScoreGauge({ score, loading }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="w-8 h-8 border-3 border-gray-200 border-t-cogni-purple rounded-full animate-spin" />
      </div>
    );
  }

  if (!score) {
    return (
      <div className="text-center py-6">
        <p className="text-xs text-gray-400">
          Activate CogniFlow to score this page
        </p>
      </div>
    );
  }

  const { overallScore } = score;
  const color = getScoreColor(overallScore);

  // SVG arc parameters
  const size = 120;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (overallScore / 100) * circumference;
  const offset = circumference - progress;

  return (
    <div className="mb-4">
      {/* Circular Gauge */}
      <div className="flex flex-col items-center mb-3">
        <svg width={size} height={size} className="-rotate-90">
          {/* Background arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={strokeWidth}
          />
          {/* Foreground arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 0.8s ease-out, stroke 0.3s ease',
            }}
          />
        </svg>
        {/* Score text overlay */}
        <div
          className="flex flex-col items-center justify-center"
          style={{ marginTop: -size / 2 - 16, marginBottom: size / 2 - 20 }}
        >
          <span className="text-2xl font-bold" style={{ color }}>
            {Math.round(overallScore)}
          </span>
          <span className="text-[10px] text-gray-400">/ 100</span>
        </div>

        {/* Score label */}
        <span
          className="text-xs font-medium mt-1"
          style={{ color }}
        >
          {getScoreLabel(overallScore)}
        </span>
      </div>

      {/* Sub-scores */}
      <div className="space-y-2 mb-3">
        {SUB_SCORES.map(({ key, label }) => {
          const value = score[key] ?? 0;
          const barColor = getScoreColor(value);

          return (
            <div key={key} className="flex items-center gap-2">
              <span className="text-[11px] text-gray-600 flex-1 truncate">
                {label}
              </span>
              <div className="w-20 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${value}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>
              <span className="text-[11px] text-gray-500 w-6 text-right font-medium">
                {Math.round(value)}
              </span>
            </div>
          );
        })}
      </div>

      {/* Top Issues */}
      {score.topIssues && score.topIssues.length > 0 && (
        <div>
          <h4 className="text-[10px] uppercase tracking-wider text-gray-400 font-medium mb-1.5">
            Top Issues
          </h4>
          <div className="space-y-1">
            {score.topIssues.map((issue, i) => (
              <div key={i} className="flex items-start gap-1.5">
                <TriangleAlert
                  size={14}
                  className="text-amber-500 flex-shrink-0 mt-0.5"
                />
                <span className="text-[11px] text-gray-600 leading-snug">
                  {issue}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
