import React from 'react';

export interface PresetSelectorProps {
  selectedMinutes?: number;
  onSelectPreset?: (minutes: number) => void;
  isRunning?: boolean;
}

export const PresetSelector: React.FC<PresetSelectorProps> = () => {
  return null;
};

export default PresetSelector;
