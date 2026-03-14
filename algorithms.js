// ──────────────────────────────────────────────
// CPU Scheduling Algorithm Implementations
// Ported from the reference TypeScript source
// Each returns a flat array of Process objects:
//   { process_id, arrival_time, burst_time, background }
// Idle gaps use process_id = -1, arrival_time = -1
// ──────────────────────────────────────────────

/**
 * First Come First Serve (FCFS)
 */
function firstComeFirstServe(processes) {
  const sorted = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);
  const result = [];
  let currentTime = 0;

  for (let i = 0; i < sorted.length; i++) {
    const p = sorted[i];
    if (p.arrival_time > currentTime) {
      result.push({
        process_id: -1,
        arrival_time: -1,
        burst_time: p.arrival_time - currentTime,
        background: 'transparent'
      });
      currentTime = p.arrival_time;
    }
    result.push({ ...p });
    currentTime += p.burst_time;
  }
  return result;
}

/**
 * Shortest Job First (SJF) — Non-preemptive
 */
function shortestJobFirst(processes) {
  const sorted = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);
  const result = [];
  const available = [];
  let currentTime = 0;
  let index = 0;

  while (index < sorted.length || available.length > 0) {
    while (index < sorted.length && sorted[index].arrival_time <= currentTime) {
      available.push(sorted[index]);
      index++;
    }

    if (available.length > 0) {
      available.sort((a, b) => a.burst_time - b.burst_time);
      const next = available.shift();
      result.push({ ...next, arrival_time: currentTime });
      currentTime += next.burst_time;
    } else {
      const next = sorted[index];
      const gap = next.arrival_time - currentTime;
      result.push({
        process_id: -1,
        arrival_time: -1,
        burst_time: gap,
        background: 'transparent'
      });
      currentTime += gap;
    }
  }

  // Merge consecutive same-process entries
  const merged = [];
  for (let i = 0; i < result.length; i++) {
    if (merged.length > 0 && merged[merged.length - 1].process_id === result[i].process_id) {
      merged[merged.length - 1].burst_time += result[i].burst_time;
    } else {
      merged.push({ ...result[i] });
    }
  }
  return merged;
}

/**
 * Shortest Remaining Time First (SRTF) — Preemptive SJF
 */
function shortestRemainingTimeFirst(processes) {
  const sorted = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);
  const result = [];
  const queue = [];
  let currentTime = 0;
  let index = 0;

  while (queue.length > 0 || index < sorted.length) {
    // Enqueue newly arrived processes
    while (index < sorted.length && sorted[index].arrival_time <= currentTime) {
      queue.push({
        process: sorted[index],
        remaining_time: sorted[index].burst_time
      });
      index++;
    }

    queue.sort((a, b) => a.remaining_time - b.remaining_time);

    if (queue.length === 0) {
      const next = sorted[index];
      const gap = next.arrival_time - currentTime;
      result.push({
        process_id: -1,
        arrival_time: -1,
        burst_time: gap,
        background: 'transparent'
      });
      currentTime += gap;
    } else {
      const { process, remaining_time } = queue.shift();
      const executionTime = 1;

      result.push({
        ...process,
        arrival_time: currentTime,
        burst_time: executionTime
      });

      currentTime += executionTime;

      if (remaining_time > executionTime) {
        queue.push({
          process,
          remaining_time: remaining_time - executionTime
        });
      }
    }
  }

  // Merge consecutive same-process entries
  const merged = [];
  for (let i = 0; i < result.length; i++) {
    if (merged.length > 0 && merged[merged.length - 1].process_id === result[i].process_id) {
      merged[merged.length - 1].burst_time += result[i].burst_time;
    } else {
      merged.push({ ...result[i] });
    }
  }
  return merged;
}

/**
 * Round Robin (RR)
 */
