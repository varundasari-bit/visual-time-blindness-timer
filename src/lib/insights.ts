import { FocusSession } from '../types';

/**
 * Computes a single calm, non-judgmental Pattern Note line from partial credits,
 * pause timings, overtime flow, and completed focus blocks.
 */
export function generateCalmInsight(sessions: FocusSession[]): string {
  if (sessions.length === 0) {
    return 'Complete or pause a session to gently discover your natural focus rhythm.';
  }

  const allPauses = sessions.flatMap((s) => s.pauseEvents ?? []);

  if (allPauses.length >= 2) {
    const reasonCounts = new Map<string, number>();
    let totalMinute = 0;

    for (const p of allPauses) {
      reasonCounts.set(p.reason, (reasonCounts.get(p.reason) ?? 0) + 1);
      totalMinute += p.minuteOffset;
    }

    let topReason = 'Needed a breath';
    let topCount = 0;
    for (const [reason, count] of reasonCounts.entries()) {
      if (count > topCount) {
        topCount = count;
        topReason = reason;
      }
    }

    const avgMin = Math.max(1, Math.round(totalMinute / allPauses.length));
    const suggestedBlock = Math.max(
      5,
      Math.min(60, Math.round((avgMin + 1) / 5) * 5 || avgMin)
    );

    return `Most pauses happen around minute ${avgMin} (${topReason.toLowerCase()}) — ${suggestedBlock}m blocks may feel lighter.`;
  }

  const partialSessions = sessions.filter((s) => s.status === 'partial');
  const completedSessions = sessions.filter((s) => s.status === 'completed');

  if (partialSessions.length >= 2) {
    const avgPartialMin = Math.max(
      1,
      Math.round(
        partialSessions.reduce((acc, s) => acc + s.actualMinutes, 0) /
          partialSessions.length
      )
    );
    const roundedBlock = Math.max(
      5,
      Math.round(avgPartialMin / 5) * 5 || avgPartialMin
    );
    return `You saved ${partialSessions.length} early sessions averaging ${avgPartialMin}m — ${roundedBlock}m blocks may fit comfortably.`;
  }

  const overtimeCount = sessions.filter((s) => (s.overtimeSeconds ?? 0) > 15).length;
  if (overtimeCount >= 2) {
    return `You naturally flowed past 00:00 on ${overtimeCount} blocks — hyperfocus momentum is serving you well.`;
  }

  if (completedSessions.length >= 2) {
    const startSmallCount = completedSessions.filter((s) => s.usedStartSmall).length;
    if (startSmallCount >= Math.ceil(completedSessions.length * 0.5)) {
      return `Start Small eased you into ${startSmallCount} completed sessions — gentle starts build steady flow.`;
    }
    const avgCompleted = Math.round(
      completedSessions.reduce((acc, s) => acc + s.actualMinutes, 0) /
        completedSessions.length
    );
    return `Your steady rhythm averages ${avgCompleted}m per completed block — keep blocks comfortable.`;
  }

  const latest = sessions[0];
  if (latest.status === 'partial') {
    return `You saved ${Math.max(1, Math.round(latest.actualMinutes))}m of partial credit — every anchored minute counts.`;
  }

  return `First ${Math.max(1, Math.round(latest.actualMinutes))}m anchor logged — one more session will surface your natural block sweet spot.`;
}

export function getTotalMinutesFocused(sessions: FocusSession[]): number {
  return Math.round(
    sessions.reduce((sum, s) => sum + (Number(s.actualMinutes) || 0), 0)
  );
}
