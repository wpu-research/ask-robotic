import type { ExamConfig } from './service'

/** Browser-safe policy. Only the stored session's explicit mode removes its time limit. */
export const isUntimed = (config: Pick<ExamConfig, 'projectMode'>): boolean => config.projectMode === 'mock'

export const durationLabel = (config: Pick<ExamConfig, 'projectMode'>, minutes: number, unit = 'min') =>
  isUntimed(config) ? 'No time limit' : `${minutes} ${unit}`