function roundRobin(processes, quantum) {
  const sorted = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);
  const result = [];
  const queue = [];
  let currentTime = 0;
  let index = 0;

  while (queue.length > 0 || index < sorted.length) {
    // Enqueue newly arrived processes
    while (index < sorted.length && sorted[index].arrival_time <= currentTime) {
      queue.push({
        process: sorted[index],
        remaining_time: sorted[index].burst_time
      });
      index++;
    }

    if (queue.length === 0) {
      const next = sorted[index];
      const gap = next.arrival_time - currentTime;
      result.push({
        process_id: -1,
        arrival_time: -1,
        burst_time: gap,
        background: 'transparent'
      });
      currentTime += gap;
    } else {
      const { process, remaining_time } = queue.shift();
      const executionTime = Math.min(remaining_time, quantum);

      result.push({
        ...process,
        arrival_time: currentTime,
        burst_time: executionTime
      });

      currentTime += executionTime;

      // Re-check for newly arrived processes after execution
      while (index < sorted.length && sorted[index].arrival_time <= currentTime) {
        queue.push({
          process: sorted[index],
          remaining_time: sorted[index].burst_time
        });
        index++;
      }

      if (remaining_time > quantum) {
        queue.push({
          process,
          remaining_time: remaining_time - quantum
        });
      }
    }
  }

  // Merge consecutive same-process entries
  const merged = [];
  for (let i = 0; i < result.length; i++) {
    if (merged.length > 0 && merged[merged.length - 1].process_id === result[i].process_id) {
      merged[merged.length - 1].burst_time += result[i].burst_time;
    } else {
      merged.push({ ...result[i] });
    }
  }
  return merged;
}

// ──────────────────────────────────────────────
// Linux Nice Value Utilities & Algorithms
// ──────────────────────────────────────────────

// Linux CFS Weight Table (Real kernel values mapping nice -> weight)
const CFS_WEIGHT_TABLE = {
  '-20': 88761, '-19': 71755, '-18': 56483, '-17': 46273, '-16': 36291,
  '-15': 29154, '-14': 23254, '-13': 18705, '-12': 14949, '-11': 11916,
  '-10': 9548,  '-9': 7620,   '-8': 6100,   '-7': 4904,   '-6': 3906,
  '-5': 3121,   '-4': 2501,   '-3': 1991,   '-2': 1586,   '-1': 1277,
  '0': 1024,    '1': 820,     '2': 655,     '3': 526,     '4': 423,
  '5': 335,     '6': 272,     '7': 215,     '8': 172,     '9': 137,
  '10': 110,    '11': 87,     '12': 70,     '13': 56,     '14': 45,
  '15': 36,     '16': 29,     '17': 23,     '18': 18,     '19': 15
};

function niceToLinuxPriority(niceValue) {
  return 20 - niceValue;
}

function niceToWeight(niceValue) {
  const clamped = Math.max(-20, Math.min(19, niceValue));
  return CFS_WEIGHT_TABLE[clamped.toString()] || 1024;
}

function calculateTimeSlice(niceValue, totalWeight) {
  if (totalWeight === 0) return 0;
  const weight = niceToWeight(niceValue);
  // Default scheduling period = 6ms
  return (weight / totalWeight) * 6;
}

function sortByNiceValue(processes) {
  return [...processes].sort((a, b) => {
    const niceA = a.nice !== undefined ? a.nice : 0;
    const niceB = b.nice !== undefined ? b.nice : 0;
    return niceA - niceB;
  });
}

/**
 * Priority Scheduling (Linux Nice) — Non-preemptive
 * Lower nice value means higher priority (executes first).
 */
function prioritySchedulingWithNice(processes) {
  const sorted = [...processes].sort((a, b) => a.arrival_time - b.arrival_time);
  const result = [];
  const available = [];
  let currentTime = 0;
  let index = 0;

  while (index < sorted.length || available.length > 0) {
    while (index < sorted.length && sorted[index].arrival_time <= currentTime) {
      available.push(sorted[index]);
      index++;
    }

    if (available.length > 0) {
      // Sort by linux priority (lower nice value first)
      available.sort((a, b) => {
        const niceA = a.nice !== undefined ? a.nice : 0;
        const niceB = b.nice !== undefined ? b.nice : 0;
        if (niceA !== niceB) return niceA - niceB;
        // FCFS for tie breaker
        return a.arrival_time - b.arrival_time;
      });
      
      const next = available.shift();
      result.push({ ...next, arrival_time: currentTime });
      currentTime += next.burst_time;
    } else {
      const next = sorted[index];
      const gap = next.arrival_time - currentTime;
      result.push({
        process_id: -1,
        arrival_time: -1,
        burst_time: gap,
        background: 'transparent'
      });
      currentTime += gap;
    }
  }

  const merged = [];
  for (let i = 0; i < result.length; i++) {
    if (merged.length > 0 && merged[merged.length - 1].process_id === result[i].process_id) {
      merged[merged.length - 1].burst_time += result[i].burst_time;
    } else {
      merged.push({ ...result[i] });
    }
  }
  return merged;
}
